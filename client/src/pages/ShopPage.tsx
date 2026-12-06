import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import Container from '../components/ui/Container'
import ProductGrid from '../components/product/ProductGrid'
import Button from '../components/ui/Button'
import { fetchProducts } from '../lib/productsApi'
import { getShopFilterGroups } from '../data/shopFilters'
import type { ShopFilterKey } from '../data/shopFilters'

type ShopPageProps = {
  title?: string
  newArrivalsOnly?: boolean
}

const fieldClassName =
  'min-h-12 w-full border border-border bg-white px-3 py-3 text-sm'

export default function ShopPage({
  title = 'The Collection',
  newArrivalsOnly = false,
}: ShopPageProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''

  const catalog = useQuery({
    queryKey: ['products'],
    queryFn: ({ signal }) => fetchProducts(signal),
  })

  const shopFilterGroups = getShopFilterGroups(catalog.data ?? [])

  function getFilterValue(key: ShopFilterKey): string {
    const value = searchParams.get(key) ?? ''
    const group = shopFilterGroups.find((entry) => entry.key === key)

    return group?.options.some((option) => option.value === value)
      ? value
      : ''
  }

  const filters = {
    category: getFilterValue('category'),
    type: getFilterValue('type'),
    size: getFilterValue('size'),
    color: getFilterValue('color'),
    price: getFilterValue('price'),
    sort: getFilterValue('sort'),
  }

  function updateFilter(key: ShopFilterKey | 'q', value: string) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)

        if (value) {
          next.set(key, value)
        } else {
          next.delete(key)
        }

        return next
      },
      { replace: true },
    )
  }

  function resetFilters() {
    setSearchParams({}, { replace: true })
  }

  const normalizedQuery = query.trim().toLowerCase()

  const products = (catalog.data ?? []).filter((product) => {
    if (newArrivalsOnly && !product.isNew) return false

    if (
      filters.category &&
      !product.departments.some(
        (department) => department === filters.category,
      )
    ) {
      return false
    }

    if (filters.type && product.category !== filters.type) return false

    if (filters.size && !product.sizes.includes(filters.size)) {
      return false
    }

    if (
      filters.color &&
      !product.colors.some((color) => color.name === filters.color)
    ) {
      return false
    }

    if (
      filters.price === 'under-1000' &&
      product.priceInCentavos >= 100000
    ) {
      return false
    }

    if (
      filters.price === '1000-3000' &&
      (product.priceInCentavos < 100000 ||
        product.priceInCentavos > 300000)
    ) {
      return false
    }

    if (
      filters.price === 'over-3000' &&
      product.priceInCentavos <= 300000
    ) {
      return false
    }

    const searchableText = [
      product.name,
      product.category,
      product.description,
      ...product.colors.map((color) => color.name),
    ]
      .join(' ')
      .toLowerCase()

    return !normalizedQuery || searchableText.includes(normalizedQuery)
  })

  switch (filters.sort) {
    case 'price-asc':
      products.sort((a, b) => a.priceInCentavos - b.priceInCentavos)
      break
    case 'price-desc':
      products.sort((a, b) => b.priceInCentavos - a.priceInCentavos)
      break
    case 'name':
      products.sort((a, b) => a.name.localeCompare(b.name))
      break
    case 'best-selling':
      products.sort(
        (a, b) => Number(b.isBestSeller) - Number(a.isBestSeller),
      )
      break
  }

  const activeFilters = shopFilterGroups.flatMap((group) => {
    const option = group.options.find(
      (entry) => entry.value === filters[group.key],
    )

    return option
      ? [{
          key: group.key,
          label: `${group.label}: ${option.label}`,
        }]
      : []
  })

  const hasFilters = Boolean(query) || activeFilters.length > 0

  return (
    <main className="section-spacing">
      <Container>
        <header className="mb-10">
          <p className="eyebrow mb-4">THE ATELIER. WARDROBE</p>
          <h1 className="section-heading">{title}</h1>
          <p className="mt-5 max-w-xl text-sm text-muted md:text-base">
            Considered pieces for everyday dressing. Explore relaxed
            silhouettes, quiet colors, and timeless layers.
          </p>
        </header>

        <section
          aria-label="Filter and sort products"
          className="border-y border-border py-6"
        >
          <div className="mb-5">
            <label
              htmlFor="shop-search"
              className="mb-2 block text-xs font-medium"
            >
              Search products
            </label>
            <input
              id="shop-search"
              type="search"
              value={query}
              onChange={(event) => updateFilter('q', event.target.value)}
              placeholder="Try linen, blazer, or tote"
              className={fieldClassName}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shopFilterGroups.map((group) => (
              <div key={group.key}>
                <label
                  htmlFor={`shop-${group.key}`}
                  className="mb-2 block text-xs font-medium"
                >
                  {group.label}
                </label>
                <select
                  id={`shop-${group.key}`}
                  value={filters[group.key]}
                  onChange={(event) =>
                    updateFilter(group.key, event.target.value)
                  }
                  className={fieldClassName}
                >
                  <option value="">{group.defaultLabel}</option>
                  {group.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          {hasFilters && (
            <div className="mt-5 flex flex-wrap gap-2">
              {query && (
                <button
                  type="button"
                  onClick={() => updateFilter('q', '')}
                  aria-label={`Remove search: ${query}`}
                  className="inline-flex min-h-11 max-w-full items-center
                    gap-2 border border-border bg-sand px-3 py-2 text-xs"
                >
                  <span className="break-all">Search: {query}</span>
                  <X size={14} className="shrink-0" aria-hidden="true" />
                </button>
              )}

              {activeFilters.map((filter) => (
                <button
                  key={filter.key}
                  type="button"
                  onClick={() => updateFilter(filter.key, '')}
                  aria-label={`Remove ${filter.label}`}
                  className="inline-flex min-h-11 items-center gap-2
                    border border-border bg-sand px-3 py-2 text-xs"
                >
                  {filter.label}
                  <X size={14} aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="flex min-h-20 items-center justify-between gap-4">
          <p role="status" className="text-sm text-muted">
            {catalog.isPending
              ? 'Loading products…'
              : catalog.isError && !catalog.data
                ? 'Products unavailable'
                : `${products.length} ${
                    products.length === 1 ? 'piece' : 'pieces'
                  } found`}
          </p>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-11 text-xs underline underline-offset-4"
            >
              Reset filters
            </button>
          )}
        </div>

        {catalog.isError && (
          <div
            role="alert"
            className="mb-8 border border-border px-6 py-8 text-center"
          >
            <p className="text-sm">
              {catalog.data
                ? 'Could not refresh products. Showing previously loaded items.'
                : 'We couldn’t load the collection. Please try again.'}
            </p>
            <Button
              variant="secondary"
              className="mt-5"
              disabled={catalog.isFetching}
              onClick={() => void catalog.refetch()}
            >
              {catalog.isFetching ? 'Trying again…' : 'Try Again'}
            </Button>
          </div>
        )}

        {catalog.isPending ? (
          <div
            aria-hidden="true"
            className="grid grid-cols-2 gap-6 lg:grid-cols-4"
          >
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index}>
                <div
                  className="aspect-[3/4] bg-sand
                    motion-safe:animate-pulse"
                />
                <div className="mt-4 h-4 w-3/4 bg-sand" />
                <div className="mt-3 h-4 w-1/3 bg-sand" />
              </div>
            ))}
          </div>
        ) : catalog.data ? (
          products.length > 0 ? (
            <ProductGrid products={products} />
          ) : (
            <div className="border border-border px-6 py-16 text-center">
              <h2 className="font-display text-3xl">
                Nothing here just yet.
              </h2>
              <p className="mt-4 text-sm text-muted">
                {hasFilters
                  ? 'Try another search or clear your filters.'
                  : 'Our collection will appear here when products are available.'}
              </p>
              {hasFilters && (
                <Button
                  variant="secondary"
                  onClick={resetFilters}
                  className="mt-7"
                >
                  Reset Filters
                </Button>
              )}
            </div>
          )
        ) : null}

        <p className="mt-10 text-xs text-muted">
          Portfolio demo — fictional products, prices, sizes, colors,
          and best-seller selections. Stock photographs are illustrative.
        </p>
      </Container>
    </main>
  )
}