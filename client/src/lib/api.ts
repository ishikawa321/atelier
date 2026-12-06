export const apiBase = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/$/, '')
export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}
export async function api<T = { message: string }>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`${apiBase}${path}`, { method, credentials: 'include', headers: { 'X-Atelier-Request': '1', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(20000) })
  const result = await response.json()
  if (!response.ok) throw new ApiError(result.message ?? 'The request failed. Please try again.', response.status)
  return result as T
}
export type Address = { id?: string; name: string; phone: string; line1: string; line2: string; city: string; province: string; postalCode: string; country: string }
export const emptyAddress: Address = { name: '', phone: '', line1: '', line2: '', city: '', province: '', postalCode: '', country: 'PH' }
export type OrderItem = { id: string; productId: string; name: string; size: string; color: string; image: string; unitPrice: number; quantity: number }
export type Order = { id: string; status: string; paymentStatus: string; paymentMethod?: string; discount?: number; couponCode?: string; carrier?: string; trackingNumber?: string; trackingUrl?: string; returnRequest?: { status: string; note: string } | null; subtotal: number; shipping: number; total: number; delivery: Address; items: OrderItem[]; createdAt: string; customer?: { name: string; email: string } }
