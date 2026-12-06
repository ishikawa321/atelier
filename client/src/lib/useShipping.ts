import { useQuery } from '@tanstack/react-query'
import { api } from './api'
export type ShippingSettings = { country: string; metro: number; provincial: number; freeThreshold: number; test: boolean; paymentsReady: boolean; walletReady: boolean; codReady: boolean }
export function useShipping() {
  return useQuery({ queryKey: ['shipping'], queryFn: () => api<ShippingSettings>('/shipping'), staleTime: 60000 })
}
