import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createServer } from 'vite'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const fixture = {
  id: 'stock-shirt', slug: 'stock-shirt', name: 'Stock shirt', description: 'Stock test product', category: 'Shirts', departments: ['women'],
  priceInCentavos: 10000, image: '/images/product-linen-shirt.jpg', imageAlt: 'Shirt',
  colors: [{ name: 'Ivory',hex: '#FFFFFF' }], sizes: ['M','L'], isNew: true, isBestSeller: false,
  images: [{ id: 'image',url: '/images/product-linen-shirt.jpg',alt: 'Shirt',position: 0 }],
  variants: [{ id: 'm',size: 'M',colorName: 'Ivory',colorHex: '#FFFFFF',stock: 2 }, { id: 'l',size: 'L',colorName: 'Ivory',colorHex: '#FFFFFF',stock: 0 }],
}

test('catalog refresh updates stock, rejects offline additions, and renders stock controls', async () => {
  const originalFetch = globalThis.fetch
  const storage = new Map()
  globalThis.localStorage = { getItem: (key) => storage.get(key) ?? null, setItem: (key,value) => storage.set(key,value), removeItem: (key) => storage.delete(key) }
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  try {
    const { fetchProducts } = await server.ssrLoadModule('/src/lib/productsApi.ts')
    const { useCartStore } = await server.ssrLoadModule('/src/store/cartStore.ts')
    // Static rendering uses Zustand's server snapshot; expose this test's seeded state.
    const serverSnapshot = useCartStore.getInitialState()
    const { default: QuickAdd } = await server.ssrLoadModule('/src/components/product/QuickAdd.tsx')
    const { default: CartPage } = await server.ssrLoadModule('/src/pages/CartPage.tsx')
    globalThis.fetch = async () => new Response(JSON.stringify({ products: [fixture],total: 1 }))
    await fetchProducts()
    assert.equal(useCartStore.getState().addItem(fixture.id,'M','Ivory',2),true)
    Object.assign(serverSnapshot, useCartStore.getState())
    const quickAdd = renderToStaticMarkup(React.createElement(MemoryRouter,null,React.createElement(QuickAdd,{ product: fixture })))
    assert.match(quickAdd, /<option[^>]*value="L"[^>]*disabled=""[^>]*>L - Sold out/)
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
    const renderBag = (product) => {
      Object.assign(serverSnapshot, useCartStore.getState())
      queryClient.setQueryData(['products'],[product])
      return renderToStaticMarkup(React.createElement(QueryClientProvider,{ client: queryClient },React.createElement(MemoryRouter,null,React.createElement(CartPage))))
    }
    const inStock = renderBag(fixture)
    assert.match(inStock, /2 in stock/)
    assert.doesNotMatch(inStock, /0 available/)
    assert.match(inStock, /aria-label="Increase quantity" disabled=""/)
    const reduced = { ...fixture, variants: fixture.variants.map((variant) => ({ ...variant,stock: variant.size === 'M' ? 1 : 0 })) }
    useCartStore.getState().setCatalog([reduced])
    const overstock = renderBag(reduced)
    assert.match(overstock,/Your bag has 2, but only 1 are in stock/)
    assert.match(overstock,/Reduce to 1/)
    assert.doesNotMatch(overstock,/Continue to checkout/)
    const soldOut = renderBag({ ...reduced,variants: [] })
    assert.match(soldOut,/0 available/)
    assert.match(soldOut,/Remove unavailable item/)
    queryClient.clear()

    globalThis.fetch = async () => { throw new TypeError('API offline') }
    await assert.rejects(fetchProducts(),/Could not load products/)
    assert.equal(useCartStore.getState().addItem(fixture.id,'M','Ivory'),false)
    assert.match(useCartStore.getState().getAddError(fixture.id,'M','Ivory'),/could not be refreshed/)
    globalThis.fetch = async () => new Response(JSON.stringify({ products: [fixture],total: 1 }))
    await fetchProducts()
    assert.equal(useCartStore.getState().catalogError,null)
  } finally { globalThis.fetch = originalFetch; await server.close() }
})
