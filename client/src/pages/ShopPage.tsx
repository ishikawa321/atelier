import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react'
import Container from '../components/ui/Container'
import ProductGrid from '../components/product/ProductGrid'
import Button from '../components/ui/Button'
import { fetchProducts } from '../lib/productsApi'
import { getShopFilterGroups } from '../data/shopFilters'
import type { ShopFilterKey } from '../data/shopFilters'

type ShopPageProps = { title?: string; newArrivalsOnly?: boolean }
export default function ShopPage({ title = 'The Collection', newArrivalsOnly = false }: ShopPageProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const query = searchParams.get('q') ?? ''
  const catalog = useQuery({ queryKey: ['products'], queryFn: ({ signal }) => fetchProducts(signal) })
  const shopFilterGroups = getShopFilterGroups(catalog.data ?? [])
  function getFilterValue(key: ShopFilterKey): string {
    const value = searchParams.get(key) ?? ''
    return shopFilterGroups.find((group) => group.key === key)?.options.some((option) => option.value === value) ? value : ''
  }
  const filters = { category: getFilterValue('category'), type: getFilterValue('type'), size: getFilterValue('size'), color: getFilterValue('color'), price: getFilterValue('price'), sort: getFilterValue('sort') }
  function updateFilter(key: ShopFilterKey | 'q', value: string) {
    setSearchParams((current) => { const next = new URLSearchParams(current); if (value) next.set(key, value); else next.delete(key); return next }, { replace: true })
  }
  function resetFilters() { setSearchParams({}, { replace: true }) }
  const normalizedQuery = query.trim().toLowerCase()
  const products = (catalog.data ?? []).filter((product) => {
    if (newArrivalsOnly && !product.isNew) return false
    if (filters.category && !product.departments.some((department) => department === filters.category)) return false
    if (filters.type && product.category !== filters.type) return false
    if (filters.size && !product.sizes.includes(filters.size)) return false
    if (filters.color && !product.colors.some((color) => color.name === filters.color)) return false
    if (filters.price === 'under-1000' && product.priceInCentavos >= 100000) return false
    if (filters.price === '1000-3000' && (product.priceInCentavos < 100000 || product.priceInCentavos > 300000)) return false
    if (filters.price === 'over-3000' && product.priceInCentavos <= 300000) return false
    const searchable = [product.name, product.category, product.description, ...product.colors.map((color) => color.name)].join(' ').toLowerCase()
    return !normalizedQuery || searchable.includes(normalizedQuery)
  })
  switch (filters.sort) {
    case 'price-asc': products.sort((a, b) => a.priceInCentavos - b.priceInCentavos); break
    case 'price-desc': products.sort((a, b) => b.priceInCentavos - a.priceInCentavos); break
    case 'name': products.sort((a, b) => a.name.localeCompare(b.name)); break
    case 'best-selling': products.sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller)); break
  }
  const activeFilters = shopFilterGroups.filter((group) => group.key !== 'sort').flatMap((group) => {
    const option = group.options.find((entry) => entry.value === filters[group.key])
    return option ? [{ key: group.key, label: `${group.label}: ${option.label}` }] : []
  })
  const hasFilters = Boolean(query) || activeFilters.length > 0 || Boolean(filters.sort)
  const department = shopFilterGroups.find((group) => group.key === 'category')!
  const sort = shopFilterGroups.find((group) => group.key === 'sort')!
  return <main className="pb-16 pt-10 sm:pt-12 lg:pb-24 lg:pt-14">
    <Container>
      <header className="mb-7 grid items-end gap-5 sm:mb-9 md:grid-cols-[1fr_320px] md:gap-12">
        <div><p className="eyebrow mb-3 text-taupe">{newArrivalsOnly ? 'THE LATEST CHAPTER' : 'THE ATELIER. WARDROBE'}</p><h1 className="font-display text-[46px] leading-[1.04] tracking-[-0.025em] sm:text-[60px]">{title}</h1></div>
        <p className="max-w-sm text-sm leading-7 text-muted md:pb-1">{newArrivalsOnly ? 'Fresh additions, familiar ease. Meet the newest pieces in your everyday rotation.' : 'Everyday pieces. Endless possibilities. Find the essentials you’ll reach for, again and again.'}</p>
      </header>
      <nav aria-label="Shop departments" className="flex gap-6 overflow-x-auto border-b border-border sm:gap-9">
        {[{ value: '', label: 'All pieces' }, ...department.options].map((option) => <button key={option.value} type="button" aria-pressed={filters.category === option.value} onClick={() => updateFilter('category', option.value)} className={`min-h-12 shrink-0 whitespace-nowrap border-b-2 pb-3 pt-2 text-[11px] font-medium uppercase tracking-[0.1em] transition-colors sm:text-xs ${filters.category === option.value ? 'border-charcoal text-charcoal' : 'border-transparent text-muted hover:text-charcoal'}`}>{option.label}</button>)}
      </nav>
      <section aria-label="Filter and sort products" className="border-b border-border py-4">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="relative min-w-0 sm:max-w-[330px]"><label htmlFor="shop-search" className="sr-only">Search products</label><Search size={16} strokeWidth={1.5} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-3.5 text-muted" /><input id="shop-search" type="search" value={query} onChange={(event) => updateFilter('q', event.target.value)} placeholder="Search the collection" className="h-11 w-full rounded-sm border border-border bg-white pl-10 pr-3 text-xs placeholder:text-muted/70 focus:border-charcoal focus:outline-none focus:ring-1 focus:ring-charcoal" /></div>
          <div className="flex items-center justify-between gap-3 sm:justify-end sm:gap-6">
            <button type="button" aria-expanded={filtersOpen} aria-controls="shop-filter-panel" onClick={() => setFiltersOpen((open) => !open)} className={`flex min-h-11 items-center gap-2.5 rounded-sm border px-4 text-xs font-medium transition-colors ${filtersOpen ? 'border-charcoal bg-charcoal text-white' : 'border-border bg-white text-charcoal hover:border-charcoal'}`}><SlidersHorizontal size={15} strokeWidth={1.5} aria-hidden="true" />Filters{activeFilters.length > 0 && <span className={`flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] ${filtersOpen ? 'bg-white/20' : 'bg-sand'}`}>{activeFilters.length}</span>}<ChevronDown size={13} className={`transition-transform ${filtersOpen ? 'rotate-180' : ''}`} aria-hidden="true" /></button>
            <div className="flex min-w-0 items-center gap-2"><label htmlFor="shop-sort" className="shrink-0 text-xs text-muted">Sort by</label><div className="relative"><select id="shop-sort" value={filters.sort} onChange={(event) => updateFilter('sort', event.target.value)} className="h-11 w-[145px] appearance-none border-0 bg-transparent pl-1 pr-6 text-xs font-medium focus-visible:rounded-sm sm:w-[155px]"><option value="">{sort.defaultLabel}</option>{sort.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select><ChevronDown size={13} className="pointer-events-none absolute right-1 top-4" aria-hidden="true" /></div></div>
          </div>
        </div>
        <div id="shop-filter-panel" hidden={!filtersOpen} className="mt-4 rounded-sm border border-border bg-[#f0ece6] p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between"><p className="text-[10px] font-medium uppercase tracking-[0.13em] text-muted">A little more specific</p><button type="button" aria-label="Close filters" className="flex h-8 w-8 items-center justify-center text-muted hover:text-charcoal" onClick={() => setFiltersOpen(false)}><X size={15} /></button></div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{shopFilterGroups.filter((group) => !['category','sort'].includes(group.key)).map((group) => <label key={group.key} htmlFor={`shop-${group.key}`} className="block text-[11px] font-medium">{group.label}<div className="relative mt-2"><select id={`shop-${group.key}`} aria-label={group.label} value={filters[group.key]} onChange={(event) => updateFilter(group.key, event.target.value)} className="min-h-11 w-full appearance-none rounded-sm border border-border bg-white pl-3 pr-8 text-xs font-normal focus:border-charcoal focus:outline-none focus:ring-1 focus:ring-charcoal"><option value="">{group.defaultLabel}</option>{group.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select><ChevronDown size={13} className="pointer-events-none absolute right-3 top-4 text-muted" aria-hidden="true" /></div></label>)}</div>
        </div>
        {(query || activeFilters.length > 0) && <div className="mt-4 flex flex-wrap items-center gap-2">{query && <button type="button" onClick={() => updateFilter('q', '')} aria-label={`Remove search: ${query}`} className="inline-flex min-h-9 max-w-full items-center gap-2 rounded-sm border border-border bg-[#efebe5] px-3 py-1.5 text-[11px]"><span className="break-all">Search: {query}</span><X size={12} className="shrink-0" aria-hidden="true" /></button>}{activeFilters.map((filter) => <button key={filter.key} type="button" onClick={() => updateFilter(filter.key, '')} aria-label={`Remove ${filter.label}`} className="inline-flex min-h-9 max-w-full items-center gap-2 rounded-sm border border-border bg-[#efebe5] px-3 py-1.5 text-[11px]"><span className="break-all">{filter.label}</span><X size={12} className="shrink-0" aria-hidden="true" /></button>)}</div>}
      </section>
      <div className="flex min-h-14 items-center justify-between gap-4"><p role="status" className="text-[11px] text-muted">{catalog.isPending ? 'Loading products…' : catalog.isError && !catalog.data ? 'Products unavailable' : `${products.length} ${products.length === 1 ? 'piece' : 'pieces'} found`}</p>{hasFilters ? <button type="button" onClick={resetFilters} className="min-h-11 text-[11px] text-muted underline underline-offset-4">Reset filters</button> : <p className="hidden text-[10px] uppercase tracking-[0.12em] text-taupe sm:block">Made for your everyday</p>}</div>
      {catalog.isError && <div role="alert" className="mb-8 rounded-sm border border-border px-6 py-8 text-center"><p className="text-sm">{catalog.data ? 'Could not refresh products. Showing previously loaded items.' : 'We couldn’t load the collection. Please try again.'}</p><Button variant="secondary" className="mt-5 rounded-sm" disabled={catalog.isFetching} onClick={() => void catalog.refetch()}>{catalog.isFetching ? 'Trying again…' : 'Try Again'}</Button></div>}
      {catalog.isPending ? <div aria-hidden="true" className="grid grid-cols-2 gap-6 lg:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <div key={index}><div className="aspect-[3/4] bg-sand motion-safe:animate-pulse" /><div className="mt-4 h-4 w-3/4 bg-sand" /><div className="mt-3 h-4 w-1/3 bg-sand" /></div>)}</div> : catalog.data ? products.length > 0 ? <ProductGrid products={products} /> : <div className="rounded-sm border border-border bg-white px-6 py-16 text-center"><Search size={24} strokeWidth={1} className="mx-auto mb-5 text-taupe" aria-hidden="true" /><h2 className="font-display text-3xl">Nothing here just yet.</h2><p className="mt-3 text-sm text-muted">{hasFilters ? 'Try another search or clear your filters.' : 'Our collection will appear here when products are available.'}</p>{hasFilters && <Button variant="secondary" onClick={resetFilters} className="mt-6 rounded-sm">Reset Filters</Button>}</div> : null}
      <p className="mt-10 border-t border-border pt-5 text-[10px] leading-5 text-muted">ATELIER. portfolio collection. Products, prices, and stock photography are illustrative.</p>
    </Container>
  </main>
}
