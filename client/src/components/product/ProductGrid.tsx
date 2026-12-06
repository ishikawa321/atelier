import type { Product } from '../../types/product'
import ProductCard from './ProductCard'

type ProductGridProps = {
  products: Product[]
  badgeLabel?: 'New' | 'Best Seller'
}

export default function ProductGrid({
  products,
  badgeLabel,
}: ProductGridProps) {
  if (products.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-muted">
        No products to show yet.
      </p>
    )
  }

  return (
    <div
      className="grid grid-cols-2 gap-x-3 gap-y-9
        md:grid-cols-3 md:gap-x-6 lg:grid-cols-4"
    >
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          badgeLabel={badgeLabel}
        />
      ))}
    </div>
  )
}