import CatalogResults from '../product/CatalogResults'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import Container from '../ui/Container'
import SectionHeading from '../ui/SectionHeading'
import ProductGrid from '../product/ProductGrid'
import { useProducts } from '../../lib/useProducts'

export default function BestSellers() {
  const catalog = useProducts()
  const products = catalog.data ?? []
  const bestSellers = products
    .filter((product) => product.isBestSeller)
    .slice(0, 4)

  return (
    <section
      aria-label="Best sellers"
      className="section-spacing bg-ivory"
    >
      <Container>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            eyebrow="WARDROBE FAVORITES"
            title="The Pieces You Love"
            subtitle="Discover our most-loved wardrobe essentials."
          />

          <Link
            to="/shop?sort=best-selling"
            className="inline-flex min-h-11 w-fit shrink-0
              items-center gap-3 text-[11px] font-semibold
              uppercase tracking-[0.1em]
              underline-offset-8 hover:underline"
          >
            Explore Best Sellers
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 lg:mt-14">
          <CatalogResults query={catalog} count={bestSellers.length} emptyMessage="No best sellers are featured right now.">
          <ProductGrid
            products={bestSellers}
            badgeLabel="Best Seller"
          />
          </CatalogResults>
        </div>

        <p className="mt-6 text-xs text-muted">
          Demo best-seller selection for this portfolio;
          not based on actual sales.
        </p>
      </Container>
    </section>
  )
}