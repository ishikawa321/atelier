import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createServer } from 'vite'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

test('homepage, collections, and wishlist render API records with non-seed product IDs', async () => {
  globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} }
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
  try {
    const product = { id: 'database-only-product', slug: 'database-only-product', name: 'Database-only jacket', description: 'From the API', category: 'Outerwear', departments: ['women'], priceInCentavos: 123456, image: '/images/product-blazer.jpg', imageAlt: 'Jacket', colors: [{ name: 'Ivory', hex: '#FFFFFF' }], sizes: ['M'], isNew: true, isBestSeller: true, variants: [{ id: 'variant', size: 'M', colorName: 'Ivory', stock: 4 }] }
    client.setQueryData(['products'], [product])
    client.setQueryData(['storefront'], {
      collections: [{ slug: 'database-edit', name: 'Database collection', eyebrow: 'CURATED', description: 'Live collection', image: product.image, imageAlt: 'Jacket', productIds: [product.id] }],
      lookItems: [{ id: 'look', productId: product.id, label: 'Jacket', x: 30, y: 40 }],
    })
    const { useCartStore } = await server.ssrLoadModule('/src/store/cartStore.ts')
    product.images = [
      { id: 'back', url: '/back.jpg', alt: 'Jacket back', position: 1 },
      { id: 'front', url: '/front.jpg', alt: 'Jacket front', position: 0 },
    ]
    useCartStore.getState().setCatalog([product])
    Object.assign(useCartStore.getInitialState(), useCartStore.getState())
    const { useWishlistStore } = await server.ssrLoadModule('/src/store/wishlistStore.ts')
    useWishlistStore.setState({ productIds: [product.id, 'archived-product'] })
    Object.assign(useWishlistStore.getInitialState(), useWishlistStore.getState())
    const render = async (path, route = '/', pattern = '/') => {
      const { default: Component } = await server.ssrLoadModule(path)
      return renderToStaticMarkup(React.createElement(QueryClientProvider, { client }, React.createElement(MemoryRouter, { initialEntries: [route] }, React.createElement(Routes, null, React.createElement(Route, { path: pattern, element: React.createElement(Component) })))))
    }
    for (const section of ['NewArrivals', 'BestSellers', 'ShopTheLook']) {
      assert.match(await render(`/src/components/home/${section}.tsx`), /Database-only jacket/)
    }
    const details = await render('/src/pages/ProductDetailsPage.tsx', '/products/database-only-product', '/products/:slug')
    assert.match(details, /View photo 1: Jacket front/)
    assert.match(details, /View photo 2: Jacket back/)
    assert.match(details, /Zoom Jacket front/)
    assert.match(details, /Previous photo/)
    assert.match(details, /Next photo/)
    assert.match(details, /Zoom in/)
    assert.match(details, /4 in stock; 0 in your bag; 4 more can be added/)
    const soldOut = { ...product, variants: product.variants.map((variant) => ({ ...variant, stock: 0 })) }
    client.setQueryData(['products'], [soldOut])
    useCartStore.getState().setCatalog([soldOut])
    Object.assign(useCartStore.getInitialState(), useCartStore.getState())
    const soldOutDetails = await render('/src/pages/ProductDetailsPage.tsx', '/products/database-only-product', '/products/:slug')
    assert.match(soldOutDetails, /This product is sold out/)
    assert.match(soldOutDetails, /<option[^>]*value="M"[^>]*disabled=""[^>]*>M - Sold out/)
    assert.match(soldOutDetails, /<button[^>]*type="submit"[^>]*disabled=""[^>]*>Sold Out/)
    client.setQueryData(['products'], [product])
    useCartStore.getState().setCatalog([product])
    Object.assign(useCartStore.getInitialState(), useCartStore.getState())
    const collection = await render('/src/pages/CollectionsPage.tsx', '/collections/database-edit', '/collections/:slug')
    assert.match(collection, /Database collection/)
    assert.match(collection, /Database-only jacket/)
    const wishlist = await render('/src/pages/WishlistPage.tsx')
    assert.match(wishlist, /Database-only jacket/)
    assert.match(wishlist, /Remove unavailable saved products/)

    client.setQueryData(['products'], [])
    assert.match(await render('/src/components/home/NewArrivals.tsx'), /No new arrivals are available/)
    assert.match(await render('/src/components/home/BestSellers.tsx'), /No best sellers are featured/)
    assert.match(await render('/src/pages/CollectionsPage.tsx', '/collections/database-edit', '/collections/:slug'), /No products are currently available/)
  } finally { client.clear(); await server.close() }
})
