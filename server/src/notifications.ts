import { prisma } from './lib/prisma.js'
import type { Prisma } from './generated/prisma/client.js'
import { hash } from './security.js'

export const emailReady = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)
export const storefrontUrl = () => process.env.CLIENT_ORIGIN ?? 'http://127.0.0.1:5173'
export async function enqueueEmail(db: Prisma.TransactionClient, dedupeKey: string, to: string, subject: string, body: string, subscriberEmail?: string) {
  await db.emailJob.upsert({ where: { dedupeKey }, create: { dedupeKey, to, subject, body, subscriberEmail }, update: {} })
}
export async function notifyOrder(db: Prisma.TransactionClient, orderId: string, event: string) {
  const order = await db.order.findUniqueOrThrow({ where: { id: orderId }, include: { customer: true } })
  const reference = event === 'tracking updated' ? `${event}:${hash(`${order.carrier}:${order.trackingNumber}:${order.trackingUrl}`)}` : event
  await enqueueEmail(db, `order:${orderId}:${reference}`, order.customer.guestEmail ?? order.customer.email,
    `ATELIER order ${orderId}: ${event}`, `Your order is ${event}.\nTotal: PHP ${(order.total / 100).toFixed(2)}\n${order.carrier} ${order.trackingNumber}\n${order.trackingUrl}\nView your order: ${storefrontUrl()}/orders/${orderId}`)
}
let delivering = false
export async function deliverEmails() {
  if (delivering || !emailReady()) return
  delivering = true
  try {
    const jobs = await prisma.emailJob.findMany({ where: { status: 'pending', nextAttemptAt: { lte: new Date() } }, orderBy: { createdAt: 'asc' }, take: 25 })
    for (const job of jobs) {
      if (job.subscriberEmail && !await prisma.newsletterSubscription.findUnique({ where: { email: job.subscriberEmail } })) {
        await prisma.emailJob.update({ where: { id: job.id }, data: { status: 'cancelled' } }); continue
      }
      try {
        const response = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': job.id }, body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [job.to], subject: job.subject, text: job.body }), signal: AbortSignal.timeout(10000) })
        if (!response.ok) throw new Error('Email provider rejected delivery')
        await prisma.emailJob.update({ where: { id: job.id }, data: { status: 'sent', sentAt: new Date(), attempts: { increment: 1 } } })
      } catch {
        await prisma.emailJob.update({ where: { id: job.id }, data: { attempts: { increment: 1 }, status: job.attempts >= 7 ? 'failed' : 'pending', nextAttemptAt: new Date(Date.now() + Math.min(3600000, 60000 * 2 ** job.attempts)) } })
      }
    }
  } finally { delivering = false }
}
