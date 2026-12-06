import assert from 'node:assert/strict'
import { test } from 'node:test'
import { once } from 'node:events'
import { randomUUID, createHmac } from 'node:crypto'
import { createApp } from '../dist/app.js'
import { prisma } from '../dist/lib/prisma.js'
import { applyPayment } from '../dist/payments.js'
import { shippingCost } from '../dist/commerce.js'

test('checkout verifies totals, reserves stock once, and confirms only verified payment', async () => {
  const originalFetch = globalThis.fetch
  const env = { key: process.env.STRIPE_SECRET_KEY, secret: process.env.STRIPE_WEBHOOK_SECRET }
  process.env.STRIPE_SECRET_KEY = 'sk_test_checkout_fixture'
  process.env.STRIPE_WEBHOOK_SECRET = 'checkout_fixture'
  const sessions = new Map()
  const eventIds = []
  globalThis.fetch = async (url, options) => {
    if (!String(url).startsWith('https://api.stripe.com/')) return originalFetch(url, options)
    if (String(url).endsWith('/expire')) {
      const session = sessions.get(String(url).split('/').at(-2))
      session.status = 'expired'
      session.url = null
      return Response.json(session)
    }
    if (options.method === 'POST') {
      const body = options.body
      const orderId = body.get('metadata[orderId]')
      const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } })
      const session = { id: `cs_${orderId}`, url: 'https://example.com/test-payment', status: 'open', payment_status: 'unpaid', amount_total: order.total, currency: 'php', livemode: false, metadata: { orderId } }
      sessions.set(session.id, session)
      return Response.json(session)
    }
    return Response.json(sessions.get(String(url).split('/').at(-1)))
  }
  const server = createApp('http://127.0.0.1:5173').listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}/api`
  let customerId
  let productId
  let cookie = ''
  async function request(path, body, method = 'POST') {
    const response = await originalFetch(`${base}${path}`, { method, headers: { 'Content-Type': 'application/json', 'X-Atelier-Request': '1', cookie }, ...(body ? { body: JSON.stringify(body) } : {}) })
    if (response.headers.get('set-cookie')) cookie = response.headers.get('set-cookie').split(';')[0]
    return { status: response.status, data: await response.json() }
  }
  async function notification(event, { invalid = false, timestamp = Math.floor(Date.now() / 1000) } = {}) {
    const body = typeof event === 'string' ? event : JSON.stringify(event)
    const signature = createHmac('sha256', 'checkout_fixture').update(`${timestamp}.${body}`).digest('hex')
    return originalFetch(`${base}/payments/webhook`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Stripe-Signature': `t=${timestamp}, v1=${invalid ? '0'.repeat(64) : signature}` }, body })
  }
  try {
    const registered = await request('/accounts/register', { name: 'Checkout Test', email: `checkout-${randomUUID()}@example.com`, password: 'checkout-test-password' })
    customerId = registered.data.user.id
    const product = await prisma.product.create({ data: { slug: `checkout-${randomUUID()}`, name: 'Checkout fixture', description: 'Integration test', category: 'Shirts', departments: ['women'], priceInCentavos: 10000, variants: { create: { size: 'M', colorName: 'Ivory', colorHex: '#FFFFFF', stock: 3 } } }, include: { variants: true } })
    productId = product.id
    const items = [{ productId, size: 'M', color: 'Ivory', quantity: 2, unitPrice: 1 }]
    const delivery = { name: 'Test Recipient', phone: '09171234567', line1: '123 Test Street', city: 'Manila', province: 'Metro Manila', postalCode: '1000', country: 'PH' }
    assert.equal((await request('/checkout/quote', { items, delivery: { ...delivery, postalCode: 'bad' } })).status, 400)
    assert.equal((await request('/checkout/quote', { items: [{ ...items[0], quantity: 4 }], delivery })).status, 409)
    const reviewed = await request('/checkout/quote', { items, delivery })
    assert.equal(reviewed.status, 200)
    assert.equal(reviewed.data.subtotal, 20000)
    assert.equal(reviewed.data.shipping, shippingCost(20000, 'Metro Manila'))
    const provincial = await request('/checkout/quote', { items, delivery: { ...delivery, province: 'Cebu' } })
    assert.equal(provincial.data.shipping, shippingCost(20000, 'Cebu'))
    assert.equal(shippingCost(Number(process.env.FREE_SHIPPING_THRESHOLD ?? 500000), 'Cebu'), 0)
    const payload = { items, delivery, expectedTotal: reviewed.data.total, idempotencyKey: randomUUID() }
    assert.equal((await request('/checkout', { ...payload, expectedTotal: 1 })).status, 409)
    const attempts = await Promise.all([request('/checkout', payload), request('/checkout', payload), request('/checkout', { ...payload, idempotencyKey: randomUUID() })])
    for (const attempt of attempts) assert.equal(attempt.status, 200)
    assert.equal(new Set(attempts.map((entry) => entry.data.orderId)).size, 1)
    assert.equal(await prisma.order.count({ where: { customerId } }), 1)
    assert.equal((await prisma.productVariant.findUniqueOrThrow({ where: { id: product.variants[0].id } })).stock, 1)
    assert.equal((await request('/checkout', { ...payload, delivery: { ...delivery, city: 'Makati' } })).status, 409)
    const orderId = attempts[0].data.orderId
    assert.equal((await request(`/orders/${orderId}`, undefined, 'GET')).data.paymentStatus, 'pending')
    const session = sessions.get(`cs_${orderId}`)
    await assert.rejects(applyPayment({ ...session, payment_status: 'paid', amount_total: 1 }), /does not match/)
    await applyPayment({ ...session, status: 'complete', payment_status: 'paid' })
    await applyPayment({ ...session, status: 'complete', payment_status: 'paid' })
    const confirmed = await request(`/orders/${orderId}`, undefined, 'GET')
    assert.equal(confirmed.data.status, 'confirmed')
    assert.equal(confirmed.data.total, reviewed.data.total)
    assert.equal((await request('/checkout', payload)).data.orderId, orderId)
    assert.equal(await prisma.order.count({ where: { customerId } }), 1)
    const successEvent = { id: `evt_${randomUUID()}`, type: 'checkout.session.completed', livemode: false, data: { object: { ...session, status: 'complete', payment_status: 'paid' } } }
    eventIds.push(successEvent.id)
    assert.equal((await notification(successEvent, { invalid: true })).status, 400)
    assert.equal((await notification(successEvent, { timestamp: Math.floor(Date.now() / 1000) - 600 })).status, 400)
    assert.equal((await notification('{broken')).status, 400)
    assert.equal((await notification({ ...successEvent, livemode: true })).status, 400)
    assert.equal((await notification({ ...successEvent, data: {} })).status, 400)
    assert.equal((await notification(successEvent)).status, 200)
    assert.equal((await notification(successEvent)).status, 200)
    assert.equal(await prisma.paymentEvent.count({ where: { id: successEvent.id } }), 1)
    for (const outcome of ['failed', 'expired', 'cancelled']) {
      await prisma.productVariant.update({ where: { id: product.variants[0].id }, data: { stock: 3 } })
      const next = await request('/checkout', { ...payload, idempotencyKey: randomUUID() })
      assert.equal(next.status, 200)
      const nextSession = sessions.get(`cs_${next.data.orderId}`)
      if (outcome === 'cancelled') {
        assert.equal((await request(`/orders/${next.data.orderId}/cancel`, {})).status, 200)
      } else {
        const event = { id: `evt_${randomUUID()}`, type: outcome === 'failed' ? 'checkout.session.async_payment_failed' : 'checkout.session.expired', livemode: false, data: { object: { ...nextSession, status: outcome === 'failed' ? 'complete' : 'expired' } } }
        eventIds.push(event.id)
        assert.equal((await notification(event)).status, 200)
        assert.equal((await notification(event)).status, 200)
      }
      const finalOrder = await request(`/orders/${next.data.orderId}`, undefined, 'GET')
      assert.equal(finalOrder.data.status, 'cancelled')
      assert.equal(finalOrder.data.paymentStatus, outcome === 'failed' ? 'failed' : 'cancelled')
      assert.equal((await prisma.productVariant.findUniqueOrThrow({ where: { id: product.variants[0].id } })).stock, 3)
    }
  } finally {
    if (customerId) {
      const fixtureCustomer = await prisma.customer.findUnique({ where: { id: customerId } })
      if (fixtureCustomer) await prisma.emailJob.deleteMany({ where: { to: fixtureCustomer.email } })
    }
    globalThis.fetch = originalFetch
    if (env.key === undefined) delete process.env.STRIPE_SECRET_KEY; else process.env.STRIPE_SECRET_KEY = env.key
    if (env.secret === undefined) delete process.env.STRIPE_WEBHOOK_SECRET; else process.env.STRIPE_WEBHOOK_SECRET = env.secret
    if (customerId) { await prisma.order.deleteMany({ where: { customerId } }); await prisma.customer.delete({ where: { id: customerId } }) }
    if (productId) await prisma.product.delete({ where: { id: productId } })
    await prisma.paymentEvent.deleteMany({ where: { id: { in: eventIds } } })
    await new Promise((resolve) => server.close(resolve))
    await prisma.$disconnect()
  }
})
