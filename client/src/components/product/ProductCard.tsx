import StoreImage from '../ui/StoreImage'
import { Link } from 'react-router-dom'
import type { Product } from '../../types/product'
import { formatCurrency } from '../../lib/formatCurrency'
import WishlistButton from './WishlistButton'
import QuickAdd from './QuickAdd'

type ProductCardProps = {
  product: Product
  badgeLabel?: 'New' | 'Best Seller'
}

export default function ProductCard({
  product,
  badgeLabel = product.isNew ? 'New' : undefined,
}: ProductCardProps) {
  const productUrl = `/products/${product.slug}`

  return (
    <article className="group min-w-0">
      <div
        className="relative aspect-[3/4] overflow-hidden
          rounded-[2px] bg-white"
      >
        <Link
          to={productUrl}
          aria-label={`View ${product.name}`}
          className="block h-full w-full focus-visible:outline-offset-[-4px]"
        >
          <StoreImage
            src={product.image}
            alt={product.imageAlt}
            width={600}
            height={800}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover
              transition-transform duration-700
              group-hover:scale-105
              motion-reduce:transform-none
              motion-reduce:transition-none"
          />
        </Link>

        <div className="absolute right-2 top-2">
          <WishlistButton
            productId={product.id}
            productName={product.name}
          />
        </div>

        {badgeLabel && (
          <span
            className="pointer-events-none absolute left-3 top-3
              bg-ivory px-2.5 py-1 text-[9px] font-medium
              uppercase tracking-[0.12em]"
          >
            {badgeLabel}
          </span>
        )}

        <QuickAdd product={product} />
      </div>

      <div className="pt-4">
        <p className="text-[10px] uppercase tracking-[0.1em] text-muted">
          {product.category}
        </p>

        <h3 className="mt-1.5 text-sm font-medium leading-snug md:text-base">
          <Link
            to={productUrl}
            className="underline-offset-4 hover:underline"
          >
            {product.name}
          </Link>
        </h3>

        <p className="mt-2 text-sm">
          {formatCurrency(product.priceInCentavos)}
        </p>

        <ul
          aria-label="Available demo colors"
          className="mt-3 flex flex-wrap gap-2"
        >
          {product.colors.map((color) => (
            <li key={color.name} className="flex">
              <span
                title={color.name}
                className="inline-block h-4 w-4 rounded-full
                  border border-charcoal/20"
                style={{ backgroundColor: color.hex }}
              >
                <span className="sr-only">{color.name}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  )
}
