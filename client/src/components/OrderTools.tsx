import { api } from '../lib/api'
import type { Order } from '../lib/api'
import ActionForm, { inputClass } from './forms/ActionForm'

export default function OrderTools({ order, refresh, admin = false }: { order: Order; refresh: () => Promise<unknown>; admin?: boolean }) {
  return <section className="mt-6 space-y-5 border-t border-border pt-5">
    {Boolean(order.discount) && <p>Voucher {order.couponCode}: −₱{(order.discount! / 100).toFixed(2)}</p>}
    {order.trackingNumber && <p>Courier: {order.carrier} · Tracking: {order.trackingNumber} {order.trackingUrl && <a className="underline" href={order.trackingUrl} target="_blank" rel="noreferrer">Track shipment</a>}</p>}
    {order.paymentStatus === 'cod_due' && <p>Pay on delivery: ₱{(order.total / 100).toFixed(2)}</p>}
    {order.paymentStatus === 'refund_pending' && <p role="status">Your refund is being processed by the payment provider.</p>}
    {order.paymentStatus === 'refund_failed' && <p role="alert">The refund could not be completed. Contact support with your order reference.</p>}
    {order.returnRequest && <p>Return / cancellation: {order.returnRequest.status} {order.returnRequest.note && `— ${order.returnRequest.note}`}</p>}
    {!admin && order.paymentStatus === 'paid' && !order.returnRequest && <ActionForm label="Request return or cancellation" submit={async (data) => { await api(`/orders/${order.id}/returns`, 'POST', Object.fromEntries(data)); await refresh(); return 'Request submitted for review.' }}><label className="block">Reason<textarea name="reason" className={inputClass} required minLength={10} maxLength={2000} /></label></ActionForm>}
    {!admin && order.paymentMethod === 'cod' && ['confirmed','processing'].includes(order.status) && <ActionForm label="Cancel COD order" confirm="Cancel this order?" submit={async () => { await api(`/orders/${order.id}/cancel`, 'POST'); await refresh(); return 'Order cancelled.' }}><p>Cancel before dispatch.</p></ActionForm>}
    {admin && ['confirmed','processing','shipped','delivered'].includes(order.status) && <ActionForm label="Save tracking" submit={async (data) => { const result = await api(`/admin/orders/${order.id}/tracking`, 'PATCH', Object.fromEntries(data)); await refresh(); return result.message }}><div className="grid gap-3 md:grid-cols-3"><label>Courier<input name="carrier" className={inputClass} defaultValue={order.carrier} required minLength={2} /></label><label>Tracking number<input name="trackingNumber" className={inputClass} defaultValue={order.trackingNumber} required minLength={2} /></label><label>Tracking URL<input name="trackingUrl" className={inputClass} type="url" pattern="https://.*" defaultValue={order.trackingUrl} /></label></div></ActionForm>}
  </section>
}
