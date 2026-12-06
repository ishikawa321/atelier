export type ProductCategory =
  | 'Shirts'
  | 'Trousers'
  | 'T-Shirts'
  | 'Outerwear'
  | 'Accessories'
  | 'Knitwear'
  | 'Denim'

export type ProductDepartment = 'women' | 'men' | 'accessories'

export type ProductColor = {
  name: string
  hex: string
}

export type Product = {
  id: string
  slug: string
  name: string
  category: ProductCategory
  departments: ProductDepartment[]
  priceInCentavos: number
  image: string
  imageAlt: string
  description: string
  colors: ProductColor[]
  sizes: string[]
  images?: { id: string; url: string; alt: string; position: number }[]
  isNew: boolean
  isBestSeller: boolean
}