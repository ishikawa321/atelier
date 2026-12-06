import { useEffect } from 'react'
import { useAccountStore } from '../../store/accountStore'
import { useProducts } from '../../lib/useProducts'
import CartAnimation from './CartAnimation'
import App from '../../App'

export default function CatalogLoader() {
  const account = useAccountStore()
  useEffect(() => { void useAccountStore.getState().initialize() }, [])
  const catalog = useProducts()

  return (
    <>
      <CartAnimation />

      {(catalog.isPending || catalog.isError) && (
        <div role="status" className="bg-sand px-5 py-3 text-center text-sm">
          {catalog.isPending
            ? 'Loading product availability…'
            : 'Product availability could not be refreshed.'}

          {(catalog.isError) && (
            <button
              type="button"
              disabled={catalog.isFetching}
              onClick={() => void catalog.refetch()}
              className="ml-3 min-h-11 underline"
            >
              {catalog.isFetching ? 'Retrying…' : 'Retry'}
            </button>
          )}
        </div>
      )}

      {account.error && <div role="alert" className="bg-sand p-4 text-center text-sm">{account.error} <button className="underline" onClick={() => void (account.user ? account.retrySync() : account.initialize())}>Retry</button></div>}
      <App />
    </>
  )
}
