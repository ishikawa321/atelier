import StoreImage from '../ui/StoreImage'
import { useStorefront } from '../../lib/useStorefront'
import CatalogResults from '../product/CatalogResults'
import { useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import Container from '../ui/Container'
import SectionHeading from '../ui/SectionHeading'
import ProductCard from '../product/ProductCard'
import { useProducts } from '../../lib/useProducts'
import { formatCurrency } from '../../lib/formatCurrency'

export default function ShopTheLook() {
  const storefront = useStorefront()
  const catalog = useProducts()
  const products = catalog.data ?? []
  const [selectedId, setSelectedId] = useState('')
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const reduceMotion = useReducedMotion()

  const lookItems = (storefront.data?.lookItems ?? []).filter((item) => products.some((product) => product.id === item.productId))
  const activeId = lookItems.some((item) => item.productId === selectedId) ? selectedId : lookItems[0]?.productId
  const selectedProduct = products.find((product) => product.id === activeId)

  function selectProduct(productId: string) {
    setSelectedId(productId)

    cardRefs.current[productId]?.scrollIntoView({
      behavior: reduceMotion ? 'instant' : 'smooth',
      block: 'nearest',
      inline: 'center',
    })
  }

  return (
    <section
      aria-label="Shop the look"
      className="section-spacing bg-ivory"
    >
      <Container>
        <SectionHeading
          eyebrow="THE EVERYDAY EDIT"
          title="Styled for the Moment"
          subtitle="Discover complete looks, thoughtfully put together."
          align="center"
        />

        <CatalogResults query={storefront} count={storefront.data?.lookItems.length ?? 0} emptyMessage="No styled looks are featured right now.">
        <CatalogResults query={catalog} count={lookItems.length} emptyMessage="The products in this look are currently unavailable.">
        <div className="mt-10 grid items-start gap-8 lg:mt-14 lg:grid-cols-[1.3fr_1fr] lg:gap-12">
          <div>
            <div className="relative overflow-hidden rounded-[2px] bg-sand">
              <StoreImage
                src="/images/product-trousers.jpg"
                alt="Outfit inspiration: a white shirt paired with beige trousers"
                width={6720}
                height={4480}
                loading="lazy"
                decoding="async"
                className="block h-auto w-full"
              />

              {lookItems.map((item, index) => {
                const isSelected = activeId === item.productId

                return (
                  <button
                    key={item.productId}
                    type="button"
                    aria-label={`Show ${item.label.toLowerCase()} product`}
                    aria-pressed={isSelected}
                    aria-controls={`look-product-${item.productId}`}
                    onClick={() => selectProduct(item.productId)}
                    style={{
                      left: `${item.x}%`,
                      top: `${item.y}%`,
                    }}
                    className={`absolute flex h-11 w-11
                      -translate-x-1/2 -translate-y-1/2
                      items-center justify-center rounded-full
                      border text-sm font-medium shadow-sm
                      transition-colors motion-reduce:transition-none
                      ${
                        isSelected
                          ? 'border-white bg-charcoal text-white'
                          : 'border-charcoal/20 bg-ivory text-charcoal hover:bg-sand'
                      }`}
                  >
                    {index + 1}
                  </button>
                )
              })}
            </div>

            <div
              role="status"
              aria-live="polite"
              aria-atomic="true"
              className="mt-5 min-h-12 text-sm"
            >
              {selectedProduct && (
                <>
                  <span className="font-medium">
                    {selectedProduct.name}
                  </span>

                  <span className="ml-3 text-muted">
                    {formatCurrency(selectedProduct.priceInCentavos)}
                  </span>
                </>
              )}
            </div>

            <p className="mt-2 text-xs leading-relaxed text-muted">
              Select a numbered marker to explore a piece.
              Demo products are inspired by this outfit;
              photographed garments may differ.
            </p>
          </div>

          <div className="min-w-0">
            <div
              className="flex snap-x snap-mandatory gap-4
                overflow-x-auto p-1 pb-5
                lg:grid lg:grid-cols-2 lg:overflow-visible"
            >
              {lookItems.map((item) => {
                const product = products.find(
                  (entry) => entry.id === item.productId,
                )

                if (!product) return null

                const isSelected = activeId === product.id

                return (
                  <div
                    key={product.id}
                    id={`look-product-${product.id}`}
                    ref={(element) => {
                      cardRefs.current[product.id] = element
                    }}
                    className={`w-[75%] shrink-0 snap-start
                      scroll-mt-28 rounded-[2px] p-2
                      lg:w-auto ${
                        isSelected
                          ? 'ring-1 ring-charcoal'
                          : 'ring-1 ring-border'
                      }`}
                  >
                    <ProductCard product={product} />
                  </div>
                )
              })}
            </div>

            <p className="mt-4 text-xs leading-relaxed text-muted">
              Use Quick Add to choose each piece’s size and color.
              On smaller screens, swipe to see both products.
            </p>
          </div>
        </div>
        </CatalogResults>
        </CatalogResults>
      </Container>
    </section>
  )
}
