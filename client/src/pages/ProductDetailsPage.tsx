import ProductReviews from '../components/ProductReviews'
import ProductGallery from '../components/product/ProductGallery'
import { useProductAvailability } from '../lib/useProductAvailability'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import Container from '../components/ui/Container'
import Button from '../components/ui/Button'
import ProductGrid from '../components/product/ProductGrid'
import WishlistButton from '../components/product/WishlistButton'
import { useProducts } from '../lib/useProducts'
import { formatCurrency } from '../lib/formatCurrency'
import { MAX_CART_QUANTITY, useCartStore } from '../store/cartStore'
import type { Product } from '../types/product'

const fieldClass =
  'min-h-12 w-full border border-border bg-white px-3 text-sm'

function ProductDetails({
  product,
  catalog,
}: {
  product: Product
  catalog: Product[]
}) {
  const id = useId()
  const [size, setSize] = useState(
    product.sizes.length === 1 ? product.sizes[0] ?? '' : '',
  )
  const [color, setColor] = useState(
    product.colors.length === 1 ? product.colors[0]?.name ?? '' : '',
  )
  const [quantity, setQuantity] = useState(1)
  const [message, setMessage] = useState('')
  const [hasError, setHasError] = useState(false)
  const availability = useProductAvailability(product.id, size, color)
  const addItem = useCartStore((state) => state.addItem)

  const selectedQuantity = size && color
    ? Math.min(quantity, Math.max(1, availability.remaining))
    : quantity

  const related = catalog.filter(
    (item) =>
      item.id !== product.id &&
      item.departments.some((entry) =>
        product.departments.includes(entry),
      ),
  ).slice(0, 4)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!size || !color) {
      setHasError(true)
      setMessage('Please choose a size and color.')
      return
    }

    const addError = useCartStore.getState().getAddError(product.id, size, color, selectedQuantity)
    if (addError) {
      setHasError(true)
      setMessage(addError)
      return
    }

    const added = addItem(product.id, size, color, selectedQuantity)
    setHasError(!added)
    setMessage(
      added
        ? `${selectedQuantity} × ${product.name} — ${color}, ${size} — added to your bag.`
        : useCartStore.getState().getAddError(product.id, size, color, selectedQuantity) ?? 'Stock changed. Please try again.',
    )
  }

  return (
    <main className="py-10 md:py-16">
      <Container>
        <nav aria-label="Breadcrumb" className="mb-8 text-xs text-muted">
          <Link to="/">Home</Link>
          <span aria-hidden="true"> / </span>
          <Link to="/shop">Shop</Link>
          <span aria-hidden="true"> / </span>
          <span aria-current="page">{product.name}</span>
        </nav>

        <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-16">
          <ProductGallery product={product} />

          <div>
            <p className="eyebrow">{product.category}</p>
            <h1 className="mt-4 font-display text-4xl md:text-5xl">
              {product.name}
            </h1>
            <p className="mt-5 text-lg">
              {formatCurrency(product.priceInCentavos)}
            </p>
            <p className="mt-6 text-sm leading-relaxed text-muted">
              {product.description}
            </p>

            <form
              onSubmit={handleSubmit}
              onChange={() => setMessage('')}
              className="mt-8"
            >
              <fieldset>
                <legend className="mb-3 text-xs font-medium">
                  Color{color ? `: ${color}` : ' — choose an option'}
                </legend>
                <div className="flex flex-wrap gap-3">
                  {product.colors.map((option) => (
                    <label key={option.name} className="cursor-pointer">
                      <input
                        type="radio"
                        name={`${id}-color`}
                        value={option.name}
                        disabled={availability.colorStock(option.name) === 0}
                        checked={color === option.name}
                        onChange={() => { setSize(availability.sizeForColor(option.name)); setColor(option.name); setQuantity(1) }}
                        required
                        className="peer sr-only"
                      />
                      <span
                        className="flex min-h-11 items-center gap-2 border
                          border-border px-3 py-2 text-xs
                          peer-disabled:opacity-50
                          peer-checked:border-charcoal peer-checked:bg-sand
                          peer-focus-visible:outline-2
                          peer-focus-visible:outline-offset-2"
                      >
                        <span
                          aria-hidden="true"
                          style={{ backgroundColor: option.hex }}
                          className="h-4 w-4 rounded-full border border-charcoal/20"
                        />
                        {option.name}{availability.colorStock(option.name) === 0 ? ' - Sold out' : ''}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="mt-6 grid grid-cols-[2fr_1fr] gap-4">
                <div>
                  <label htmlFor={`${id}-size`} className="mb-3 block text-xs">
                    Size
                  </label>
                  <select
                    id={`${id}-size`}
                    value={size}
                    onChange={(event) => { setSize(event.target.value); setQuantity(1) }}
                    required
                    className={fieldClass}
                  >
                    <option value="" disabled>Select your size</option>
                    {product.sizes.map((option) => (
                      <option key={option} value={option} disabled={availability.sizeStock(option) === 0}>{option}{availability.sizeStock(option) === 0 ? ' - Sold out' : ''}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor={`${id}-quantity`} className="mb-3 block text-xs">
                    Quantity
                  </label>
                  <select
                    id={`${id}-quantity`}
                    disabled={!size || !color || availability.remaining === 0 || Boolean(availability.message)}
                    value={selectedQuantity}
                    onChange={(event) => setQuantity(Number(event.target.value))}
                    className={fieldClass}
                  >
                    {Array.from({ length: size && color ? Math.max(1, availability.remaining) : 1 }, (_, index) => (
                      <option key={index + 1} value={index + 1}>
                        {index + 1}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <Link
                to="/size-guide"
                className="mt-3 inline-flex min-h-11 items-center text-xs underline"
              >
                Size guide
              </Link>
              <p className="mt-4 text-sm">
                Selection total: {formatCurrency(product.priceInCentavos * selectedQuantity)}
              </p>

              <div className="mt-6 flex items-center gap-3">
                <Button type="submit" disabled={!size || !color || Boolean(availability.message)} className="flex-1">{availability.soldOut ? 'Sold Out' : 'Add to Bag'}</Button>
                <WishlistButton productId={product.id} productName={product.name} />
              </div>

            <p role="status" className="mt-3 text-sm text-muted">{availability.loaded && size && color ? `${availability.stock} in stock; ${availability.inBag} in your bag; ${availability.remaining} more can be added.` : 'Choose a size and color to see stock.'}</p>
            {availability.message && <p role="status" className="mt-3 text-sm text-error">{availability.message}</p>}
              <p
                role="status"
                aria-atomic="true"
                className={`mt-4 text-sm ${hasError ? 'text-error' : 'text-success'}`}
              >
                {message}
              </p>
              {message && (
                <Link
                  to="/cart"
                  className="mt-2 inline-flex min-h-11 items-center text-sm underline"
                >
                  View Shopping Bag
                </Link>
              )}
            </form>

            <div className="mt-8 border-t border-border">
              <details className="border-b border-border">
                <summary className="cursor-pointer py-5 text-sm font-medium">
                  Product details
                </summary>
                <p className="pb-5 text-sm leading-relaxed text-muted">
                  {product.description} Sizes and colors are sample options.
                  Fabric composition and garment measurements are not provided.
                </p>
              </details>
              <details className="border-b border-border">
                <summary className="cursor-pointer py-5 text-sm font-medium">
                  About this demo
                </summary>
                <p className="pb-5 text-sm leading-relaxed text-muted">
                  Fictional product with an illustrative stock photograph.
                  Selecting a color does not change the photo. Adding to your
                  bag does not reserve stock. Checkout reserves inventory while payment is pending. The per-selection limit
                  is {MAX_CART_QUANTITY} units per size and color.
                </p>
              </details>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section aria-labelledby="related-title" className="section-spacing">
            <h2 id="related-title" className="section-heading">
              Complete Your Wardrobe
            </h2>
            <div className="mt-8"><ProductGrid products={related} /></div>
          </section>
        )}
        <ProductReviews productId={product.id} />
      </Container>
    </main>
  )
}

export default function ProductDetailsPage() {
  const { slug } = useParams()
  const catalog = useProducts()

  const product = catalog.data?.find((item) => item.slug === slug)

  if (catalog.isPending || catalog.isError || !product) {
    return (
      <main className="section-spacing min-h-[60svh]">
        <Container>
          <h1 className="section-heading">
            {catalog.isPending
              ? 'Loading product…'
              : catalog.isError
                ? 'Could not load this product.'
                : 'Product not found.'}
          </h1>
          {catalog.isError && (
            <Button
              className="mt-6"
              disabled={catalog.isFetching}
              onClick={() => void catalog.refetch()}
            >
              {catalog.isFetching ? 'Trying again…' : 'Try Again'}
            </Button>
          )}
          <Link to="/shop" className="mt-6 block text-sm underline">
            Return to the shop
          </Link>
        </Container>
      </main>
    )
  }

  return (
    <ProductDetails
      key={product.id}
      product={product}
      catalog={catalog.data}
    />
  )
}
