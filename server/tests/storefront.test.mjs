import assert from 'node:assert/strict'
import { test } from 'node:test'
import { once } from 'node:events'
import { createApp } from '../dist/app.js'
import { prisma } from '../dist/lib/prisma.js'

test('storefront HTTP endpoints return PostgreSQL products and curated membership', async () => {
  const server = createApp('http://127.0.0.1:5173').listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}/api`
  try {
    const response = await fetch(`${base}/products`)
    assert.equal(response.status, 200)
    const catalog = await response.json()
    const products = await prisma.product.findMany({ where: { isActive: true }, orderBy: { id: 'asc' }, include: { variants: { orderBy: { id: 'asc' } } } })
    assert.deepEqual(catalog.products.map(({ id, name, priceInCentavos }) => ({ id, name, priceInCentavos })), products.map(({ id, name, priceInCentavos }) => ({ id, name, priceInCentavos })))
    assert.equal(catalog.total, products.length)
    for (const product of products) {
      assert.deepEqual(catalog.products.find((entry) => entry.id === product.id).variants.map(({ id, stock }) => ({ id, stock })), product.variants.map(({ id, stock }) => ({ id, stock })))
    }
    const storefrontResponse = await fetch(`${base}/storefront`)
    assert.equal(storefrontResponse.status, 200)
    const storefront = await storefrontResponse.json()
    const collections = await prisma.collection.findMany({ where: { isActive: true }, orderBy: [{ position: 'asc' }, { slug: 'asc' }], include: { products: { where: { product: { isActive: true } }, orderBy: { position: 'asc' } } } })
    assert.deepEqual(storefront.collections, collections.map(({ products, ...entry }) => ({ ...entry, productIds: products.map((product) => product.productId) })))
    assert.deepEqual(storefront.lookItems, await prisma.lookItem.findMany({ where: { product: { isActive: true } }, orderBy: [{ position: 'asc' }, { id: 'asc' }] }))
    console.log(`Verified ${catalog.total} database products, ${storefront.collections.length} collections, and ${storefront.lookItems.length} styled selections.`)
  } finally {
    await new Promise((resolve) => server.close(resolve))
    await prisma.$disconnect()
  }
})
