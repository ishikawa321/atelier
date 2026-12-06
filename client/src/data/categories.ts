type FeaturedCategory = {
  id: string
  name: string
  image: string
  imageAlt: string
  href: string
}

export const featuredCategories: FeaturedCategory[] = [
  {
    id: 'women',
    name: 'Women',
    image: '/images/category-women.jpg',
    imageAlt: 'Woman wearing a beige trench coat',
    href: '/shop?category=women',
  },
  {
    id: 'men',
    name: 'Men',
    image: '/images/category-men.jpg',
    imageAlt: 'Man wearing a beige suit jacket',
    href: '/shop?category=men',
  },
  {
    id: 'accessories',
    name: 'Accessories',
    image: '/images/category-accessories.jpg',
    imageAlt: 'Brown leather handbag against a neutral background',
    href: '/shop?category=accessories',
  },
]