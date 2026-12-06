import StoreImage from '../components/ui/StoreImage'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import Container from '../components/ui/Container'
import ProductGrid from '../components/product/ProductGrid'
import { useStorefront } from '../lib/useStorefront'
import CatalogResults from '../components/product/CatalogResults'
import { useProducts } from '../lib/useProducts'

export default function CollectionsPage() {
  const storefront = useStorefront()
  const collections = storefront.data?.collections ?? []
  const catalog = useProducts()
  const products = catalog.data ?? []
  const { slug } = useParams()

  if (!storefront.data) {
    return <main className="section-spacing min-h-[60svh]"><Container><h1 className="section-heading">Collections</h1><CatalogResults query={storefront} count={0} emptyMessage="No collections are available right now." /></Container></main>
  }

  if (slug) {
    const collection = collections.find(
      (entry) => entry.slug === slug,
    )

    if (!collection) {
      return (
        <main className="section-spacing min-h-[60svh]">
          <Container>
            <p className="eyebrow mb-4">THE ATELIER. EDITS</p>
            <h1 className="section-heading">Collection not found.</h1>

            <Link
              to="/collections"
              className="mt-6 inline-flex min-h-11 items-center
                text-sm underline underline-offset-4"
            >
              Explore all collections
            </Link>
          </Container>
        </main>
      )
    }

    const collectionProducts = collection.productIds.flatMap((id) => {
      const product = products.find((entry) => entry.id === id)
      return product ? [product] : []
    })

    return (
      <main>
        <section className="bg-sand">
          <Container>
            <div className="grid items-center gap-8 py-12 md:grid-cols-2 md:gap-12 md:py-16">
              <div>
                <Link
                  to="/collections"
                  className="mb-7 inline-flex min-h-11 items-center
                    gap-2 text-xs underline-offset-4 hover:underline"
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  All Collections
                </Link>

                <p className="eyebrow mb-4">
                  {collection.eyebrow}
                </p>

                <h1 className="section-heading">
                  {collection.name}
                </h1>

                <p className="mt-6 max-w-lg text-sm leading-relaxed md:text-base">
                  {collection.description}
                </p>

                <p className="mt-5 text-xs">
                  {catalog.data ? `${collectionProducts.length} ${collectionProducts.length === 1 ? 'considered piece' : 'considered pieces'}` : catalog.isError ? 'Collection products could not be loaded.' : 'Loading collection products...'}
                </p>
              </div>

              <StoreImage
                src={collection.image}
                alt={collection.imageAlt}
                width={800}
                height={600}
                className="aspect-[4/3] w-full bg-ivory object-cover"
              />
            </div>
          </Container>
        </section>

        <section
          aria-label={`${collection.name} products`}
          className="section-spacing"
        >
          <Container>
            <CatalogResults query={storefront} count={1} emptyMessage="">
              <CatalogResults query={catalog} count={collectionProducts.length} emptyMessage="No products are currently available in this collection.">
                <ProductGrid products={collectionProducts} />
              </CatalogResults>
            </CatalogResults>

            <p className="mt-8 text-xs text-muted">
              Curated demo collection. Products and prices are fictional;
              photography is illustrative.
            </p>
          </Container>
        </section>
      </main>
    )
  }

  return (
    <main className="section-spacing">
      <Container>
        <header className="mx-auto max-w-2xl text-center">
          <p className="eyebrow mb-4">THE ATELIER. EDITS</p>

          <h1 className="section-heading">Considered Collections</h1>

          <p className="mt-5 text-sm leading-relaxed text-muted md:text-base">
            Different expressions of the same philosophy.
            Discover pieces brought together by mood, purpose,
            and the way you live.
          </p>
        </header>

        <CatalogResults query={storefront} count={collections.length} emptyMessage="No collections are available right now.">
        <div className="mt-12 grid gap-10 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {collections.map((collection) => (
            <article key={collection.slug}>
              <Link
                to={`/collections/${collection.slug}`}
                className="group block"
              >
                <div className="aspect-[3/4] overflow-hidden bg-sand">
                  <StoreImage
                    src={collection.image}
                    alt={collection.imageAlt}
                    width={600}
                    height={800}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover
                      transition-transform duration-700
                      group-hover:scale-105
                      group-focus-visible:scale-105
                      motion-reduce:transform-none
                      motion-reduce:transition-none"
                  />
                </div>

                <p className="eyebrow mt-6 text-muted">
                  {collection.eyebrow}
                </p>

                <h2 className="mt-3 font-display text-3xl font-medium">
                  {collection.name}
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-muted">
                  {collection.description}
                </p>

                <span
                  className="mt-4 inline-flex min-h-11 items-center
                    gap-3 text-[11px] font-semibold uppercase
                    tracking-[0.1em] underline-offset-8
                    group-hover:underline"
                >
                  Explore the Collection
                  <ArrowUpRight size={17} aria-hidden="true" />
                </span>
              </Link>
            </article>
          ))}
        </div>

        </CatalogResults>
        <p className="mt-10 text-center text-xs text-muted">
          Sample collections for the ATELIER. portfolio.
        </p>
      </Container>
    </main>
  )
}
