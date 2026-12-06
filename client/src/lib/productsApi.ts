import { z } from 'zod'
import { useCartStore } from '../store/cartStore'

const productSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  category: z.enum([
    'Shirts', 'Trousers', 'T-Shirts', 'Outerwear',
    'Accessories', 'Knitwear', 'Denim',
  ]),
  departments: z.array(z.enum(['women', 'men', 'accessories'])),
  priceInCentavos: z.number().int().nonnegative(),
  image: z.string(),
  imageAlt: z.string(),
  colors: z.array(z.object({
    name: z.string(),
    hex: z.string(),
  })),
  sizes: z.array(z.string()),
  isNew: z.boolean(),
  isBestSeller: z.boolean(),
  images: z.array(z.object({ id: z.string(), url: z.string(), alt: z.string(), position: z.number() })),
  variants: z.array(z.object({
    id: z.string(),
    size: z.string(),
    colorName: z.string(),
    colorHex: z.string(),
    stock: z.number().int().nonnegative(),
  })),
})

const catalogSchema = z.object({
  products: z.array(productSchema),
  total: z.number().int().nonnegative(),
})

const apiUrl = (
  import.meta.env.VITE_API_URL ?? '/api'
).replace(/\/$/, '')

export async function fetchProducts(signal?: AbortSignal) {
  const timeout = AbortSignal.timeout(5000)
  const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout

  try {
    const response = await fetch(`${apiUrl}/products`, { signal: requestSignal })

    if (!response.ok) {
      throw new Error('Could not load products. Please try again.')
    }

    const result = catalogSchema.safeParse(await response.json())

    if (!result.success) {
      throw new Error('The server returned unexpected product data.')
    }

    useCartStore.getState().setCatalog(result.data.products, 'api')
    return result.data.products
  } catch (error) {
    if (signal?.aborted) throw error
    useCartStore.setState({ catalogError: 'Could not refresh stock.' })
    throw new Error(error instanceof Error && error.name === 'TimeoutError'
      ? 'The product server took too long to respond. Please try again.'
      : 'Could not load products from the server. Please try again.', { cause: error })
  }
}
