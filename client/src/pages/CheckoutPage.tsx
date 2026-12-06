import ActionForm, { inputClass } from '../components/forms/ActionForm'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import Container from '../components/ui/Container'
import Button from '../components/ui/Button'
import AddressFields from '../components/forms/AddressFields'
import { api, ApiError, emptyAddress } from '../lib/api'
import type { Address, OrderItem } from '../lib/api'
import { formatCurrency } from '../lib/formatCurrency'
import { useAccountStore } from '../store/accountStore'
import { useCartStore } from '../store/cartStore'
type Quote = { subtotal: number; shipping: number; total: number; discount: number; couponCode: string | null; items: OrderItem[] }
export default function CheckoutPage() {
  const user = useAccountStore((state) => state.user)
  const items = useCartStore((state) => state.items)
  const navigate = useNavigate()
  const [paymentMethod, setPaymentMethod] = useState('card')
  const [couponCode, setCouponCode] = useState('')
  const [address, setAddress] = useState<Address>(emptyAddress)
  const [review, setReview] = useState<{ quote: Quote; fingerprint: string; key: string } | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const submitting = useRef(false)
  const addresses = useQuery({ queryKey: ['addresses', user?.id], queryFn: () => api<Address[]>('/accounts/addresses'), enabled: Boolean(user) })
  const shipping = useQuery({ queryKey: ['shipping'], queryFn: () => api<{ test: boolean; paymentsReady: boolean; walletReady: boolean; codReady: boolean }>('/shipping') })
  const fingerprint = JSON.stringify({ userId: user?.id, items, address, paymentMethod, couponCode })
  const quote = review?.fingerprint === fingerprint ? review.quote : null
  return <main className="section-spacing"><Container><h1 className="section-heading">Checkout</h1><p className="mt-3 text-sm text-muted">{shipping.data?.test !== false ? 'Test checkout. No real payment is collected.' : 'Secure checkout.'}</p>
    {!items.length ? <p className="mt-8">Your bag is empty. <Link to="/shop" className="underline">Shop products</Link></p> : <><div className="my-6">{!user && <><p className="mb-4"><Link to="/account" className="underline">Log in or register</Link>, or enter your details to continue as a guest.</p><ActionForm label="Continue as guest" submit={async (data) => { const result = await api<{ user: NonNullable<typeof user> }>('/accounts/guest', 'POST', Object.fromEntries(data)); useAccountStore.setState({ user: result.user }); setAddress((current) => ({ ...current, name: String(data.get('name')) })); return 'Guest session created. Your order will remain accessible in this browser.' }}><div className="grid gap-4 md:grid-cols-2"><label>Name<input className={inputClass} name="name" required minLength={2} maxLength={100} autoComplete="name" /></label><label>Email<input className={inputClass} name="email" type="email" required autoComplete="email" /></label></div></ActionForm></>}{user?.isGuest && <p>Checking out as guest: {user.email}. Keep this browser session to access your order.</p>}</div><form className="mt-8 grid gap-10 lg:grid-cols-2" onSubmit={async (event) => {
      event.preventDefault(); if (submitting.current) return; submitting.current = true; setBusy(true); setMessage('')
      try {
        if (!user) throw new Error('Log in or continue as a guest before placing your order.')
        if (!quote) { const result = await api<Quote>('/checkout/quote','POST',{ items, delivery: address, couponCode }); setReview({ quote: result, fingerprint, key: crypto.randomUUID() }) }
        else { const result = await api<{ orderId: string; url: string | null }>('/checkout','POST',{ items, delivery: address, couponCode, paymentMethod, expectedTotal: quote.total, idempotencyKey: review!.key }); if (result.url) window.location.assign(result.url); else { if (paymentMethod === 'cod') useCartStore.setState({ items: [] }); navigate(`/orders/${result.orderId}`) } }
      } catch (error) { if (error instanceof ApiError && error.status === 409) setReview(null); setMessage((error as Error).message) } finally { submitting.current = false; setBusy(false) }
    }}><section><h2 className="mb-5 font-display text-3xl">Delivery details</h2>{Boolean(addresses.data?.length) && <label className="mb-5 block text-sm">Use a saved address<select className="mt-2 block min-h-12 w-full border border-border bg-white px-3" value={address.id ?? ''} onChange={(event) => { setAddress(addresses.data?.find((entry) => entry.id === event.target.value) ?? emptyAddress); setReview(null) }}><option value="">New address</option>{addresses.data?.map((entry) => <option key={entry.id} value={entry.id}>{entry.name} / {entry.line1}, {entry.city}</option>)}</select></label>}<label className="mb-5 block">Voucher code<input className={inputClass} value={couponCode} onChange={(event) => setCouponCode(event.target.value.toUpperCase())} maxLength={40} /></label><label className="mb-5 block">Payment method<select aria-label="Payment method" className={inputClass} value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}><option value="card" disabled={!shipping.data?.paymentsReady}>Card{!shipping.data?.paymentsReady ? ' ? not configured' : ''}</option><option value="gcash" disabled={!shipping.data?.walletReady}>GCash{!shipping.data?.walletReady ? ' ? not configured' : ''}</option><option value="maya" disabled={!shipping.data?.walletReady}>Maya{!shipping.data?.walletReady ? ' ? not configured' : ''}</option><option value="cod" disabled={!shipping.data?.codReady}>Cash on delivery{!shipping.data?.codReady ? ' ? unavailable' : ''}</option></select></label><AddressFields value={address} onChange={(value) => { setAddress(value); setReview(null) }} /></section>
    <aside className="h-fit bg-sand p-7"><h2 className="font-display text-3xl">Order summary</h2>{quote ? <><ul className="my-6 space-y-4">{quote.items.map((item) => <li key={`${item.productId}-${item.size}-${item.color}`}><p>{item.name} × {item.quantity}</p><p className="text-xs text-muted">{item.color} / {item.size}</p><p>{formatCurrency(item.unitPrice * item.quantity)}</p></li>)}</ul><p>Subtotal: {formatCurrency(quote.subtotal)}</p><p>Shipping: {formatCurrency(quote.shipping)}</p>{quote.discount > 0 && <p>Voucher {quote.couponCode}: ?{formatCurrency(quote.discount)}</p>}<p className="mt-4 font-semibold">Total: {formatCurrency(quote.total)}</p><button type="button" className="mt-3 underline" onClick={() => setReview(null)}>Refresh summary</button></> : <p className="my-6 text-sm">Enter your delivery details to verify current prices, shipping, and stock.</p>}
    {!shipping.data?.paymentsReady && !shipping.data?.walletReady && !shipping.data?.codReady && <p className="mt-4 text-sm">Payment methods are awaiting server configuration. You can review your total now.</p>}<Button className="mt-6 w-full" type="submit" disabled={busy || !user || Boolean(quote && !(paymentMethod === 'cod' ? shipping.data?.codReady : paymentMethod === 'card' ? shipping.data?.paymentsReady : shipping.data?.walletReady))}>{busy ? 'Checking...' : quote ? paymentMethod === 'cod' ? 'Place COD order' : shipping.data?.test === false ? 'Pay securely' : 'Pay securely in test mode' : 'Review order'}</Button><p className="mt-4 text-xs">By continuing, you agree to the <Link className="underline" to="/terms">store terms</Link> and <Link className="underline" to="/privacy">privacy notice</Link>.</p><p role="alert" className="mt-4 text-sm text-error">{message}</p></aside></form></>}
  </Container></main>
}
