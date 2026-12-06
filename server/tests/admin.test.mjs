import assert from 'node:assert/strict'
import { test } from 'node:test'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { unlink } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createApp } from '../dist/app.js'
import { prisma } from '../dist/lib/prisma.js'

test('admin access, image uploads, product inventory conflicts, archiving and paid order transitions', async () => {
  const server = createApp('http://127.0.0.1:5173').listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}/api`
  let cookie = '', customerId, productId, orderId, uploadPath
  async function request(path, method = 'GET', body, auth = cookie) {
    const response = await fetch(`${base}${path}`, { method, headers: { cookie: auth, 'X-Atelier-Request': '1', 'Content-Type': Buffer.isBuffer(body) ? 'application/octet-stream' : 'application/json' }, ...(body ? { body: Buffer.isBuffer(body) ? body : JSON.stringify(body) } : {}) })
    if (response.headers.get('set-cookie')) cookie = response.headers.get('set-cookie').split(';')[0]
    return { status: response.status, data: await response.json() }
  }
  try {
    assert.equal((await request('/admin/products')).status, 401)
    const account = await request('/accounts/register', 'POST', { name: 'Admin Test', email: `admin-test-${randomUUID()}@example.com`, password: 'admin-test-password' })
    customerId = account.data.user.id
    for (const path of ['/admin/products','/admin/orders','/admin/messages','/admin/subscribers']) assert.equal((await request(path)).status, 403)
    assert.equal((await request('/admin/images', 'POST', Buffer.from('not an image'))).status, 403)
    assert.equal((await request('/admin/products/new', 'PUT', {})).status, 403)
    assert.equal((await request('/admin/products/missing/archive', 'POST', {})).status, 403)
    assert.equal((await request('/admin/orders/missing', 'PATCH', { status: 'shipped' })).status, 403)
    await prisma.customer.update({ where: { id: customerId }, data: { role: 'admin' } })
    assert.equal((await request('/admin/images', 'POST', Buffer.from('not an image at all'))).status, 400)
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1sAAAAASUVORK5CYII=', 'base64')
    const uploaded = await request('/admin/images', 'POST', png)
    assert.equal(uploaded.status, 201)
    uploadPath = resolve(process.env.UPLOAD_DIR ?? 'uploads', uploaded.data.url.split('/').at(-1))
    const imageResponse = await fetch(`${base.replace(/\/api$/, '')}${uploaded.data.url}`)
    assert.equal(imageResponse.status, 200)
    assert.deepEqual(Buffer.from(await imageResponse.arrayBuffer()), png)
    const data = { name: 'Admin fixture', slug: `admin-${randomUUID()}`, description: 'Product management test', category: 'Shirts', departments: ['women'], priceInCentavos: 10000, isNew: true, isBestSeller: false, isActive: true, images: [{ url: uploaded.data.url, alt: 'Test image' }], variants: [{ size: 'M', colorName: 'Ivory', colorHex: '#FFFFFF', stock: 5 }] }
    assert.equal((await request('/admin/products/new', 'PUT', { ...data, variants: [null] })).status, 400)
    const created = await request('/admin/products/new', 'PUT', data)
    assert.equal(created.status, 200)
    productId = created.data.id
    let current = (await request('/admin/products')).data.find((entry) => entry.id === productId)
    const edited = await request(`/admin/products/${productId}`, 'PUT', { ...current, name: 'Edited fixture', variants: [{ ...data.variants[0], stock: 7 }] })
    assert.equal(edited.status, 200)
    assert.equal(edited.data.variants[0].stock, 7)
    assert.equal((await request(`/admin/products/${productId}`, 'PUT', current)).status, 409)
    assert.equal((await request(`/admin/products/${productId}/archive`, 'POST', {})).status, 200)
    assert.equal((await request('/products')).data.products.some((entry) => entry.id === productId), false)
    assert.equal((await request('/admin/products/missing/archive', 'POST', {})).status, 404)
    current = (await request('/admin/products')).data.find((entry) => entry.id === productId)
    assert.equal((await request(`/admin/products/${productId}`, 'PUT', { ...current, isActive: true })).status, 200)
    assert.equal((await request('/products')).data.products.some((entry) => entry.id === productId), true)
    const order = await prisma.order.create({ data: { customerId, idempotencyKey: randomUUID(), requestHash: 'admin-test', subtotal: 10000, shipping: 0, total: 10000, delivery: {}, expiresAt: new Date(Date.now() + 60000) } })
    orderId = order.id
    assert.equal((await request(`/admin/orders/${orderId}`, 'PATCH', { status: 'processing' })).status, 409)
    await prisma.order.update({ where: { id: orderId }, data: { status: 'confirmed', paymentStatus: 'paid' } })
    assert.equal((await request(`/admin/orders/${orderId}`, 'PATCH', { status: 'delivered' })).status, 409)
    for (const status of ['processing','shipped','delivered']) assert.equal((await request(`/admin/orders/${orderId}`, 'PATCH', { status })).status, 200)
    assert.equal((await request(`/admin/orders/${orderId}`, 'PATCH', { status: 'processing' })).status, 409)
  } finally {
    if (customerId) {
      const fixtureCustomer = await prisma.customer.findUnique({ where: { id: customerId } })
      if (fixtureCustomer) await prisma.emailJob.deleteMany({ where: { to: fixtureCustomer.email } })
    }
    if (orderId) await prisma.order.delete({ where: { id: orderId } })
    if (productId) await prisma.product.delete({ where: { id: productId } })
    if (customerId) await prisma.customer.delete({ where: { id: customerId } })
    if (uploadPath) await unlink(uploadPath)
    await new Promise((resolve) => server.close(resolve))
    await prisma.$disconnect()
  }
})
