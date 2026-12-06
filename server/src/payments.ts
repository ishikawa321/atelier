import { liveMode, paymongoReady, ensureWallet, cancelWallet, refundWallet, normalizeWallet, paymongo } from './paymongo.js'
import { notifyOrder } from './notifications.js'
import { createHmac, timingSafeEqual } from 'node:crypto'
import type { Request, Response } from 'express'
import { prisma } from './lib/prisma.js'
import { HttpError } from './security.js'
import type { Order, OrderItem } from './generated/prisma/client.js'

export type PaymentSession = { id: string; url: string | null; status: string; payment_status: string; amount_total: number; currency: string; livemode: boolean; metadata: { orderId?: string } }
function validSession(value: unknown): value is PaymentSession {
  if (!value || typeof value !== 'object') return false
  const entry = value as PaymentSession
  return typeof entry.id === 'string' && Boolean(entry.id) && typeof entry.status === 'string'
    && typeof entry.payment_status === 'string' && Number.isSafeInteger(entry.amount_total)
    && typeof entry.currency === 'string' && typeof entry.livemode === 'boolean'
    && Boolean(entry.metadata) && typeof entry.metadata.orderId === 'string'
    && (entry.url === null || typeof entry.url === 'string')
}
export function paymentsReady() { return Boolean(process.env.STRIPE_SECRET_KEY?.startsWith(liveMode() ? 'sk_live_' : 'sk_test_') && process.env.STRIPE_WEBHOOK_SECRET) }
async function stripe(path: string, body?: URLSearchParams, key?: string): Promise<PaymentSession> {
  if (!paymentsReady()) throw new HttpError(503, 'Card payments are not configured. Set matching Stripe credentials and webhook secret.')
  const response = await fetch(`https://api.stripe.com/v1/${path}`, { method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, 'Stripe-Version': '2025-02-24.acacia', ...(body ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}), ...(key ? { 'Idempotency-Key': key } : {}) }, ...(body ? { body } : {}), signal: AbortSignal.timeout(15000) }).catch(() => { throw new HttpError(502, 'The payment provider could not be reached. Your order is saved; retry from order history.') })
  if (!response.ok) throw new HttpError(502, 'The payment provider could not complete this request. Your order is saved; retry from order history.')
  const session: unknown = await response.json()
  if (!validSession(session) || session.livemode !== liveMode()) throw new HttpError(502, 'The payment provider returned an unexpected payment session. Retry from order history.')
  return session
}
export async function ensurePayment(order: Order & { items: OrderItem[] }, email: string) {
  if (['gcash', 'maya'].includes(order.paymentMethod)) return ensureWallet(order, email)
  if (order.paymentSessionId) return stripe(`checkout/sessions/${encodeURIComponent(order.paymentSessionId)}`)
  const origin = process.env.CLIENT_ORIGIN ?? 'http://127.0.0.1:5173'
  const body = new URLSearchParams({ mode: 'payment', customer_email: email, 'payment_method_types[0]': 'card', 'metadata[orderId]': order.id, client_reference_id: order.id, success_url: `${origin}/orders/${order.id}?payment=success`, cancel_url: `${origin}/orders/${order.id}?payment=cancelled`, expires_at: String(Math.floor(order.expiresAt.getTime() / 1000)) })
  const paymentItems = order.discount ? [{ name: `ATELIER order ${order.id} (voucher applied)`, color: '', size: '', unitPrice: order.subtotal - order.discount, quantity: 1 }] : order.items
  paymentItems.forEach((item, i) => {
    body.set(`line_items[${i}][price_data][currency]`, order.currency)
    body.set(`line_items[${i}][price_data][unit_amount]`, String(item.unitPrice))
    body.set(`line_items[${i}][price_data][product_data][name]`, `${item.name} / ${item.color} / ${item.size}`)
    body.set(`line_items[${i}][quantity]`, String(item.quantity))
  })
  if (order.shipping) {
    const i = paymentItems.length
    body.set(`line_items[${i}][price_data][currency]`, order.currency)
    body.set(`line_items[${i}][price_data][unit_amount]`, String(order.shipping))
    body.set(`line_items[${i}][price_data][product_data][name]`, 'Delivery')
    body.set(`line_items[${i}][quantity]`, '1')
  }
  const session = await stripe('checkout/sessions', body, `order-${order.id}`)
  await prisma.order.update({ where: { id: order.id }, data: { paymentSessionId: session.id } })
  return session
}
export async function applyPayment(session: PaymentSession, eventId?: string, failed = false) {
  if (!validSession(session)) throw new HttpError(400, 'Invalid payment session.')
  if (session.livemode !== liveMode()) throw new HttpError(400, 'Payment mode does not match server configuration.')
  await prisma.$transaction(async (tx) => {
    if (eventId) {
      const event = await tx.paymentEvent.createMany({ data: [{ id: eventId }], skipDuplicates: true })
      if (!event.count) return
    }
    const order = await tx.order.findUnique({ where: { paymentSessionId: session.id }, include: { items: true } })
    if (!order) throw new HttpError(409, 'Payment session is not linked yet. Retry this notification.')
    if (session.metadata.orderId !== order.id || session.amount_total !== order.total || session.currency !== order.currency) throw new HttpError(400, 'Payment amount or order reference does not match.')
    // Match checkout's lock order to avoid deadlocks with simultaneous retries.
    await tx.$queryRaw`SELECT id FROM "Customer" WHERE id = ${order.customerId} FOR UPDATE`
    if (session.payment_status === 'paid') {
      const confirmed = await tx.order.updateMany({ where: { id: order.id, status: 'awaiting_payment' }, data: { status: 'confirmed', paymentStatus: 'paid' } })
      if (confirmed.count) {
        await notifyOrder(tx, order.id, 'confirmed')
        const user = await tx.customer.findUniqueOrThrow({ where: { id: order.customerId } })
        const cart = Array.isArray(user.cart) ? user.cart as { productId: string; size: string; color: string; quantity: number }[] : []
        const remaining = cart.map((line) => ({ ...line, quantity: Math.max(0, line.quantity - (order.items.find((item) => item.productId === line.productId && item.size === line.size && item.color === line.color)?.quantity ?? 0)) })).filter((line) => line.quantity > 0)
        await tx.customer.update({ where: { id: order.customerId }, data: { cart: remaining } })
      }
    } else if (session.status === 'expired' || failed) {
      const changed = await tx.order.updateMany({ where: { id: order.id, status: 'awaiting_payment' }, data: { status: 'cancelled', paymentStatus: failed ? 'failed' : 'cancelled' } })
      if (changed.count) for (const item of order.items) await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } })
    }
  })
}
export function verifySignature(body: Buffer, signature: string, secret: string, now = Date.now()) {
  const values = signature.split(',').map((part) => part.trim().split('='))
  const timestamp = values.find(([key]) => key === 't')?.[1] ?? ''
  if (!/^\d+$/.test(timestamp) || Math.abs(now / 1000 - Number(timestamp)) > 300) return false
  const expected = createHmac('sha256', secret).update(`${timestamp}.`).update(body).digest()
  return values.some(([key, value]) => key === 'v1' && /^[0-9a-f]{64}$/i.test(value ?? '') && timingSafeEqual(expected, Buffer.from(value!, 'hex')))
}
export async function webhook(req: Request, res: Response) {
  if (!Buffer.isBuffer(req.body) || !process.env.STRIPE_WEBHOOK_SECRET || !verifySignature(req.body, req.get('stripe-signature') ?? '', process.env.STRIPE_WEBHOOK_SECRET)) throw new HttpError(400, 'Invalid payment notification signature.')
  let event: { id: string; type: string; livemode: boolean; data?: { object?: PaymentSession } }
  try { event = JSON.parse(req.body.toString()) } catch { throw new HttpError(400, 'Invalid payment notification JSON.') }
  if (!event || typeof event.id !== 'string' || !event.id || typeof event.type !== 'string' || typeof event.livemode !== 'boolean') throw new HttpError(400, 'Invalid payment notification.')
  if (event.livemode !== liveMode()) throw new HttpError(400, 'Payment mode does not match server configuration.')
  if (['checkout.session.completed', 'checkout.session.expired', 'checkout.session.async_payment_succeeded', 'checkout.session.async_payment_failed'].includes(event.type)) {
    if (!validSession(event.data?.object)) throw new HttpError(400, 'Invalid payment notification session.')
    await applyPayment(event.data.object, event.id, event.type === 'checkout.session.async_payment_failed')
  }
  res.json({ received: true })
}
export async function cancelPayment(order: Order & { items: OrderItem[] }, email: string) {
  const session = await ensurePayment(order, email)
  if (['gcash', 'maya'].includes(order.paymentMethod)) { await applyPayment(await cancelWallet(session.id)); return }
  const final = session.status === 'open' ? await stripe(`checkout/sessions/${session.id}/expire`, new URLSearchParams(), `cancel-${order.id}`) : session
  await applyPayment(final)
}
export async function reconcileOrders() {
  await reconcileRefunds()
  if (!paymentsReady() && !paymongoReady()) return
  const orders = await prisma.order.findMany({ where: { status: 'awaiting_payment' }, include: { items: true, customer: true }, take: 50, orderBy: { createdAt: 'asc' } })
  for (const order of orders) {
    try { await applyPayment(await ensurePayment(order, (order.customer.guestEmail ?? order.customer.email))) }
    catch { /* Retry on the next sweep; never release stock for an unknown payment state. */ }
  }
}

export async function walletWebhook(req: Request, res: Response) {
  const secret = process.env.PAYMONGO_WEBHOOK_SECRET
  const header = (req.get('paymongo-signature') ?? '').replace(liveMode() ? 'li=' : 'te=', 'v1=')
  if (!Buffer.isBuffer(req.body) || !secret || !verifySignature(req.body, header, secret)) throw new HttpError(400, 'Invalid wallet notification signature.')
  let payload
  try { payload = JSON.parse(req.body.toString()) } catch { throw new HttpError(400, 'Invalid wallet notification JSON.') }
  const event = payload?.data
  const details = event?.attributes ?? (payload?.event_type === 'send.webhook' ? event : null)
  if (!details || details.livemode !== liveMode() || typeof details.type !== 'string') throw new HttpError(400, 'Invalid wallet payment mode.')
  if (details.type === 'checkout_session.payment.paid') {
    if (!details.data?.id || !details.data.attributes) throw new HttpError(400, 'Invalid wallet session.')
    await applyPayment(normalizeWallet(details.data), `paymongo:${event.id ?? createHmac('sha256', secret).update(req.body).digest('hex')}`)
  }
  res.json({ received: true })
}
export async function refundOrder(id: string) {
  // Serialize refunds and fulfillment changes; a provider retry uses the same reference.
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${id} FOR UPDATE`
    const order = await tx.order.findUnique({ where: { id }, include: { items: true, returnRequest: true } })
    if (!order) throw new HttpError(404, 'Order not found.')
    if (order.paymentStatus === 'refunded') return
    if (!['paid', 'refund_failed'].includes(order.paymentStatus) || !order.returnRequest || !['approved', 'received'].includes(order.returnRequest.status)) throw new HttpError(409, 'Approve the return before issuing a refund.')
    if (['shipped', 'delivered'].includes(order.status) && order.returnRequest.status !== 'received') throw new HttpError(409, 'Record receipt of returned goods before refunding shipped orders.')
    if (order.paymentMethod === 'cod') throw new HttpError(409, 'COD refunds must be settled and recorded manually by support.')
    let refund: { id: string; status?: string }
    if (['gcash', 'maya'].includes(order.paymentMethod)) refund = await refundWallet(order)
    else {
      const session = await stripe(`checkout/sessions/${order.paymentSessionId}`) as PaymentSession & { payment_intent?: string }
      if (!session.payment_intent) throw new HttpError(409, 'No settled payment was found.')
      const response = await fetch('https://api.stripe.com/v1/refunds', { method: 'POST', headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded', 'Idempotency-Key': `refund-${id}-${order.refundId ?? 'initial'}`, 'Stripe-Version': '2025-02-24.acacia' }, body: new URLSearchParams({ payment_intent: session.payment_intent, amount: String(order.total) }), signal: AbortSignal.timeout(15000) })
      if (!response.ok) throw new HttpError(502, 'Refund provider could not complete this request. Retry with the same order.')
      refund = await response.json() as typeof refund
    }
    if (!refund.id || !['succeeded', 'pending', 'processing', 'requires_action', 'failed', 'canceled'].includes(refund.status ?? '')) throw new HttpError(502, 'Refund was not accepted by the payment provider.')
    const completed = refund.status === 'succeeded'
    await tx.order.update({ where: { id }, data: { refundId: refund.id, paymentStatus: completed ? 'refunded' : ['failed', 'canceled'].includes(refund.status ?? '') ? 'refund_failed' : 'refund_pending', status: completed ? 'refunded' : order.status } })
    if (completed) {
      for (const item of order.items) await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } })
      await tx.returnRequest.update({ where: { orderId: id }, data: { status: 'refunded' } })
      await notifyOrder(tx, id, 'refunded')
    }
  }, { timeout: 40000 })
}

export async function reconcileRefunds() {
  const orders = await prisma.order.findMany({ where: { paymentStatus: 'refund_pending', refundId: { not: null } }, take: 50 })
  for (const order of orders) {
    try {
      let status: string | undefined
      if (['gcash', 'maya'].includes(order.paymentMethod)) status = (await paymongo(`v1/refunds/${order.refundId}`)).attributes.status
      else {
        if (!paymentsReady()) continue
        const response = await fetch(`https://api.stripe.com/v1/refunds/${order.refundId}`, { headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` }, signal: AbortSignal.timeout(10000) })
        if (!response.ok) continue
        const refund = await response.json() as { id: string; status: string; amount: number }
        if (refund.id !== order.refundId || refund.amount !== order.total) continue
        status = refund.status
      }
      if (status === 'succeeded') await prisma.$transaction(async (tx) => {
        const changed = await tx.order.updateMany({ where: { id: order.id, paymentStatus: 'refund_pending' }, data: { status: 'refunded', paymentStatus: 'refunded' } })
        if (!changed.count) return
        const items = await tx.orderItem.findMany({ where: { orderId: order.id } })
        for (const item of items) await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } })
        await tx.returnRequest.update({ where: { orderId: order.id }, data: { status: 'refunded' } })
        await notifyOrder(tx, order.id, 'refunded')
      })
      else if (status === 'failed' || status === 'canceled') await prisma.order.updateMany({ where: { id: order.id, paymentStatus: 'refund_pending' }, data: { paymentStatus: 'refund_failed' } })
    } catch { /* Preserve pending state until the provider can be checked. */ }
  }
}
