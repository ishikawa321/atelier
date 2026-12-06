import assert from 'node:assert/strict'
import { test } from 'node:test'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { createApp } from '../dist/app.js'
import { prisma } from '../dist/lib/prisma.js'

test('contact validation and consented newsletter subscriptions persist without duplicate signups', async () => {
  const server = createApp('http://127.0.0.1:5173').listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}/api`
  const email = `support-${randomUUID()}@example.com`
  async function post(path, body, headers = {}) {
    const response = await fetch(`${base}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Atelier-Request': '1', ...headers }, body: JSON.stringify(body) })
    return { status: response.status, data: await response.json() }
  }
  try {
    const message = { name: 'Support Test', email, message: 'Please help me understand my test order.' }
    assert.equal((await post('/contact', { ...message, message: 'short' })).status, 400)
    assert.equal((await post('/contact', { ...message, email: 'invalid' })).status, 400)
    assert.equal((await post('/contact', message, { origin: 'https://invalid.example' })).status, 403)
    assert.equal(await prisma.contactMessage.count({ where: { email } }), 0)
    const saved = await post('/contact', message)
    assert.equal(saved.status, 201)
    assert.match(saved.data.message, /saved/)
    assert.equal((await prisma.contactMessage.findFirstOrThrow({ where: { email } })).message, message.message)
    assert.equal((await post('/newsletter', { email, consent: false })).status, 400)
    assert.equal((await post('/newsletter', { email, consent: 'true' })).status, 400)
    assert.equal((await post('/newsletter', { email: 'invalid', consent: true })).status, 400)
    assert.equal(await prisma.newsletterSubscription.count({ where: { email } }), 0)
    assert.equal((await post('/newsletter', { email: email.toUpperCase(), consent: true })).status, 200)
    const original = await prisma.newsletterSubscription.findUniqueOrThrow({ where: { email } })
    assert.equal((await post('/newsletter', { email: ` ${email} `, consent: true })).status, 200)
    assert.equal(await prisma.newsletterSubscription.count({ where: { email } }), 1)
    assert.deepEqual(await prisma.newsletterSubscription.findUniqueOrThrow({ where: { email } }), original)
  } finally {
    await prisma.emailJob.deleteMany({ where: { to: email } })
    await prisma.contactMessage.deleteMany({ where: { email } })
    await prisma.newsletterSubscription.deleteMany({ where: { email } })
    await new Promise((resolve) => server.close(resolve))
    await prisma.$disconnect()
  }
})
