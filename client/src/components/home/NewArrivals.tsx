import CatalogResults from '../product/CatalogResults'
import { Link } from 'react-router-dom'
import Container from '../ui/Container'
import SectionHeading from '../ui/SectionHeading'
import ProductGrid from '../product/ProductGrid'
import { useProducts } from '../../lib/useProducts'

export default function NewArrivals() {
  const catalog = useProducts()
  const products = catalog.data ?? []
  const newArrivals = products
    .filter((product) => product.isNew)
    .slice(0, 8)

  return (
    <section
      aria-label="New arrivals"
      className="section-spacing border-t border-border bg-ivory"
    >
      <Container>
        <SectionHeading
          eyebrow="NEW TO THE COLLECTION"
          title="Just Arrived"
          subtitle="A fresh perspective on everyday dressing."
          align="center"
        />

        <div className="mt-10 lg:mt-14">
          <CatalogResults query={catalog} count={newArrivals.length} emptyMessage="No new arrivals are available right now."><ProductGrid products={newArrivals} /></CatalogResults>
        </div>

        <div className="mt-12 text-center">
          <Link
            to="/shop"
            className="inline-flex min-h-13 items-center
              justify-center border border-charcoal px-8 py-3
              text-xs font-semibold uppercase tracking-[0.1em]
              transition-colors hover:bg-charcoal hover:text-white
              motion-reduce:transition-none"
          >
            View All Products
          </Link>

          <p className="mt-5 text-xs text-muted">
            Portfolio demo — fictional products and prices.
            Stock photographs are illustrative.
          </p>
        </div>
      </Container>
    </section>
  )
}