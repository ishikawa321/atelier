const optimizedNames = new Set([
  'brand-story', 'category-accessories', 'category-men', 'category-women',
  'hero-model', 'product-blazer', 'product-cardigan', 'product-cotton-tee',
  'product-denim', 'product-leather-tote', 'product-linen-shirt',
  'product-trench', 'product-trousers', 'seasonal-campaign',
])

export function responsiveImage(src?: string) {
  const name = src?.match(/^\/images\/([^/]+)\.jpg$/)?.[1]
  if (!name || !optimizedNames.has(name)) return { src }
  return {
    src: `/images/optimized/${name}-960.jpg`,
    srcSet: [480, 960, 1600].map((width) => `/images/optimized/${name}-${width}.jpg ${width}w`).join(', '),
  }
}
