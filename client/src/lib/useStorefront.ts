import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { api } from './api'

const storefrontSchema = z.object({
  collections: z.array(z.object({
    slug: z.string(), name: z.string(), eyebrow: z.string(), description: z.string(),
    image: z.string(), imageAlt: z.string(), productIds: z.array(z.string()),
  })),
  lookItems: z.array(z.object({
    id: z.string(), productId: z.string(), label: z.string(),
    x: z.number().min(0).max(100), y: z.number().min(0).max(100),
  })),
})

export function useStorefront() {
  return useQuery({
    queryKey: ['storefront'],
    queryFn: async () => storefrontSchema.parse(await api<unknown>('/storefront')),
    refetchInterval: 60_000,
  })
}
