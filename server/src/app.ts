import { googleAuth } from './googleAuth.js'
import { resolve } from 'node:path'
import { accounts } from './accounts.js'
import { commerce } from './commerce.js'
import { adminRoutes } from './admin.js'
import { support } from './support.js'
import { HttpError } from './security.js'
import { features } from './features.js'
import { webhook, walletWebhook } from './payments.js'
import express from 'express'
import type { ErrorRequestHandler } from 'express'
import cors from 'cors'
import helmet from 'helmet'
import type { Prisma } from './generated/prisma/client.js'
import { prisma } from './lib/prisma.js'

type CatalogProduct = Prisma.ProductGetPayload<{
  include: {
    images: true
    variants: true
  }
}>

function formatProduct(product: CatalogProduct) {
  const colors = Array.from(
    new Map(
      product.variants.map((variant) => [
        variant.colorName,
        {
          name: variant.colorName,
          hex: variant.colorHex,
        },
      ]),
    ).values(),
  )

  const sizes = Array.from(
    new Set(product.variants.map((variant) => variant.size)),
  )

  const firstImage = product.images[0]

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    category: product.category,
    departments: product.departments,
    priceInCentavos: product.priceInCentavos,
    isNew: product.isNew,
    isBestSeller: product.isBestSeller,
    image: firstImage?.url ?? '',
    imageAlt: firstImage?.alt ?? product.name,
    colors,
    sizes,
    images: product.images.map((image) => ({
      id: image.id,
      url: image.url,
      alt: image.alt,
      position: image.position,
    })),
    variants: product.variants.map((variant) => ({
      id: variant.id,
      size: variant.size,
      colorName: variant.colorName,
      colorHex: variant.colorHex,
      stock: variant.stock,
    })),
  }
}

export function createApp(clientOrigin: string) {
  const app = express()

  app.disable('x-powered-by')
  app.use(helmet())

  app.use(
    cors({
      origin: clientOrigin,
      credentials: true,
    }),
  )

  app.post('/api/payments/webhook', express.raw({ type: 'application/json', limit: '1mb' }), webhook)
  app.post('/api/payments/paymongo/webhook', express.raw({ type: 'application/json', limit: '1mb' }), walletWebhook)
  // Cookie-authenticated writes must come from our frontend, with a custom header.
  app.use('/api', (req, res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      const origin = req.get('origin')
      if ((origin && origin !== clientOrigin) || req.get('x-atelier-request') !== '1') {
        res.status(403).json({ message: 'Invalid request origin. Reload the site and try again.' }); return
      }
    }
    res.set('Cache-Control', 'no-store')
    next()
  })
  app.use(express.json({ limit: '200kb' }))
  app.use('/api/accounts/google', googleAuth)
  app.use('/api/accounts', accounts)
  app.use('/api/admin', adminRoutes)
  app.use('/api', features, commerce, support)
  app.use('/api/uploads', express.static(resolve(process.env.UPLOAD_DIR ?? 'uploads'), { dotfiles: 'deny' }))

  app.get('/api/health', (_request, response) => {
    response.status(200).json({
      status: 'ok',
      message: 'ATELIER. API is running',
    })
  })

  app.get('/api/storefront', async (_request, response) => {
    const [collections, lookItems] = await Promise.all([
      prisma.collection.findMany({
        where: { isActive: true },
        orderBy: [{ position: 'asc' }, { slug: 'asc' }],
        include: { products: { where: { product: { isActive: true } }, orderBy: { position: 'asc' } } },
      }),
      prisma.lookItem.findMany({ where: { product: { isActive: true } }, orderBy: [{ position: 'asc' }, { id: 'asc' }] }),
    ])
    response.json({
      collections: collections.map(({ products, ...collection }) => ({ ...collection, productIds: products.map((entry) => entry.productId) })),
      lookItems,
    })
  })

  app.get('/api/products', async (_request, response) => {
    const products = await prisma.product.findMany({
      where: {
        isActive: true,
      },
      include: {
        images: {
          orderBy: {
            position: 'asc',
          },
        },
        variants: {
          orderBy: {
            id: 'asc',
          },
        },
      },
      orderBy: {
        id: 'asc',
      },
    })

    response.status(200).json({
      products: products.map(formatProduct),
      total: products.length,
    })
  })

  app.get('/api/products/:slug', async (request, response) => {
    const slug = request.params.slug

    if (
      slug.length > 150 ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
    ) {
      response.status(400).json({
        message: 'Invalid product address.',
      })
      return
    }

    const product = await prisma.product.findUnique({
      where: {
        slug,
      },
      include: {
        images: {
          orderBy: {
            position: 'asc',
          },
        },
        variants: {
          orderBy: {
            id: 'asc',
          },
        },
      },
    })

    if (!product || !product.isActive) {
      response.status(404).json({
        message: 'Product not found.',
      })
      return
    }

    response.status(200).json({
      product: formatProduct(product),
    })
  })

  app.use((_request, response) => {
    response.status(404).json({
      message: 'API route not found',
    })
  })

  const handleError: ErrorRequestHandler = (
    error: unknown,
    _request,
    response,
    next,
  ) => {
    if (response.headersSent) {
      next(error)
      return
    }

    if (error instanceof HttpError) { response.status(error.status).json({ message: error.message }); return }
    if (typeof error === 'object' && error && 'code' in error && error.code === 'P2002') { response.status(409).json({ message: 'This record already exists. Refresh and try again.' }); return }

    if (error instanceof SyntaxError && 'body' in error) {
      response.status(400).json({
        message: 'Request contains invalid JSON.',
      })
      return
    }

    console.error(
      'API request failed:',
      error instanceof Error ? error.message : 'Unknown error',
    )

    response.status(500).json({
      message: 'Something went wrong. Please try again.',
    })
  }

  app.use(handleError)

  return app
}
