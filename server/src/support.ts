import { enqueueEmail, storefrontUrl } from './notifications.js'
import { Router } from 'express'
import { prisma } from './lib/prisma.js'
import { email, hash, HttpError, rateLimit, text, token } from './security.js'
export const support = Router()
support.post('/contact', rateLimit, async (req, res) => {
  await prisma.contactMessage.create({ data: { name: text(req.body.name, 'Name', 2, 100), email: email(req.body.email), message: text(req.body.message, 'Message', 10, 5000) } })
  res.status(201).json({ message: 'Your message has been saved for our support team.' })
})
support.post('/newsletter', rateLimit, async (req, res) => {
  if (req.body.consent !== true) throw new HttpError(400, 'Consent is required to subscribe.')
  const address = email(req.body.email)
  const secret = token()
  await prisma.$transaction(async (tx) => {
    const entry = await tx.newsletterSubscription.upsert({ where: { email: address }, create: { email: address, unsubscribeHash: hash(secret), unsubscribeToken: secret }, update: {} })
    const unsubscribeToken = entry.unsubscribeToken ?? secret
    if (!entry.unsubscribeToken) await tx.newsletterSubscription.update({ where: { email: address }, data: { unsubscribeToken, unsubscribeHash: hash(unsubscribeToken) } })
    await enqueueEmail(tx, `welcome:${address}:${entry.createdAt.toISOString()}`, address, 'Welcome to ATELIER', `Thank you for subscribing to ATELIER.\nUnsubscribe: ${storefrontUrl()}/unsubscribe?token=${unsubscribeToken}`, address)
  })
  res.json({ message: 'Your newsletter subscription has been saved. A welcome email with an unsubscribe link will be sent when email delivery is available.' })
})
