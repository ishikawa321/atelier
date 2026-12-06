import CatalogResults from '../components/product/CatalogResults'
import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import Container from '../components/ui/Container'
import ProductGrid from '../components/product/ProductGrid'
import { useProducts } from '../lib/useProducts'
import { useWishlistStore } from '../store/wishlistStore'

export default function WishlistPage() {
  const catalog = useProducts()
  const products = catalog.data ?? []
  const productIds = useWishlistStore((state) => state.productIds)

  const savedProducts = products.filter((product) =>
    productIds.includes(product.id),
  )

  const count = savedProducts.length
  const unavailableIds = catalog.data ? productIds.filter((id) => !products.some((product) => product.id === id)) : []
  const toggleProduct = useWishlistStore((state) => state.toggleProduct)

  return (
    <main className="section-spacing min-h-[70svh]">
      <Container>
        <div className="mb-12">
          <p className="eyebrow mb-4">YOUR PERSONAL EDIT</p>

          <h1 className="section-heading">Your Wishlist</h1>

          <p
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="mt-4 text-sm text-muted"
          >
            {!catalog.data ? (catalog.isError ? 'Your saved products could not be loaded.' : 'Loading your saved products...') : count === 0
              ? 'Your next favorite is waiting to be discovered.'
              : `${count} saved ${count === 1 ? 'piece' : 'pieces'}.`}
          </p>
        </div>

        <CatalogResults query={catalog} count={1} emptyMessage="">
        {count > 0 ? (
          <>
            <ProductGrid products={savedProducts} />

            <p className="mt-10 text-xs text-muted">
              Guest selections are saved in this browser; log in to sync with your account. Select a filled heart to remove a piece.
            </p>
          </>
        ) : (
          <div className="border border-border px-6 py-16 text-center">
            <Heart
              size={32}
              strokeWidth={1}
              aria-hidden="true"
              className="mx-auto mb-5"
            />

            <h2 className="font-display text-3xl">
              Keep what catches your eye.
            </h2>

            <p className="mx-auto mt-4 max-w-md text-sm text-muted">
              Select the heart on any product to save it here.
            </p>

            <Link
              to="/"
              className="mt-8 inline-flex min-h-12 items-center
                justify-center bg-charcoal px-7 py-3
                text-xs font-semibold uppercase
                tracking-[0.1em] text-white hover:bg-charcoal/90"
            >
              Discover the Collection
            </Link>
          </div>
        )}
        {unavailableIds.length > 0 && <div className="mt-6 border border-border p-5 text-sm"><p>{unavailableIds.length} saved {unavailableIds.length === 1 ? 'product is' : 'products are'} no longer available.</p><button type="button" className="mt-3 min-h-11 underline" onClick={() => unavailableIds.forEach(toggleProduct)}>Remove unavailable saved products</button></div>}
        </CatalogResults>
      </Container>
    </main>
  )
}
