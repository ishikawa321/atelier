import assert from 'node:assert/strict'
import { test } from 'node:test'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { createApp } from '../dist/app.js'
import { prisma } from '../dist/lib/prisma.js'
import { hash, token } from '../dist/security.js'

test('accounts protect sessions and addresses, persist selections, and consume resets once', async () => {
  const origin = 'http://127.0.0.1:5173'
  const server = createApp(origin).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}/api/accounts`
  const ids = []
  const password = 'account-test-password-123'
  async function request(path, method = 'GET', body, cookie = '', extra = {}) {
    const response = await fetch(`${base}${path}`, { method, headers: { origin, 'X-Atelier-Request': '1', 'Content-Type': 'application/json', cookie, ...extra }, ...(body ? { body: JSON.stringify(body) } : {}) })
    return { status: response.status, data: await response.json(), cookie: response.headers.get('set-cookie') }
  }
  try {
    const email = `account-test-${randomUUID()}@example.com`
    const first = await request('/register', 'POST', { name: 'Test Customer', email, password })
    assert.equal(first.status, 201)
    ids.push(first.data.user.id)
    assert.equal(first.data.user.passwordHash, undefined)
    assert.match(first.cookie, /HttpOnly/i)
    assert.match(first.cookie, /SameSite=Lax/i)
    const cookie = first.cookie.split(';')[0]
    const secret = cookie.slice('atelier_session='.length)
    const session = await prisma.session.findUnique({ where: { tokenHash: hash(secret) } })
    assert.equal(session.customerId, first.data.user.id)
    assert.notEqual(session.tokenHash, secret)
    assert.equal((await request('/login', 'POST', { email, password: 'wrong-password' })).status, 401)
    assert.equal((await request('/profile', 'PATCH', { name: 'Updated Customer' }, cookie, { origin: 'https://invalid.example' })).status, 403)
    assert.equal((await request('/profile', 'PATCH', { name: 'Updated Customer' }, cookie)).data.user.name, 'Updated Customer')
    const cart = [{ productId: 'test-product', size: 'M', color: 'Ivory', quantity: 2 }]
    assert.equal((await request('/selections', 'PUT', { cart, productIds: ['test-product'] }, cookie)).status, 200)
    assert.equal((await request('/selections', 'PUT', { cart: [], productIds: null }, cookie)).status, 400)
    const saved = await request('/session', 'GET', undefined, cookie)
    assert.deepEqual(saved.data.cart, cart)
    assert.deepEqual(saved.data.wishlist, ['test-product'])
    const address = { name: 'Test Recipient', phone: '09171234567', line1: '123 Test Street', line2: '', city: 'Manila', province: 'Metro Manila', postalCode: '1000', country: 'PH' }
    const added = await request('/addresses', 'POST', address, cookie)
    assert.equal(added.status, 201)
    const second = await request('/register', 'POST', { name: 'Other Customer', email: `account-test-${randomUUID()}@example.com`, password })
    ids.push(second.data.user.id)
    const otherCookie = second.cookie.split(';')[0]
    assert.deepEqual((await request('/addresses', 'GET', undefined, otherCookie)).data, [])
    assert.equal((await request(`/addresses/${added.data.id}`, 'PUT', address, otherCookie)).status, 404)
    assert.equal((await request(`/addresses/${added.data.id}`, 'PUT', { ...address, city: 'Makati' }, cookie)).status, 200)
    assert.equal((await request('/addresses', 'GET', undefined, cookie)).data[0].city, 'Makati')
    const reset = token()
    await prisma.passwordReset.create({ data: { tokenHash: hash(reset), customerId: ids[0], expiresAt: new Date(Date.now() + 60000) } })
    const newPassword = 'changed-test-password-456'
    assert.equal((await request('/reset-password', 'POST', { token: reset, password: newPassword })).status, 200)
    assert.equal((await request('/session', 'GET', undefined, cookie)).data.user, null)
    assert.equal((await request('/reset-password', 'POST', { token: reset, password: newPassword })).status, 400)
    assert.equal((await request('/login', 'POST', { email, password })).status, 401)
    const login = await request('/login', 'POST', { email, password: newPassword })
    assert.equal(login.status, 200)
    assert.deepEqual(login.data.cart, cart)
    assert.deepEqual(login.data.wishlist, ['test-product'])
    const nextCookie = login.cookie.split(';')[0]
    assert.equal((await request('/logout', 'POST', {}, nextCookie)).status, 200)
    assert.equal((await request('/session', 'GET', undefined, nextCookie)).data.user, null)
    assert.equal((await request('/addresses', 'GET', undefined, nextCookie)).status, 401)
  } finally {
    await prisma.customer.deleteMany({ where: { id: { in: ids } } })
    await new Promise((resolve) => server.close(resolve))
    await prisma.$disconnect()
  }
})
