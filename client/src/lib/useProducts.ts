import { useQuery } from '@tanstack/react-query'
import { fetchProducts } from './productsApi'

export function useProducts() {
  return useQuery({
    queryKey: ['products'],
    queryFn: ({ signal }) => fetchProducts(signal),
    refetchInterval: 60_000,
  })
}
