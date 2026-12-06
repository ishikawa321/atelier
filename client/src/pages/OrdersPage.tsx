import OrderTools from '../components/OrderTools'
import StoreImage from '../components/ui/StoreImage'
import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import Container from '../components/ui/Container'
import Button from '../components/ui/Button'
import { api } from '../lib/api'
import type { Order } from '../lib/api'
import { formatCurrency } from '../lib/formatCurrency'
import { useAccountStore } from '../store/accountStore'
export default function OrdersPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const user = useAccountStore((state) => state.user)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const orders = useQuery({ queryKey: ['orders', user?.id, id], queryFn: async () => id ? [await api<Order>(`/orders/${id}`)] : api<Order[]>('/orders'), enabled: Boolean(user), refetchInterval: id ? 5000 : false })
  const paidOrderId = id && orders.data?.[0]?.paymentStatus === 'paid' ? id : null
  useEffect(() => { if (paidOrderId) void useAccountStore.getState().initialize() }, [paidOrderId])
  async function action(order: Order, cancel: boolean) {
    setBusy(true); setMessage('')
    try { const result = await api<{ url?: string }>(`/orders/${order.id}/${cancel ? 'cancel' : 'payment'}`, 'POST'); if (result.url) window.location.assign(result.url); await orders.refetch() }
    catch (error) { setMessage((error as Error).message) } finally { setBusy(false) }
  }
  return <main className="section-spacing"><Container><h1 className="section-heading">{id ? 'Order details' : 'Your orders'}</h1>
    {!user ? <Link to="/account" className="mt-8 block underline">Log in to view your orders</Link> : orders.isPending ? <p>Loading orders...</p> : orders.isError ? <p role="alert">{orders.error.message}</p> : <div className="mt-8 space-y-8">{!orders.data?.length && <p>No orders yet.</p>}{orders.data?.map((order) => <article key={order.id} className="border border-border p-6"><div className="flex flex-wrap justify-between gap-4"><Link className="underline" to={`/orders/${order.id}`}>Order {order.id}</Link><p>{new Date(order.createdAt).toLocaleString()}</p></div><p className="mt-4 font-semibold">{order.status.replaceAll('_',' ')} / Payment: {order.paymentStatus}</p>
    {params.get('payment') === 'success' && order.paymentStatus === 'pending' && <p role="status" className="mt-3">Waiting for verified payment confirmation. This page updates automatically.</p>}{params.get('payment') === 'cancelled' && order.status === 'awaiting_payment' && <p className="mt-3">Payment was not completed. Resume payment or cancel the order to release the reserved items.</p>}{order.paymentStatus === 'paid' && <p className="mt-3 text-success">Payment verified. Your order is confirmed.</p>}
    <>{order.paymentStatus === 'failed' && <p role="alert" className="mt-3 text-error">Payment failed. Reserved stock has been released. <Link to="/checkout" className="underline">Review your bag and try checkout again.</Link></p>}{order.paymentStatus === 'cancelled' && <p role="status" className="mt-3">This payment was cancelled or expired. Reserved stock has been released. <Link to="/checkout" className="underline">Return to checkout</Link></p>}</><ul className="my-5 space-y-3">{order.items.map((item) => <li key={item.id} className="flex items-center gap-4"><StoreImage src={item.image} alt="" className="h-20 w-16 object-cover" /><div>{item.name} x {item.quantity}<p className="text-xs text-muted">{item.color} / {item.size}</p><p>{formatCurrency(item.unitPrice * item.quantity)}</p></div></li>)}</ul><p>Shipping: {formatCurrency(order.shipping)}</p><p className="font-semibold">Total: {formatCurrency(order.total)}</p><p className="mt-4 text-sm">Delivery to {order.delivery.name}: {order.delivery.line1}, {order.delivery.line2}, {order.delivery.city}, {order.delivery.province} {order.delivery.postalCode}</p>{order.status === 'awaiting_payment' && <div className="mt-5 flex gap-4"><Button disabled={busy} onClick={() => void action(order,false)}>Resume payment</Button><Button variant="secondary" disabled={busy} onClick={() => void action(order,true)}>Cancel unpaid order</Button></div>}<OrderTools order={order} refresh={() => orders.refetch()} /></article>)}</div>}<p role="status" className="mt-5">{message}</p>
  </Container></main>
}
