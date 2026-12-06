type Collection = {
  slug: string
  name: string
  eyebrow: string
  description: string
  image: string
  imageAlt: string
  productIds: string[]
}

export const collections: Collection[] = [
  {
    slug: 'everyday-essentials',
    name: 'Everyday Essentials',
    eyebrow: 'THE DAILY EDIT',
    description:
      'Relaxed shirts, easy layers, and versatile trousers for the rhythm of everyday life.',
    image: '/images/product-trousers.jpg',
    imageAlt: 'A white shirt styled with beige trousers',
    productIds: [
      'product-001',
      'product-002',
      'product-003',
      'product-006',
    ],
  },
  {
    slug: 'modern-tailoring',
    name: 'Modern Tailoring',
    eyebrow: 'A LITTLE STRUCTURE',
    description:
      'Considered silhouettes and clean lines that bring a polished finish to your wardrobe.',
    image: '/images/category-men.jpg',
    imageAlt: 'Man wearing a beige suit jacket',
    productIds: [
      'product-002',
      'product-004',
      'product-008',
    ],
  },
  {
    slug: 'finishing-touches',
    name: 'Finishing Touches',
    eyebrow: 'THE FINAL DETAIL',
    description:
      'Understated accessories chosen to complement the pieces you already love.',
    image: '/images/category-accessories.jpg',
    imageAlt: 'A brown leather handbag against a neutral background',
    productIds: ['product-005'],
  },
]