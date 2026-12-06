import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma/client.ts'
import { getDatabaseUrl } from '../database-url.ts'
import { collections } from './fixtures/collections.ts'

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: getDatabaseUrl() }) })
try {
  await prisma.$transaction(async (tx) => {
    for (const [position, entry] of collections.entries()) {
      const { productIds, ...data } = entry
      // Initialize missing content without replacing database edits.
      await tx.collection.upsert({ where: { slug: data.slug }, create: { ...data, position }, update: {} })
      for (const [position, productId] of productIds.entries()) {
        if (!await tx.product.findUnique({ where: { id: productId } })) continue
        await tx.collectionProduct.upsert({
          where: { collectionSlug_productId: { collectionSlug: data.slug, productId } },
          create: { collectionSlug: data.slug, productId, position }, update: {},
        })
      }
    }
    const lookItems = [
      { id: 'everyday-shirt', productId: 'product-001', label: 'Shirt', x: 34, y: 35, position: 0 },
      { id: 'everyday-trousers', productId: 'product-002', label: 'Trousers', x: 32, y: 70, position: 1 },
    ]
    for (const item of lookItems) {
      if (!await tx.product.findUnique({ where: { id: item.productId } })) continue
      await tx.lookItem.upsert({ where: { id: item.id }, create: item, update: {} })
    }
  })
  console.log('Initialized database collections and Shop the Look selections.')
} finally {
  await prisma.$disconnect()
}
