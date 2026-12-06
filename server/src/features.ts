import { requireRecentGoogle } from './googleAuth.js'
import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import { prisma } from './lib/prisma.js'
import { customer, admin, email, hash, HttpError, integer, newSession, passwordHash, passwordMatches, publicCustomer, rateLimit, text, token } from './security.js'
import { emailReady, enqueueEmail, notifyOrder, storefrontUrl } from './notifications.js'
import { refundOrder } from './payments.js'

export const features = Router()
const requireEmail = () => { if (!emailReady()) throw new HttpError(503, 'Email delivery is not configured yet.') }
const safeUrl = (value: unknown, label: string) => {
  const url = text(value ?? '', label, 0, 2000)
  if (url && !/^https:\/\//i.test(url) && !/^\/(images|api\/uploads)\/[a-zA-Z0-9._-]+$/.test(url)) throw new HttpError(400, `${label} must be an HTTPS or uploaded image URL.`)
  return url
}
features.post('/accounts/guest-access', rateLimit, async (req, res) => {
  requireEmail()
  const target = email(req.body.email)
  const orderId = text(req.body.orderId, 'Order reference')
  const order = await prisma.order.findFirst({ where: { id: orderId, customer: { guestEmail: target } } })
  if (order) {
    const secret = token()
    await prisma.$transaction(async (tx) => {
      await tx.accountAction.create({ data: { tokenHash: hash(secret), customerId: order.customerId, kind: 'guest', email: target, expiresAt: new Date(Date.now() + 30 * 60000) } })
      await enqueueEmail(tx, `guest:${hash(secret)}`, target, 'Access your ATELIER guest order', `Access your guest orders within 30 minutes: ${storefrontUrl()}/account?guest=${secret}`)
    })
  }
  res.json({ message: 'If those details match a guest order, an access link will be emailed.' })
})
features.post('/accounts/guest-session', rateLimit, async (req, res) => {
  const tokenHash = hash(text(req.body.token, 'Access token', 64, 64))
  const customerId = await prisma.$transaction(async (tx) => {
    const action = await tx.accountAction.findUnique({ where: { tokenHash } })
    if (!action || action.kind !== 'guest' || action.expiresAt <= new Date()) throw new HttpError(400, 'Access link is invalid or expired.')
    const consumed = await tx.accountAction.deleteMany({ where: { tokenHash, expiresAt: { gt: new Date() } } })
    if (!consumed.count) throw new HttpError(400, 'Access link has already been used.')
    return action.customerId
  })
  await newSession(req, res, customerId)
  res.json({ message: 'Guest session restored. Open your order history.' })
})
features.post('/accounts/guest', rateLimit, async (req, res) => {
  const user = await prisma.customer.create({ data: { email: `guest-${randomUUID()}@guest.invalid`, guestEmail: email(req.body.email), name: text(req.body.name, 'Name', 2, 100), passwordHash: await passwordHash(token()) } })
  await newSession(req, res, user.id)
  res.status(201).json({ user: publicCustomer(user), cart: [], wishlist: [] })
})
features.post('/accounts/password', rateLimit, async (req, res) => {
  const user = await customer(req)
  if (user.guestEmail) throw new HttpError(400, 'Create an account before setting a password.')
  if (!user.passwordEnabled) await requireRecentGoogle(req)
  else if (!await passwordMatches(req.body.currentPassword, user.passwordHash)) throw new HttpError(400, 'Current password is incorrect.')
  const nextHash = await passwordHash(req.body.password)
  await prisma.$transaction(async (tx) => {
    await tx.customer.update({ where: { id: user.id }, data: { passwordHash: nextHash, passwordEnabled: true } })
    await tx.session.deleteMany({ where: { customerId: user.id } })
    await tx.passwordReset.deleteMany({ where: { customerId: user.id } })
  })
  await newSession(req, res, user.id)
  res.json({ message: 'Password changed. Other sessions have been signed out.' })
})
features.post('/accounts/verification', rateLimit, async (req, res) => {
  requireEmail()
  const user = await customer(req)
  if (user.guestEmail) throw new HttpError(400, 'Guest checkout does not require account verification.')
  const secret = token()
  const target = req.body.email ? email(req.body.email) : user.email
  if (target !== user.email && !user.passwordEnabled) await requireRecentGoogle(req)
  else if (target !== user.email && !await passwordMatches(req.body.password, user.passwordHash)) throw new HttpError(400, 'Current password is incorrect.')
  if (target !== user.email && await prisma.customer.findUnique({ where: { email: target } })) throw new HttpError(409, 'That email is already in use.')
  await prisma.$transaction(async (tx) => {
    await tx.accountAction.create({ data: { tokenHash: hash(secret), customerId: user.id, kind: 'email', email: target, expiresAt: new Date(Date.now() + 30 * 60000) } })
    await enqueueEmail(tx, `verify:${hash(secret)}`, target, 'Verify your ATELIER email', `Confirm your email within 30 minutes: ${storefrontUrl()}/account?verify=${secret}`)
  })
  res.json({ message: 'Check your email for a confirmation link.' })
})
features.post('/accounts/verify', rateLimit, async (req, res) => {
  const tokenHash = hash(text(req.body.token, 'Verification token', 64, 64))
  await prisma.$transaction(async (tx) => {
    const action = await tx.accountAction.findUnique({ where: { tokenHash } })
    if (!action || action.kind !== 'email' || action.expiresAt <= new Date()) throw new HttpError(400, 'Verification link is invalid or expired.')
    const consumed = await tx.accountAction.deleteMany({ where: { tokenHash, expiresAt: { gt: new Date() } } })
    if (!consumed.count) throw new HttpError(400, 'Verification link has already been used.')
    await tx.customer.update({ where: { id: action.customerId }, data: { email: action.email, emailVerified: true } })
    await tx.accountAction.deleteMany({ where: { customerId: action.customerId } })
    await tx.passwordReset.deleteMany({ where: { customerId: action.customerId } })
    await tx.session.deleteMany({ where: { customerId: action.customerId } })
  })
  res.clearCookie('atelier_session', { path: '/' }).json({ message: 'Email verified. Please log in again.' })
})
features.delete('/accounts/profile', rateLimit, async (req, res) => {
  const user = await customer(req)
  if (!user.guestEmail && !user.passwordEnabled) {
    await requireRecentGoogle(req)
    if (req.body.confirmation !== 'DELETE') throw new HttpError(400, 'Type DELETE to confirm account deletion.')
  } else if (!user.guestEmail && !await passwordMatches(req.body.password, user.passwordHash)) throw new HttpError(400, 'Current password is incorrect.')
  await prisma.$transaction(async (tx) => {
    if (await tx.order.count({ where: { customerId: user.id, status: { notIn: ['delivered', 'cancelled', 'refunded'] } } })) throw new HttpError(409, 'Complete or cancel your open orders before deleting your account.')
    await tx.session.deleteMany({ where: { customerId: user.id } })
    await tx.address.deleteMany({ where: { customerId: user.id } })
    await tx.passwordReset.deleteMany({ where: { customerId: user.id } })
    await tx.accountAction.deleteMany({ where: { customerId: user.id } })
    await tx.review.deleteMany({ where: { customerId: user.id } })
    const address = user.guestEmail ?? user.email
    await tx.newsletterSubscription.deleteMany({ where: { email: address } })
    await tx.emailJob.deleteMany({ where: { to: address } })
    await tx.contactMessage.deleteMany({ where: { email: address } })
    await tx.order.updateMany({ where: { customerId: user.id }, data: { delivery: {}, trackingNumber: '', trackingUrl: '' } })
    await tx.customer.update({ where: { id: user.id }, data: { name: 'Deleted customer', email: `deleted-${randomUUID()}@deleted.invalid`, guestEmail: null, supabaseUserId: null, passwordEnabled: false, passwordHash: await passwordHash(token()), role: 'customer', cart: [], wishlist: [], emailVerified: false } })
  })
  res.clearCookie('atelier_session', { path: '/' }).json({ message: 'Account deleted. Anonymized order records are retained.' })
})
features.get('/products/:id/reviews', async (req, res) => {
  const entries = await prisma.review.findMany({ where: { productId: String(req.params.id) }, include: { customer: { select: { name: true } } }, orderBy: { createdAt: 'desc' }, take: 100 })
  res.json(entries.map(({ customer: author, customerId: _customerId, ...entry }) => ({ ...entry, author: author.name })))
})
features.put('/products/:id/reviews', rateLimit, async (req, res) => {
  const user = await customer(req)
  const productId = String(req.params.id)
  if (user.guestEmail || !await prisma.orderItem.findFirst({ where: { productId, order: { customerId: user.id, status: 'delivered' } } })) throw new HttpError(403, 'Reviews are available to account holders after delivery of a purchased product.')
  const data = { rating: integer(req.body.rating, 'Rating', 1, 5), comment: text(req.body.comment, 'Review', 10, 2000) }
  res.json(await prisma.review.upsert({ where: { productId_customerId: { productId, customerId: user.id } }, create: { productId, customerId: user.id, ...data }, update: data }))
})
features.post('/orders/:id/returns', rateLimit, async (req, res) => {
  const user = await customer(req)
  const order = await prisma.order.findFirst({ where: { id: String(req.params.id), customerId: user.id } })
  if (!order || !['confirmed', 'processing', 'shipped', 'delivered'].includes(order.status) || order.paymentStatus !== 'paid') throw new HttpError(409, 'Only paid orders can request a return or cancellation.')
  const reason = text(req.body.reason, 'Reason', 10, 2000)
  res.status(201).json(await prisma.returnRequest.upsert({ where: { orderId: order.id }, create: { orderId: order.id, reason }, update: {} }))
})
features.post('/newsletter/unsubscribe', rateLimit, async (req, res) => {
  const unsubscribeHash = hash(text(req.body.token, 'Unsubscribe token', 64, 64))
  await prisma.newsletterSubscription.deleteMany({ where: { unsubscribeHash } })
  res.json({ message: 'You are unsubscribed.' })
})
features.get('/journal', async (_req, res) => res.json(await prisma.journalArticle.findMany({ where: { isPublished: true }, orderBy: { updatedAt: 'desc' } })))

features.use('/admin', async (req, _res, next) => { await admin(req); next() })
features.get('/admin/reports', async (_req, res) => {
  const [sales, statuses, topProducts, lowStock, emails] = await Promise.all([
    prisma.order.aggregate({ where: { paymentStatus: 'paid' }, _sum: { total: true, discount: true }, _count: true }),
    prisma.order.groupBy({ by: ['status'], _count: true }),
    prisma.orderItem.groupBy({ by: ['productId', 'name'], where: { order: { paymentStatus: 'paid' } }, _sum: { quantity: true }, orderBy: { _sum: { quantity: 'desc' } }, take: 10 }),
    prisma.productVariant.findMany({ where: { stock: { lt: 5 }, product: { isActive: true } }, include: { product: { select: { name: true } } }, orderBy: { stock: 'asc' }, take: 30 }),
    prisma.emailJob.groupBy({ by: ['status'], _count: true }),
  ])
  res.json({ revenue: sales._sum.total ?? 0, discounts: sales._sum.discount ?? 0, paidOrders: sales._count, statuses, topProducts, lowStock, emails, emailReady: emailReady() })
})
features.get('/admin/coupons', async (_req, res) => res.json(await prisma.coupon.findMany({ orderBy: { code: 'asc' } })))
features.put('/admin/coupons/:code', async (req, res) => {
  const code = text(req.params.code, 'Code', 1, 40).toUpperCase()
  if (!/^[A-Z0-9_-]+$/.test(code)) throw new HttpError(400, 'Use letters, numbers, hyphens, or underscores for voucher codes.')
  const kind = req.body.kind === 'percent' ? 'percent' : req.body.kind === 'fixed' ? 'fixed' : ''
  if (!kind) throw new HttpError(400, 'Choose percent or fixed.')
  const expiresAt = new Date(req.body.expiresAt)
  if (!Number.isFinite(expiresAt.getTime())) throw new HttpError(400, 'Enter a valid expiry date.')
  const data = { kind, value: integer(req.body.value, 'Value', 1, kind === 'percent' ? 100 : 100000000), minimum: integer(req.body.minimum, 'Minimum'), expiresAt, isActive: req.body.isActive === true }
  res.json(await prisma.coupon.upsert({ where: { code }, create: { code, ...data }, update: data }))
})
features.patch('/admin/orders/:id/tracking', async (req, res) => {
  const id = String(req.params.id)
  const trackingUrl = safeUrl(req.body.trackingUrl, 'Tracking URL')
  if (trackingUrl && !trackingUrl.startsWith('https://')) throw new HttpError(400, 'Tracking URL must use HTTPS.')
  await prisma.$transaction(async (tx) => {
    const changed = await tx.order.updateMany({ where: { id, status: { in: ['confirmed', 'processing', 'shipped', 'delivered'] } }, data: { carrier: text(req.body.carrier, 'Courier', 2, 100), trackingNumber: text(req.body.trackingNumber, 'Tracking number', 2, 100), trackingUrl } })
    if (!changed.count) throw new HttpError(409, 'This order cannot be assigned tracking details.')
    await notifyOrder(tx, id, 'tracking updated')
  })
  res.json({ message: 'Tracking saved.' })
})
features.get('/admin/returns', async (_req, res) => res.json(await prisma.returnRequest.findMany({ include: { order: { include: { customer: { select: { email: true, guestEmail: true } } } } }, orderBy: { createdAt: 'desc' }, take: 200 })))
features.patch('/admin/returns/:id', async (req, res) => {
  const id = String(req.params.id)
  const status = text(req.body.status, 'Status')
  if (!['approved', 'rejected', 'received'].includes(status)) throw new HttpError(400, 'Choose an allowed return status.')
  const allowed = status === 'received' ? ['approved'] : ['requested']
  const changed = await prisma.returnRequest.updateMany({ where: { id, status: { in: allowed } }, data: { status, note: text(req.body.note ?? '', 'Note', 0, 2000) } })
  if (!changed.count) throw new HttpError(409, 'Return status changed. Refresh and try again.')
  const entry = await prisma.returnRequest.findUniqueOrThrow({ where: { id } })
  await notifyOrder(prisma, entry.orderId, `return ${status}`)
  res.json(entry)
})
features.post('/admin/orders/:id/refund', async (req, res) => {
  await refundOrder(String(req.params.id))
  res.json({ message: 'Refund submitted. Its provider status is shown on the order.' })
})
features.post('/admin/orders/:id/cod-refund', async (req, res) => {
  const id = String(req.params.id)
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${id} FOR UPDATE`
    const order = await tx.order.findUnique({ where: { id }, include: { items: true, returnRequest: true } })
    if (!order || order.paymentMethod !== 'cod') throw new HttpError(409, 'This is not a COD order.')
    if (order.paymentStatus === 'refunded') return
    if (order.paymentStatus !== 'paid' || order.returnRequest?.status !== 'received') throw new HttpError(409, 'Record receipt of returned goods first.')
    await tx.order.update({ where: { id }, data: { status: 'refunded', paymentStatus: 'refunded', refundId: `manual:${id}` } })
    await tx.returnRequest.update({ where: { orderId: id }, data: { status: 'refunded' } })
    for (const item of order.items) await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } })
    await notifyOrder(tx, id, 'refunded')
  })
  res.json({ message: 'Manual COD refund recorded.' })
})
features.post('/admin/emails/retry', async (_req, res) => {
  const changed = await prisma.emailJob.updateMany({ where: { status: 'failed' }, data: { status: 'pending', attempts: 0, nextAttemptAt: new Date() } })
  res.json({ message: `${changed.count} emails queued for retry.` })
})
features.patch('/admin/messages/:id', async (req, res) => {
  const id = String(req.params.id)
  const status = text(req.body.status, 'Status')
  if (!['open', 'resolved'].includes(status)) throw new HttpError(400, 'Choose open or resolved.')
  const reply = text(req.body.reply ?? '', 'Reply', 0, 5000)
  if (reply) requireEmail()
  await prisma.$transaction(async (tx) => {
    const entry = await tx.contactMessage.update({ where: { id }, data: { reply, status } })
    if (reply) await enqueueEmail(tx, `support:${id}:${hash(reply)}`, entry.email, 'Your ATELIER support request', reply)
  })
  res.json({ message: reply ? 'Reply queued and request updated.' : 'Request updated.' })
})
features.post('/admin/campaigns', async (req, res) => {
  requireEmail()
  const subject = text(req.body.subject, 'Subject', 2, 150)
  const body = text(req.body.body, 'Message', 10, 10000)
  const campaign = text(req.body.idempotencyKey, 'Campaign reference', 16, 100)
  if (req.body.emails !== undefined && (!Array.isArray(req.body.emails) || req.body.emails.length > 1000)) throw new HttpError(400, 'Choose up to 1000 recipient emails.')
  const recipients = req.body.emails?.map((entry: unknown) => email(entry)) as string[] | undefined
  const subscribers = await prisma.newsletterSubscription.findMany({ where: recipients ? { email: { in: recipients } } : {} })
  await prisma.$transaction(async (tx) => {
    for (const entry of subscribers) {
      const secret = entry.unsubscribeToken ?? token()
      const existing = await tx.emailJob.findUnique({ where: { dedupeKey: `campaign:${campaign}:${entry.email}` } })
      if (existing) continue
      await tx.newsletterSubscription.update({ where: { email: entry.email }, data: { unsubscribeHash: hash(secret), unsubscribeToken: secret } })
      await enqueueEmail(tx, `campaign:${campaign}:${entry.email}`, entry.email, subject, `${body}\n\nUnsubscribe: ${storefrontUrl()}/unsubscribe?token=${secret}`, entry.email)
    }
  }, { timeout: 30000 })
  res.json({ message: `Campaign queued for ${subscribers.length} subscribers.` })
})
features.get('/admin/journal', async (_req, res) => res.json(await prisma.journalArticle.findMany({ orderBy: { updatedAt: 'desc' } })))
features.put('/admin/journal/:slug', async (req, res) => {
  const slug = text(req.params.slug, 'Slug', 1, 150)
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new HttpError(400, 'Use a lowercase slug.')
  if (!Array.isArray(req.body.paragraphs) || !req.body.paragraphs.length || req.body.paragraphs.length > 50) throw new HttpError(400, 'Provide 1–50 paragraphs.')
  const data = { title: text(req.body.title, 'Title', 2, 150), category: text(req.body.category, 'Category'), image: safeUrl(req.body.image, 'Image'), imageAlt: text(req.body.imageAlt, 'Image description'), excerpt: text(req.body.excerpt, 'Excerpt', 10, 1000), paragraphs: req.body.paragraphs.map((p: unknown) => text(p, 'Paragraph', 1, 10000)), isPublished: req.body.isPublished === true }
  res.json(await prisma.journalArticle.upsert({ where: { slug }, create: { slug, ...data }, update: data }))
})
features.get('/admin/collections', async (_req, res) => res.json((await prisma.collection.findMany({ include: { products: true }, orderBy: { position: 'asc' } })).map(({ products, ...entry }) => ({ ...entry, productIds: products.map((p) => p.productId) }))))
features.put('/admin/collections/:slug', async (req, res) => {
  const slug = text(req.params.slug, 'Slug', 1, 150)
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new HttpError(400, 'Use a lowercase slug.')
  if (!Array.isArray(req.body.productIds) || req.body.productIds.length > 200) throw new HttpError(400, 'Choose up to 200 products.')
  const productIds = [...new Set<string>(req.body.productIds.map((id: unknown) => text(id, 'Product')))]
  const data = { name: text(req.body.name, 'Name'), eyebrow: text(req.body.eyebrow, 'Eyebrow'), description: text(req.body.description, 'Description', 10, 5000), image: safeUrl(req.body.image, 'Image'), imageAlt: text(req.body.imageAlt, 'Image description'), position: integer(req.body.position, 'Position', 0, 1000), isActive: req.body.isActive === true }
  await prisma.$transaction(async (tx) => {
    await tx.collection.upsert({ where: { slug }, create: { slug, ...data }, update: data })
    await tx.collectionProduct.deleteMany({ where: { collectionSlug: slug } })
    await tx.collectionProduct.createMany({ data: productIds.map((productId, position) => ({ productId, collectionSlug: slug, position })) })
  })
  res.json({ message: 'Collection saved.' })
})
