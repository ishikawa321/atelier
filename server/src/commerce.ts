import { discountFor } from './coupons.js'
import { liveMode, paymongoReady } from './paymongo.js'
import { notifyOrder } from './notifications.js'
import { Router } from 'express'
import { prisma } from './lib/prisma.js'
import type { Prisma } from './generated/prisma/client.js'
import { bag, customer, delivery, hash, HttpError, integer, text } from './security.js'
import type { BagLine } from './security.js'
import { applyPayment, cancelPayment, ensurePayment, paymentsReady } from './payments.js'

export function shippingCost(subtotal: number, province: string) {
  const metro = /^(metro manila|ncr)$/i.test(province)
  const threshold = integer(Number(process.env.FREE_SHIPPING_THRESHOLD ?? 500000), 'Free shipping threshold')
  return subtotal >= threshold ? 0 : integer(Number(metro ? process.env.SHIPPING_METRO ?? 15000 : process.env.SHIPPING_PROVINCIAL ?? 25000), 'Shipping')
}
export async function quote(tx: Prisma.TransactionClient, lines: BagLine[], address: ReturnType<typeof delivery>, code?: unknown) {
  if (!lines.length) throw new HttpError(400, 'Your bag is empty.')
  const items = []
  for (const line of lines) {
    const variant = await tx.productVariant.findUnique({ where: { productId_size_colorName: { productId: line.productId, size: line.size, colorName: line.color } }, include: { product: { include: { images: { orderBy: { position: 'asc' }, take: 1 } } } } })
    if (!variant || !variant.product.isActive) throw new HttpError(409, 'A selected product is no longer available. Review your bag.')
    if (variant.stock < line.quantity) throw new HttpError(409, `${variant.product.name} (${line.color}, ${line.size}): only ${variant.stock} available. Reduce your quantity.`)
    items.push({ productId: line.productId, variantId: variant.id, name: variant.product.name, size: line.size, color: line.color, image: variant.product.images[0]?.url ?? '', unitPrice: variant.product.priceInCentavos, quantity: line.quantity })
  }
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  integer(subtotal, 'Subtotal', 1)
  const shipping = shippingCost(subtotal, address.province)
  const voucher = await discountFor(tx, code, subtotal)
  return { items, subtotal, shipping, ...voucher, total: subtotal + shipping - voucher.discount, currency: 'php' }
}
export const commerce = Router()
commerce.get('/shipping', (_req, res) => res.json({ country: 'PH', metro: Number(process.env.SHIPPING_METRO ?? 15000), provincial: Number(process.env.SHIPPING_PROVINCIAL ?? 25000), freeThreshold: Number(process.env.FREE_SHIPPING_THRESHOLD ?? 500000), test: !liveMode(), paymentsReady: paymentsReady(), walletReady: paymongoReady(), codReady: process.env.ENABLE_COD === 'true' }))
commerce.post('/checkout/quote', async (req, res) => {
  res.json(await quote(prisma, bag(req.body.items), delivery(req.body.delivery), req.body.couponCode))
})
commerce.post('/checkout', async (req, res) => {
  const user = await customer(req)
  const paymentMethod = req.body.paymentMethod ?? 'card'
  if (!['card', 'gcash', 'maya', 'cod'].includes(paymentMethod)) throw new HttpError(400, 'Choose a supported payment method.')
  const ready = paymentMethod === 'cod' ? process.env.ENABLE_COD === 'true' : paymentMethod === 'card' ? paymentsReady() : paymongoReady()
  if (!ready) throw new HttpError(503, 'This payment method is not configured. Choose another method; your bag has been kept.')
  const address = delivery(req.body.delivery)
  const lines = bag(req.body.items).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))
  const key = text(req.body.idempotencyKey, 'Checkout reference', 16, 100)
  const requestHash = hash(JSON.stringify({ lines, address, paymentMethod, couponCode: req.body.couponCode ?? null }))
  const order = await prisma.$transaction(async (tx) => {
    // Serialize checkout for this account and use conditional stock updates for all customers.
    await tx.$queryRaw`SELECT id FROM "Customer" WHERE id = ${user.id} FOR UPDATE`
    const previous = await tx.order.findUnique({ where: { customerId_idempotencyKey: { customerId: user.id, idempotencyKey: key } }, include: { items: true } })
    if (previous) {
      if (previous.requestHash !== requestHash) throw new HttpError(409, 'Checkout details changed. Review the order again.')
      return previous
    }
    const pending = await tx.order.findFirst({ where: { customerId: user.id, requestHash, status: 'awaiting_payment' }, include: { items: true } })
    if (pending) return pending
    const totals = await quote(tx, lines, address, req.body.couponCode)
    if (integer(req.body.expectedTotal, 'Reviewed total', 1) !== totals.total) throw new HttpError(409, 'Prices or shipping changed. Review the updated summary before paying.')
    for (const item of [...totals.items].sort((a, b) => a.variantId.localeCompare(b.variantId))) {
      const reserved = await tx.productVariant.updateMany({ where: { id: item.variantId, stock: { gte: item.quantity } }, data: { stock: { decrement: item.quantity } } })
      if (!reserved.count) throw new HttpError(409, `${item.name} stock changed. Please review your bag.`)
    }
    const { items, ...amounts } = totals
    const created = await tx.order.create({ data: { ...amounts, paymentMethod, ...(paymentMethod === 'cod' ? { status: 'confirmed', paymentStatus: 'cod_due' } : {}), customerId: user.id, idempotencyKey: key, requestHash, delivery: address, expiresAt: new Date(Date.now() + 60 * 60000), items: { create: items } }, include: { items: true } })
    await notifyOrder(tx, created.id, paymentMethod === 'cod' ? 'confirmed' : 'awaiting payment')
    return created
  }, { timeout: 15000 })
  if (order.status !== 'awaiting_payment') { res.json({ orderId: order.id, url: null }); return }
  const session = await ensurePayment(order, user.guestEmail ?? user.email)
  await applyPayment(session)
  res.json({ orderId: order.id, url: session.url })
})
commerce.get('/orders', async (req, res) => {
  const user = await customer(req)
  res.json(await prisma.order.findMany({ where: { customerId: user.id }, include: { items: true, returnRequest: true }, orderBy: { createdAt: 'desc' }, take: 100 }))
})
commerce.get('/orders/:id', async (req, res) => {
  const user = await customer(req)
  const order = await prisma.order.findFirst({ where: { id: String(req.params.id), customerId: user.id }, include: { items: true, returnRequest: true } })
  if (!order) throw new HttpError(404, 'Order not found.')
  res.json(order)
})
commerce.post('/orders/:id/payment', async (req, res) => {
  const user = await customer(req)
  const order = await prisma.order.findFirst({ where: { id: String(req.params.id), customerId: user.id }, include: { items: true, returnRequest: true } })
  if (!order) throw new HttpError(404, 'Order not found.')
  if (order.status !== 'awaiting_payment') throw new HttpError(409, 'This order is no longer awaiting payment.')
  const session = await ensurePayment(order, user.guestEmail ?? user.email)
  await applyPayment(session)
  res.json({ url: session.url })
})
commerce.post('/orders/:id/cancel', async (req, res) => {
  const user = await customer(req)
  const order = await prisma.order.findFirst({ where: { id: String(req.params.id), customerId: user.id }, include: { items: true } })
  if (order?.paymentMethod === 'cod' && ['confirmed', 'processing'].includes(order.status)) {
    await prisma.$transaction(async (tx) => {
      const changed = await tx.order.updateMany({ where: { id: order.id, status: { in: ['confirmed', 'processing'] }, paymentStatus: 'cod_due' }, data: { status: 'cancelled', paymentStatus: 'cancelled' } })
      if (!changed.count) throw new HttpError(409, 'Order can no longer be cancelled.')
      for (const item of order.items) await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } })
      await notifyOrder(tx, order.id, 'cancelled')
    })
    res.json({ ok: true }); return
  }
  if (!order || order.status !== 'awaiting_payment') throw new HttpError(409, 'Only unpaid orders can be cancelled here.')
  await cancelPayment(order, user.guestEmail ?? user.email)
  res.json({ ok: true })
})
