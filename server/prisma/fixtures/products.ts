import type { Product } from '../../../client/src/types/product.ts'

// Database seed fixtures only. The storefront reads PostgreSQL through the API.
// Product descriptions, sizes, colors, and prices are fictional.
// Stock photographs are representative demo images.

export const demoProducts: Product[] = [
  {
    id: 'product-001',
    slug: 'relaxed-linen-shirt',
    name: 'Relaxed Linen Shirt',
    category: 'Shirts',
    departments: ['women', 'men'],
    priceInCentavos: 189000,
    image: '/images/product-linen-shirt.jpg',
    imageAlt: 'Light-colored linen shirt hanging on a clothing rack',
    description:
      'An easy silhouette with a relaxed collar and a light, airy feel.',
    colors: [
      { name: 'Ivory', hex: '#F8F6F2' },
      { name: 'Sand', hex: '#E9E1D8' },
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    isNew: true,
    isBestSeller: true,
  },
  {
    id: 'product-002',
    slug: 'tailored-wide-leg-trousers',
    name: 'Tailored Wide-Leg Trousers',
    category: 'Trousers',
    departments: ['women'],
    priceInCentavos: 249000,
    image: '/images/product-trousers.jpg',
    imageAlt: 'Woman wearing beige trousers beside a potted plant',
    description:
      'A high-rise waist and flowing wide leg for effortless everyday tailoring.',
    colors: [
      { name: 'Sand', hex: '#E9E1D8' },
      { name: 'Charcoal', hex: '#242321' },
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    isNew: true,
    isBestSeller: true,
  },
  {
    id: 'product-003',
    slug: 'everyday-cotton-tee',
    name: 'Everyday Cotton Tee',
    category: 'T-Shirts',
    departments: ['women', 'men'],
    priceInCentavos: 89000,
    image: '/images/product-cotton-tee.jpg',
    imageAlt: 'White T-shirt laid flat on a wooden surface',
    description:
      'A simple crew neck and comfortable fit for your everyday rotation.',
    colors: [
      { name: 'White', hex: '#FFFFFF' },
      { name: 'Charcoal', hex: '#242321' },
      { name: 'Taupe', hex: '#A79686' },
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    isNew: true,
    isBestSeller: true,
  },
  {
    id: 'product-004',
    slug: 'structured-blazer',
    name: 'Structured Blazer',
    category: 'Outerwear',
    departments: ['women', 'men'],
    priceInCentavos: 429000,
    image: '/images/product-blazer.jpg',
    imageAlt: 'Beige blazer displayed on a hanger',
    description:
      'Clean lines and considered proportions bring polish to relaxed dressing.',
    colors: [
      { name: 'Taupe', hex: '#A79686' },
      { name: 'Charcoal', hex: '#242321' },
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    isNew: true,
    isBestSeller: false,
  },
  {
    id: 'product-005',
    slug: 'minimal-leather-tote',
    name: 'Minimal Leather Tote',
    category: 'Accessories',
    departments: ['accessories'],
    priceInCentavos: 349000,
    image: '/images/product-leather-tote.jpg',
    imageAlt: 'Tan and white leather tote bags on a white background',
    description:
      'A spacious everyday carryall with a pared-back shape and simple handles.',
    colors: [
      { name: 'Taupe', hex: '#A79686' },
      { name: 'Ivory', hex: '#F8F6F2' },
    ],
    sizes: ['One Size'],
    isNew: true,
    isBestSeller: true,
  },
  {
    id: 'product-006',
    slug: 'essential-knit-cardigan',
    name: 'Essential Knit Cardigan',
    category: 'Knitwear',
    departments: ['women'],
    priceInCentavos: 219000,
    image: '/images/product-cardigan.jpg',
    imageAlt: 'Woman wearing a cardigan over a tank top',
    description:
      'An easy layering piece for slow mornings and cooler evenings.',
    colors: [
      { name: 'Sand', hex: '#E9E1D8' },
      { name: 'Charcoal', hex: '#242321' },
    ],
    sizes: ['XS', 'S', 'M', 'L'],
    isNew: true,
    isBestSeller: false,
  },
  {
    id: 'product-007',
    slug: 'classic-straight-denim',
    name: 'Classic Straight Denim',
    category: 'Denim',
    departments: ['women', 'men'],
    priceInCentavos: 259000,
    image: '/images/product-denim.jpg',
    imageAlt: 'Two pairs of blue denim jeans on wooden hangers',
    description:
      'A timeless straight leg with a comfortable fit and an everyday wash.',
    colors: [
      { name: 'Washed Blue', hex: '#64798A' },
    ],
    sizes: ['26', '28', '30', '32', '34', '36'],
    isNew: true,
    isBestSeller: false,
  },
  {
    id: 'product-008',
    slug: 'lightweight-trench-coat',
    name: 'Lightweight Trench Coat',
    category: 'Outerwear',
    departments: ['women'],
    priceInCentavos: 599000,
    image: '/images/product-trench.jpg',
    imageAlt: 'Woman wearing a beige coat on a Paris street',
    description:
      'A versatile outer layer with a relaxed shape for transitional days.',
    colors: [
      { name: 'Sand', hex: '#E9E1D8' },
      { name: 'Taupe', hex: '#A79686' },
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    isNew: true,
    isBestSeller: false,
  },
]