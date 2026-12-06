import assert from 'node:assert/strict'
import { test } from 'node:test'
import { access } from 'node:fs/promises'
import { createServer } from 'vite'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

test('catalog loading, errors, retries, empty and stale states remain accessible', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  try {
    const { default: CatalogResults } = await server.ssrLoadModule('/src/components/product/CatalogResults.tsx')
    const base = { data: undefined, isPending: false, isError: false, isFetching: false, refetch() {} }
    const render = (patch, count = 0) => renderToStaticMarkup(React.createElement(CatalogResults, { query: { ...base, ...patch }, count, emptyMessage: 'No products available.' }, React.createElement('p', null, 'Saved catalog content')))
    assert.match(render({ isPending: true }), /role="status"[^>]*>Loading products/)
    const failed = render({ isError: true })
    assert.match(failed, /role="alert"/)
    assert.match(failed, /Try again/)
    assert.doesNotMatch(failed, /Saved catalog content/)
    assert.match(render({ isError: true, isFetching: true }), /disabled=""/)
    assert.match(render({ data: [] }), /No products available/)
    const stale = render({ data: [{}], isError: true }, 1)
    assert.match(stale, /Showing the last loaded catalog/)
    assert.match(stale, /Saved catalog content/)
  } finally { await server.close() }
})

test('responsive images resolve to generated assets and preserve uploaded or external URLs', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  try {
    const { responsiveImage } = await server.ssrLoadModule('/src/lib/responsiveImage.ts')
    const names = ['brand-story', 'category-accessories', 'category-men', 'category-women', 'hero-model', 'product-blazer', 'product-cardigan', 'product-cotton-tee', 'product-denim', 'product-leather-tote', 'product-linen-shirt', 'product-trench', 'product-trousers', 'seasonal-campaign']
    for (const name of names) {
      const result = responsiveImage(`/images/${name}.jpg`)
      assert.match(result.srcSet, /480w.*960w.*1600w/)
      for (const width of [480, 960, 1600]) await access(`public/images/optimized/${name}-${width}.jpg`)
    }
    for (const src of ['/api/uploads/example.jpg', 'https://example.com/photo.jpg', '/images/unknown.jpg']) assert.deepEqual(responsiveImage(src), { src })
  } finally { await server.close() }
})
