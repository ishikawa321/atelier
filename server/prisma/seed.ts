import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma/client.ts'
import { getDatabaseUrl } from '../database-url.ts'
import { demoProducts } from './fixtures/products.ts'

const adapter = new PrismaPg({
  connectionString: getDatabaseUrl(),
})

const prisma = new PrismaClient({ adapter })

async function main() {
  for (const product of demoProducts) {
    await prisma.$transaction(async (tx) => {
      const data = {
        slug: product.slug,
        name: product.name,
        description: product.description,
        category: product.category,
        departments: product.departments,
        priceInCentavos: product.priceInCentavos,
        isNew: product.isNew,
        isBestSeller: product.isBestSeller,
      }

      await tx.product.upsert({
        where: { id: product.id },
        update: data,
        create: {
          id: product.id,
          ...data,
        },
      })

      await tx.productImage.upsert({
        where: {
          productId_position: {
            productId: product.id,
            position: 0,
          },
        },
        update: {
          url: product.image,
          alt: product.imageAlt,
        },
        create: {
          productId: product.id,
          position: 0,
          url: product.image,
          alt: product.imageAlt,
        },
      })

      for (const size of product.sizes) {
        for (const color of product.colors) {
          await tx.productVariant.upsert({
            where: {
              productId_size_colorName: {
                productId: product.id,
                size,
                colorName: color.name,
              },
            },
            update: {
              colorHex: color.hex,
            },
            create: {
              productId: product.id,
              size,
              colorName: color.name,
              colorHex: color.hex,
              stock: 10,
            },
          })
        }
      }
    })

    console.log(`Saved: ${product.name}`)
  }

  console.log('\nProduct seed completed successfully.')
  console.log(`Products: ${await prisma.product.count()}`)
  console.log(`Images: ${await prisma.productImage.count()}`)
  console.log(`Variants: ${await prisma.productVariant.count()}`)
}

main()
  .catch((error: unknown) => {
    console.error('Product seed failed:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })