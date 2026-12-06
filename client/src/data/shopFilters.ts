import type { Product } from '../types/product'

export type ShopFilterKey =
  | 'category'
  | 'type'
  | 'size'
  | 'color'
  | 'price'
  | 'sort'

type FilterOption = {
  value: string
  label: string
}

type FilterGroup = {
  key: ShopFilterKey
  label: string
  defaultLabel: string
  options: FilterOption[]
}

function makeOptions(values: string[]): FilterOption[] {
  return [...new Set(values)].map((value) => ({
    value,
    label: value,
  }))
}

export const getShopFilterGroups = (products: Product[]): FilterGroup[] => [
  {
    key: 'category',
    label: 'Department',
    defaultLabel: 'All departments',
    options: [
      { value: 'women', label: 'Women' },
      { value: 'men', label: 'Men' },
      { value: 'accessories', label: 'Accessories' },
    ],
  },
  {
    key: 'type',
    label: 'Product category',
    defaultLabel: 'All categories',
    options: makeOptions(
      products.map((product) => product.category),
    ),
  },
  {
    key: 'size',
    label: 'Size',
    defaultLabel: 'All sizes',
    options: makeOptions(
      products.flatMap((product) => product.sizes),
    ),
  },
  {
    key: 'color',
    label: 'Color',
    defaultLabel: 'All colors',
    options: makeOptions(
      products.flatMap((product) =>
        product.colors.map((color) => color.name),
      ),
    ),
  },
  {
    key: 'price',
    label: 'Price',
    defaultLabel: 'All prices',
    options: [
      { value: 'under-1000', label: 'Under ₱1,000' },
      { value: '1000-3000', label: '₱1,000–₱3,000' },
      { value: 'over-3000', label: 'Over ₱3,000' },
    ],
  },
  {
    key: 'sort',
    label: 'Sort by',
    defaultLabel: 'Featured',
    options: [
      { value: 'price-asc', label: 'Price: Low to High' },
      { value: 'price-desc', label: 'Price: High to Low' },
      { value: 'name', label: 'Name: A–Z' },
      { value: 'best-selling', label: 'Best Sellers First' },
    ],
  },
]