import { notifyOrder } from './notifications.js'
import express, { Router } from 'express'
import { mkdir, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { prisma } from './lib/prisma.js'
import { admin, hash, HttpError, integer, text } from './security.js'
import type { Department } from './generated/prisma/client.js'

export const adminRoutes = Router()
adminRoutes.use(async (req, _res, next) => { await admin(req); next() })
adminRoutes.get('/products', async (_req, res) => { const products = await prisma.product.findMany({ include: { images: { orderBy: { position: 'asc' } }, variants: { orderBy: { id: 'asc' } } }, orderBy: { createdAt: 'desc' } }); res.json(products.map((product) => ({ ...product, inventoryVersion: hash(JSON.stringify(product.variants)) }))) })
adminRoutes.post('/images', express.raw({ type: 'application/octet-stream', limit: '5mb' }), async (req, res) => {
  const data = req.body as Buffer
  if (!Buffer.isBuffer(data) || data.length < 12) throw new HttpError(400, 'Choose a PNG, JPEG, or WebP image under 5 MB.')
  const extension = data.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ? 'png' : data[0] === 255 && data[1] === 216 && data[2] === 255 ? 'jpg' : data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP' ? 'webp' : null
  if (!extension) throw new HttpError(400, 'Only PNG, JPEG, and WebP images are supported.')
  const filename = `${randomUUID()}.${extension}`
  const folder = resolve(process.env.UPLOAD_DIR ?? 'uploads')
  await mkdir(folder, { recursive: true }); await writeFile(resolve(folder, filename), data, { flag: 'wx' })
  res.status(201).json({ url: `/api/uploads/${filename}` })
})
function productData(body: Record<string, unknown>) {
  const slug = text(body.slug, 'Slug', 1, 150)
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new HttpError(400, 'Use lowercase words separated by hyphens for the slug.')
  const category = text(body.category, 'Category')
  if (!['Shirts','Trousers','T-Shirts','Outerwear','Accessories','Knitwear','Denim'].includes(category)) throw new HttpError(400, 'Choose a valid category.')
  if (!Array.isArray(body.departments) || !body.departments.length || !body.departments.every((entry) => ['women','men','accessories'].includes(entry))) throw new HttpError(400, 'Choose at least one valid department.')
  return { slug, name: text(body.name, 'Name', 2, 150), description: text(body.description, 'Description', 10, 5000), category, departments: body.departments as Department[], priceInCentavos: integer(body.priceInCentavos, 'Price', 1), isNew: body.isNew === true, isBestSeller: body.isBestSeller === true, isActive: body.isActive !== false }
}
adminRoutes.put('/products/:id', async (req, res) => {
  const data = productData(req.body)
  if (!Array.isArray(req.body.variants) || !req.body.variants.length || req.body.variants.length > 200) throw new HttpError(400, 'Provide 1?200 variants.')
  if (!Array.isArray(req.body.images) || !req.body.images.length || req.body.images.length > 12) throw new HttpError(400, 'Provide 1?12 product images.')
  const variants = req.body.variants.map((entry: Record<string, unknown>) => {
    if (!entry || typeof entry !== 'object') throw new HttpError(400, 'Each variant must contain size, color, and stock.')
    const colorHex = text(entry.colorHex, 'Color hex', 7, 7)
    if (!/^#[0-9a-f]{6}$/i.test(colorHex)) throw new HttpError(400, 'Color must be a six-digit hex code.')
    return { size: text(entry.size, 'Size', 1, 30), colorName: text(entry.colorName, 'Color', 1, 50), colorHex, stock: integer(entry.stock, 'Stock', 0, 100000) }
  })
  if (new Set(variants.map((entry: { size: string; colorName: string }) => JSON.stringify([entry.size, entry.colorName]))).size !== variants.length) throw new HttpError(400, 'Each size/color combination must be unique.')
  const images = req.body.images.map((entry: Record<string, unknown>, position: number) => {
    if (!entry || typeof entry !== 'object') throw new HttpError(400, 'Each image must contain a URL and description.')
    const url = text(entry.url, 'Image URL', 1, 2000)
    if (!/^https:\/\//.test(url) && !/^\/(images|api\/uploads)\/[a-zA-Z0-9._-]+$/.test(url)) throw new HttpError(400, 'Use an uploaded image, a local product image, or an HTTPS image URL.')
    return { url, alt: text(entry.alt || data.name, 'Image description', 1, 200), position }
  })
  const id = String(req.params.id) === 'new' ? randomUUID() : String(req.params.id)
  const result = await prisma.$transaction(async (tx) => {
    if (String(req.params.id) !== 'new') {
      if (!await tx.product.findUnique({ where: { id } })) throw new HttpError(404, 'Product not found.')
      await tx.$queryRaw`SELECT id FROM "ProductVariant" WHERE "productId" = ${id} ORDER BY id FOR UPDATE`
      const current = await tx.productVariant.findMany({ where: { productId: id }, orderBy: { id: 'asc' } })
      if (hash(JSON.stringify(current)) !== req.body.inventoryVersion) throw new HttpError(409, 'Inventory changed while you were editing. Reload the product before saving.')
    }
    await tx.product.upsert({ where: { id }, create: { id, ...data }, update: data })
    // Keep old variant IDs for order history and reservations; omitted variants become sold out.
    await tx.productVariant.updateMany({ where: { productId: id }, data: { stock: 0 } })
    for (const variant of variants) await tx.productVariant.upsert({ where: { productId_size_colorName: { productId: id, size: variant.size, colorName: variant.colorName } }, create: { productId: id, ...variant }, update: variant })
    await tx.productImage.deleteMany({ where: { productId: id } })
    await tx.productImage.createMany({ data: images.map((image: { url: string; alt: string; position: number }) => ({ ...image, productId: id })) })
    return tx.product.findUnique({ where: { id }, include: { variants: true, images: true } })
  })
  res.json(result)
})
adminRoutes.post('/products/:id/archive', async (req, res) => { const changed = await prisma.product.updateMany({ where: { id: String(req.params.id) }, data: { isActive: false } }); if (!changed.count) throw new HttpError(404, 'Product not found.'); res.json({ ok: true }) })
adminRoutes.get('/orders', async (_req, res) => {
  const orders = await prisma.order.findMany({ include: { items: true, returnRequest: true, customer: { select: { name: true, email: true, guestEmail: true } } }, orderBy: { createdAt: 'desc' }, take: 200 })
  res.json(orders.map((order) => ({ ...order, customer: { name: order.customer.name, email: order.customer.guestEmail ?? order.customer.email } })))
})
adminRoutes.patch('/orders/:id', async (req, res) => {
  const next = text(req.body.status, 'Status')
  const allowed: Record<string, string> = { confirmed: 'processing', processing: 'shipped', shipped: 'delivered' }
  const order = await prisma.order.findUnique({ where: { id: String(req.params.id) } })
  if (!order || !['paid', 'cod_due'].includes(order.paymentStatus) || allowed[order.status] !== next) throw new HttpError(409, 'Orders must be paid and move from confirmed to processing, shipped, then delivered.')
  const changed = await prisma.order.updateMany({ where: { id: order.id, status: order.status, paymentStatus: order.paymentStatus }, data: { status: next, ...(next === 'delivered' && order.paymentMethod === 'cod' ? { paymentStatus: 'paid' } : {}) } })
  if (!changed.count) throw new HttpError(409, 'Order status changed. Refresh and try again.')
  await notifyOrder(prisma, order.id, next)
  res.json({ ok: true })
})
adminRoutes.get('/messages', async (_req, res) => res.json(await prisma.contactMessage.findMany({ orderBy: { createdAt: 'desc' }, take: 200 })))
adminRoutes.get('/subscribers', async (_req, res) => res.json(await prisma.newsletterSubscription.findMany({ select: { email: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 1000 })))
