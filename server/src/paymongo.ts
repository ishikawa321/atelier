import type { Order, OrderItem } from './generated/prisma/client.js'
import type { PaymentSession } from './payments.js'
import { HttpError } from './security.js'
import { prisma } from './lib/prisma.js'
import { storefrontUrl } from './notifications.js'

type Resource = { id: string; attributes: { checkout_url?: string; status?: string; livemode: boolean; reference_number?: string; metadata?: { orderId?: string }; line_items?: { amount: number; quantity: number; currency: string }[]; payments?: { id: string; attributes: { status: string; amount: number; currency: string } }[] } }
export const liveMode = () => process.env.PAYMENT_MODE === 'live'
export const paymongoReady = () => Boolean(process.env.PAYMONGO_SECRET_KEY?.startsWith(liveMode() ? 'sk_live_' : 'sk_test_') && process.env.PAYMONGO_WEBHOOK_SECRET)
export async function paymongo(path: string, body?: unknown, key?: string): Promise<Resource> {
  if (!paymongoReady()) throw new HttpError(503, 'Wallet payments are not configured.')
  const response = await fetch(`https://api.paymongo.com/${path}`, { method: body ? 'POST' : 'GET', headers: { Authorization: `Basic ${Buffer.from(`${process.env.PAYMONGO_SECRET_KEY}:`).toString('base64')}`, 'Content-Type': 'application/json', ...(key ? { 'Idempotency-Key': key } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(15000) }).catch(() => { throw new HttpError(502, 'Wallet provider unavailable. Retry from order history.') })
  if (!response.ok) throw new HttpError(502, 'Wallet provider could not complete the request. Check order history before retrying.')
  const result = await response.json() as { data: Resource }
  if (!result.data?.id || !result.data.attributes || result.data.attributes.livemode !== liveMode()) throw new HttpError(502, 'Unexpected wallet payment response.')
  return result.data
}
export function normalizeWallet(resource: Resource): PaymentSession {
  const a = resource.attributes
  const paid = a.payments?.find((p) => p.attributes.status === 'paid')
  const items = a.line_items ?? []
  const amount = paid?.attributes.amount ?? items.reduce((sum, item) => sum + item.amount * item.quantity, 0)
  return { id: resource.id, url: a.checkout_url ?? null, status: paid ? 'complete' : a.status === 'expired' ? 'expired' : 'open', payment_status: paid ? 'paid' : 'unpaid', amount_total: amount, currency: (paid?.attributes.currency ?? items[0]?.currency ?? 'PHP').toLowerCase(), livemode: a.livemode, metadata: { orderId: a.reference_number ?? a.metadata?.orderId } }
}
export async function ensureWallet(order: Order & { items: OrderItem[] }, email: string) {
  const resource = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${order.id} FOR UPDATE`
    const current = await tx.order.findUniqueOrThrow({ where: { id: order.id } })
    if (current.paymentSessionId) return paymongo(`v2/checkout_sessions/${encodeURIComponent(current.paymentSessionId)}`)
    const created = await paymongo('v2/checkout_sessions', { data: { attributes: { reference_number: order.id, metadata: { orderId: order.id }, billing: { email, name: (order.delivery as { name?: string }).name }, line_items: [{ name: `ATELIER order ${order.id}`, amount: order.total, currency: 'PHP', quantity: 1 }], payment_method_types: [order.paymentMethod === 'maya' ? 'paymaya' : 'gcash'], success_url: `${storefrontUrl()}/orders/${order.id}?payment=success`, cancel_url: `${storefrontUrl()}/orders/${order.id}?payment=cancelled`, send_email_receipt: false } } }, `order-${order.id}`)
    await tx.order.update({ where: { id: order.id }, data: { paymentSessionId: created.id } })
    return created
  }, { timeout: 25000 })
  if (resource.attributes.status === 'active' && order.expiresAt < new Date() && !resource.attributes.payments?.some((p) => ['paid', 'pending', 'processing'].includes(p.attributes.status))) {
    return normalizeWallet(await paymongo(`v2/checkout_sessions/${resource.id}/expire`, {}))
  }
  return normalizeWallet(resource)
}
export async function cancelWallet(sessionId: string) {
  const current = await paymongo(`v2/checkout_sessions/${sessionId}`)
  if (current.attributes.payments?.some((p) => p.attributes.status === 'paid') || current.attributes.status === 'expired') return normalizeWallet(current)
  return normalizeWallet(await paymongo(`v2/checkout_sessions/${sessionId}/expire`, {}))
}
export async function refundWallet(order: Order) {
  const current = await paymongo(`v2/checkout_sessions/${order.paymentSessionId}`)
  const paid = current.attributes.payments?.find((p) => p.attributes.status === 'paid')
  if (!paid || paid.attributes.amount !== order.total) throw new HttpError(409, 'Wallet payment does not match the order.')
  const refund = await paymongo('v1/refunds', { data: { attributes: { payment_id: paid.id, amount: order.total, reason: 'others', notes: `Return for ${order.id}` } } }, `refund-${order.id}-${order.refundId ?? 'initial'}`)
  return { id: refund.id, status: refund.attributes.status }
}
