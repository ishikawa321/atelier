import StoreImage from '../components/ui/StoreImage'
import { useState } from 'react'
import { selectionStock } from '../lib/stock'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Minus, Plus, ShoppingBag } from 'lucide-react'
import Container from '../components/ui/Container'
import Button from '../components/ui/Button'
import { fetchProducts } from '../lib/productsApi'
import { formatCurrency } from '../lib/formatCurrency'
import { MAX_CART_QUANTITY, useCartStore } from '../store/cartStore'

export default function CartPage() {
  const [quantityMessage, setQuantityMessage] = useState('')
  const items = useCartStore((state) => state.items)
  const setQuantity = useCartStore((state) => state.setQuantity)
  const removeItem = useCartStore((state) => state.removeItem)

  const catalog = useQuery({
    queryKey: ['products'],
    queryFn: ({ signal }) => fetchProducts(signal),
    enabled: items.length > 0,
    refetchOnMount: 'always',
  })

  const lines = items.map((item) => {
    const product = catalog.data?.find(
      (entry) => entry.id === item.productId,
    )
    const availability = selectionStock(product, item.size, item.color, item.quantity)
    const available = availability.stock > 0
    return { item, product, available, ...availability }

  })

  const subtotal = lines.reduce(
    (total, { item, product, available }) =>
      total + (
        available && product
          ? product.priceInCentavos * item.quantity
          : 0
      ),
    0,
  )

  const itemCount = items.reduce(
    (total, item) => total + item.quantity,
    0,
  )

  const hasUnavailable = lines.some((line) => !line.available || line.exceedsLimit)

  return (
    <main className="section-spacing min-h-[70svh]">
      <Container>
        <p className="eyebrow mb-4">YOUR EVERYDAY ESSENTIALS</p>
        <h1 className="section-heading">Shopping Bag</h1>
        <p role="status" className="mt-4 text-sm text-muted">
          {itemCount} {itemCount === 1 ? 'item' : 'items'} in your bag
        </p>

        <p role="status" className="mt-3 text-sm text-error">{quantityMessage}</p>

        {items.length === 0 ? (
          <div className="mt-10 border border-border px-6 py-16 text-center">
            <ShoppingBag
              size={32}
              strokeWidth={1}
              aria-hidden="true"
              className="mx-auto mb-5"
            />
            <h2 className="font-display text-3xl">
              Room for something timeless.
            </h2>
            <p className="mt-4 text-sm text-muted">
              Your shopping bag is currently empty.
            </p>
            <Link
              to="/shop"
              className="mt-8 inline-flex min-h-12 items-center
                bg-charcoal px-7 py-3 text-xs font-semibold
                uppercase tracking-widest text-white"
            >
              Explore the Collection
            </Link>
          </div>
        ) : catalog.isPending ? (
          <p role="status" className="mt-10 text-sm">
            Loading your bag…
          </p>
        ) : catalog.isError ? (
          <div role="alert" className="mt-10 border border-border p-8">
            <p>We couldn’t load current product prices. Your bag is saved.</p>
            <Button
              className="mt-5"
              disabled={catalog.isFetching}
              onClick={() => void catalog.refetch()}
            >
              {catalog.isFetching ? 'Trying again…' : 'Try Again'}
            </Button>
          </div>
        ) : (
          <div className="mt-10 grid gap-12 lg:grid-cols-[2fr_1fr]">
            <ul className="divide-y divide-border border-y border-border">
              {lines.map(({ item, product, available, stock, limit, exceedsStock, exceedsLimit }) => {
                if (!product || !available) {
                  return (
                    <li key={item.id} className="py-6">
                      <p className="text-sm">
                        {product?.name ?? 'This product'} — this selection
                        is no longer available.
                      </p>
                      <p className="mt-2 text-xs text-muted">
                        {item.color} / {item.size} - {item.quantity} in bag - 0 available
                      </p>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="min-h-11 text-sm underline"
                      >
                        Remove unavailable item
                      </button>
                    </li>
                  )
                }

                return (
                  <li key={item.id} className="flex gap-4 py-6 sm:gap-6">
                    <Link to={`/products/${product.slug}`}>
                      <StoreImage
                        src={product.image}
                        alt={product.imageAlt}
                        width={120}
                        height={160}
                        className="h-32 w-24 bg-white object-cover sm:h-40 sm:w-30"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <h2 className="text-sm font-medium sm:text-base">
                        <Link to={`/products/${product.slug}`}>
                          {product.name}
                        </Link>
                      </h2>
                      <p className="mt-2 text-xs text-muted">
                        {item.color} / {item.size}
                      </p>
                      <p className="mt-2 text-sm">
                        {formatCurrency(product.priceInCentavos)} each
                      </p>

                      <p className="mt-2 text-xs text-muted">{stock} in stock{stock > limit ? `; bag limit ${limit}` : ''}</p>
                      {exceedsLimit && <div className="mt-2 text-sm text-error"><p role="alert">{exceedsStock ? `Your bag has ${item.quantity}, but only ${stock} are in stock.` : `Your bag has ${item.quantity}, exceeding the limit of ${limit}.`} Reduce the quantity before checkout.</p><button type="button" className="min-h-11 underline" onClick={() => { setQuantity(item.id, limit); setQuantityMessage('Bag quantity updated.') }}>Reduce to {limit}</button></div>}
                      <div
                        role="group"
                        aria-label={`Quantity for ${product.name}, ${item.color}, ${item.size}`}
                        className="mt-4 inline-flex items-center border border-border"
                      >
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          disabled={item.quantity <= 1}
                          onClick={() => setQuantity(item.id, item.quantity - 1)}
                          className="flex h-11 w-11 items-center justify-center disabled:opacity-30"
                        >
                          <Minus size={15} aria-hidden="true" />
                        </button>
                        <span className="min-w-8 text-center text-sm">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          disabled={item.quantity >= limit}
                          onClick={() => { const updated = setQuantity(item.id, item.quantity + 1); setQuantityMessage(updated ? '' : 'Stock changed. You cannot increase this selection. Please refresh availability.') }}
                          className="flex h-11 w-11 items-center justify-center disabled:opacity-30"
                        >
                          <Plus size={15} aria-hidden="true" />
                        </button>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <button
                          type="button"
                          aria-label={`Remove ${product.name}, ${item.color}, ${item.size}`}
                          onClick={() => removeItem(item.id)}
                          className="min-h-11 text-xs text-muted underline"
                        >
                          Remove
                        </button>
                        <p className="text-sm font-medium">
                          {formatCurrency(product.priceInCentavos * item.quantity)}
                        </p>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>

            <aside className="h-fit bg-sand p-6 sm:p-8">
              <h2 className="font-display text-3xl">Bag Summary</h2>
              <dl className="mt-6">
                <div className="flex justify-between gap-4 text-sm">
                  <dt>Subtotal</dt>
                  <dd>{formatCurrency(subtotal)}</dd>
                </div>
              </dl>

              {hasUnavailable && (
                <p className="mt-4 text-sm text-error">
                  Please remove unavailable selections and reduce quantities that exceed stock before checkout.
                </p>
              )}

              {!hasUnavailable && <Link to="/checkout" className="mt-6 inline-flex min-h-12 items-center bg-charcoal px-6 text-white">Continue to checkout</Link>}
              <p className="mt-5 text-xs leading-relaxed text-muted">
                Shipping and the final total will be calculated when
                you review your delivery details.
              </p>
              <p className="mt-5 border-t border-border pt-5 text-xs">
                Test storefront. Adding items
                does not reserve stock; checkout reserves inventory for payment. Maximum {MAX_CART_QUANTITY}
                {' '}units per size and color.
              </p>
            </aside>
          </div>
        )}
      </Container>
    </main>
  )
}
