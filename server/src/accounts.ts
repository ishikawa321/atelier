import { Router } from 'express'
import { prisma } from './lib/prisma.js'
import { bag, customer, delivery, email, hash, HttpError, newSession, passwordHash, passwordMatches, publicCustomer, rateLimit, sessionToken, text, token } from './security.js'

export const accounts = Router()
accounts.get('/session', async (req, res) => {
  try { const user = await customer(req); res.json({ user: publicCustomer(user), cart: user.cart, wishlist: user.wishlist }) }
  catch (error) { if (error instanceof HttpError && error.status === 401) res.json({ user: null }); else throw error }
})
accounts.post('/register', rateLimit, async (req, res) => {
  const address = email(req.body.email)
  if (await prisma.customer.findUnique({ where: { email: address } })) throw new HttpError(409, 'An account with this email already exists. Log in or reset your password.')
  const user = await prisma.customer.create({ data: { email: address, name: text(req.body.name, 'Name', 2, 100), passwordHash: await passwordHash(req.body.password) } })
  await newSession(req, res, user.id)
  res.status(201).json({ user: publicCustomer(user), cart: user.cart, wishlist: user.wishlist })
})
accounts.post('/login', rateLimit, async (req, res) => {
  const user = await prisma.customer.findUnique({ where: { email: email(req.body.email) } })
  // Always run the password derivation, including for unknown accounts.
  const valid = await passwordMatches(req.body.password, user?.passwordHash ?? `${'0'.repeat(64)}:${'0'.repeat(128)}`)
  if (!user || !user.passwordEnabled || user.guestEmail || !valid) throw new HttpError(401, 'Email or password is incorrect.')
  await newSession(req, res, user.id)
  res.json({ user: publicCustomer(user), cart: user.cart, wishlist: user.wishlist })
})
accounts.post('/logout', async (req, res) => {
  await prisma.session.deleteMany({ where: { tokenHash: hash(sessionToken(req)) } })
  res.clearCookie('atelier_session', { path: '/' }); res.json({ ok: true })
})
accounts.patch('/profile', async (req, res) => {
  const user = await customer(req)
  const updated = await prisma.customer.update({ where: { id: user.id }, data: { name: text(req.body.name, 'Name', 2, 100) } })
  res.json({ user: publicCustomer(updated) })
})
accounts.get('/addresses', async (req, res) => { const user = await customer(req); res.json(await prisma.address.findMany({ where: { customerId: user.id } })) })
accounts.post('/addresses', async (req, res) => {
  const user = await customer(req)
  if (await prisma.address.count({ where: { customerId: user.id } }) >= 20) throw new HttpError(400, 'You can save up to 20 addresses.')
  res.status(201).json(await prisma.address.create({ data: { ...delivery(req.body), customerId: user.id } }))
})
accounts.put('/addresses/:id', async (req, res) => { const user = await customer(req); const result = await prisma.address.updateMany({ where: { id: String(req.params.id), customerId: user.id }, data: delivery(req.body) }); if (!result.count) throw new HttpError(404, 'Address not found.'); res.json({ ok: true }) })
accounts.delete('/addresses/:id', async (req, res) => { const user = await customer(req); await prisma.address.deleteMany({ where: { id: String(req.params.id), customerId: user.id } }); res.json({ ok: true }) })
accounts.put('/bag', async (req, res) => {
  const user = await customer(req)
  const cart = bag(req.body.cart)
  await prisma.customer.update({ where: { id: user.id }, data: { cart } }); res.json({ ok: true })
})
accounts.put('/wishlist', async (req, res) => {
  const user = await customer(req)
  if (!Array.isArray(req.body.productIds) || req.body.productIds.length > 200) throw new HttpError(400, 'Invalid wishlist.')
  const wishlist = [...new Set<string>(req.body.productIds.map((id: unknown) => text(id, 'Product')))]
  await prisma.customer.update({ where: { id: user.id }, data: { wishlist } }); res.json({ ok: true })
})
accounts.put('/selections', async (req, res) => {
  const user = await customer(req)
  const cart = bag(req.body.cart)
  if (!Array.isArray(req.body.productIds) || req.body.productIds.length > 200) throw new HttpError(400, 'Invalid wishlist.')
  const wishlist = [...new Set<string>(req.body.productIds.map((id: unknown) => text(id, 'Product')))]
  await prisma.customer.update({ where: { id: user.id }, data: { cart, wishlist } })
  res.json({ ok: true })
})
accounts.post('/forgot-password', rateLimit, async (req, res) => {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) throw new HttpError(503, 'Password reset email delivery has not been configured. Please contact support.')
  const user = await prisma.customer.findUnique({ where: { email: email(req.body.email) } })
  if (user) {
    const secret = token()
    await prisma.passwordReset.create({ data: { tokenHash: hash(secret), customerId: user.id, expiresAt: new Date(Date.now() + 30 * 60000) } })
    const url = `${process.env.CLIENT_ORIGIN ?? 'http://127.0.0.1:5173'}/account?reset=${secret}`
    const response = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [user.email], subject: 'Reset your ATELIER password', text: `Reset your password within 30 minutes: ${url}\nIf you did not request this, ignore this email.` }), signal: AbortSignal.timeout(10000) })
    if (!response.ok) { await prisma.passwordReset.delete({ where: { tokenHash: hash(secret) } }); throw new HttpError(503, 'Reset email delivery is temporarily unavailable.') }
  }
  res.json({ message: 'If that account exists, a password reset link has been sent.' })
})
accounts.post('/reset-password', rateLimit, async (req, res) => {
  const tokenHash = hash(text(req.body.token, 'Reset token', 64, 64))
  const nextHash = await passwordHash(req.body.password)
  await prisma.$transaction(async (tx) => {
    const reset = await tx.passwordReset.findUnique({ where: { tokenHash } })
    if (!reset || reset.expiresAt < new Date()) throw new HttpError(400, 'This reset link is invalid or expired.')
    const consumed = await tx.passwordReset.deleteMany({ where: { tokenHash, expiresAt: { gt: new Date() } } })
    if (consumed.count !== 1) throw new HttpError(400, 'This reset link has already been used.')
    await tx.customer.update({ where: { id: reset.customerId }, data: { passwordHash: nextHash, passwordEnabled: true } })
    await tx.session.deleteMany({ where: { customerId: reset.customerId } })
    await tx.passwordReset.deleteMany({ where: { customerId: reset.customerId } })
  })
  res.clearCookie('atelier_session', { path: '/' }); res.json({ message: 'Password updated. Please log in.' })
})
