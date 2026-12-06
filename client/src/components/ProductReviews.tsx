import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import { useAccountStore } from '../store/accountStore'
import ActionForm, { inputClass } from './forms/ActionForm'

type Review = { id: string; author: string; rating: number; comment: string; createdAt: string }
export default function ProductReviews({ productId }: { productId: string }) {
  const user = useAccountStore((s) => s.user)
  const reviews = useQuery({ queryKey: ['reviews', productId], queryFn: () => api<Review[]>(`/products/${productId}/reviews`) })
  const entries = reviews.data ?? []
  return <section className="my-12 border-t border-border pt-8"><h2 className="font-display text-3xl">Customer reviews</h2>
    {reviews.isPending ? <p>Loading reviews…</p> : reviews.isError ? <p role="alert">Could not load reviews.</p> : <><p className="my-4">{entries.length ? `${(entries.reduce((sum, r) => sum + r.rating, 0) / entries.length).toFixed(1)} / 5 from ${entries.length} reviews` : 'No customer reviews yet.'}</p>{entries.map((r) => <article key={r.id} className="my-4 border-b border-border pb-4"><p>{r.author} · {r.rating} / 5 · Verified purchase</p><p className="mt-2 whitespace-pre-wrap">{r.comment}</p></article>)}</>}
    {user && !user.isGuest && <div className="mt-8 max-w-xl"><ActionForm label="Submit review" submit={async (data) => { await api(`/products/${productId}/reviews`, 'PUT', { rating: Number(data.get('rating')), comment: data.get('comment') }); await reviews.refetch(); return 'Your review has been saved.' }}><h3 className="text-lg">Review your purchase</h3><p className="text-sm">Available after delivery. Submitting again updates your existing review.</p><label className="block">Rating<select className={inputClass} name="rating">{[5,4,3,2,1].map((r) => <option key={r} value={r}>{r} / 5</option>)}</select></label><label className="block">Review<textarea name="comment" className={inputClass} required minLength={10} maxLength={2000} rows={4} /></label></ActionForm></div>}
  </section>
}
