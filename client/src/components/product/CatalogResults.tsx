import type { ReactNode } from 'react'
import Button from '../ui/Button'

type CatalogQuery = {
  data: unknown
  isPending: boolean
  isError: boolean
  isFetching: boolean
  refetch: () => unknown
}

export default function CatalogResults({ query, count, emptyMessage, children }: {
  query: CatalogQuery
  count: number
  emptyMessage: string
  children?: ReactNode
}) {
  if (!query.data && query.isPending) return <p role="status" className="py-6 text-sm text-muted">Loading products...</p>
  const error = query.isError && <div role="alert" className="mb-5 border border-border p-5 text-sm">
    <p>{query.data ? 'Could not refresh products. Showing the last loaded catalog.' : 'Could not load products from the store. Please try again.'}</p>
    <Button className="mt-3" disabled={query.isFetching} onClick={() => void query.refetch()}>{query.isFetching ? 'Retrying...' : 'Try again'}</Button>
  </div>
  if (!query.data) return error
  return <>{error}{count > 0 ? children : <p role="status" className="py-6 text-sm text-muted">{emptyMessage}</p>}</>
}
