import { create } from 'zustand'
import { api } from '../lib/api'
import { useCartStore } from './cartStore'
import type { CartItem } from './cartStore'
import { useWishlistStore } from './wishlistStore'

type User = { id: string; name: string; email: string; role: string; emailVerified?: boolean; isGuest?: boolean; hasPassword?: boolean; googleConnected?: boolean }
type Session = { user: User | null; cart?: CartItem[]; wishlist?: string[] }
type AccountState = { user: User | null; ready: boolean; error: string; initialize: () => Promise<void>; authenticate: (mode: 'login' | 'register', data: Record<string, string>) => Promise<void>; logout: () => Promise<void>; retrySync: () => Promise<void> }
let hydrating = false
let queue = Promise.resolve()
function applySession(session: Session, mergeGuest = false) {
  hydrating = true
  const owner = localStorage.getItem('atelier-owner')
  if (session.user) {
    const cart = (session.cart ?? []).map((item) => ({ ...item, id: JSON.stringify([item.productId, item.size, item.color]) }))
    const wishlist = session.wishlist ?? []
    if (mergeGuest && (!owner || owner === 'guest')) {
      for (const item of useCartStore.getState().items) {
        const existing = cart.find((line) => line.id === item.id)
        if (existing) existing.quantity = Math.min(999, existing.quantity + item.quantity)
        else cart.push(item)
      }
      wishlist.push(...useWishlistStore.getState().productIds)
    }
    useCartStore.setState({ items: cart })
    useWishlistStore.setState({ productIds: [...new Set(wishlist)] })
    localStorage.setItem('atelier-owner', session.user.id)
  } else if (owner && owner !== 'guest') {
    useCartStore.setState({ items: [] }); useWishlistStore.setState({ productIds: [] })
    localStorage.setItem('atelier-owner', 'guest')
  }
  useAccountStore.setState({ user: session.user, ready: true, error: '' })
  hydrating = false
}
async function sync() {
  const userId = useAccountStore.getState().user?.id
  if (!userId || hydrating) return
  const cart = useCartStore.getState().items
  const productIds = useWishlistStore.getState().productIds
  queue = queue.catch(() => {}).then(async () => {
    if (useAccountStore.getState().user?.id !== userId) return
    await api('/accounts/selections', 'PUT', { cart, productIds })
    useAccountStore.setState({ error: '' })
  }).catch((error: Error) => { useAccountStore.setState({ error: `Your latest bag or wishlist changes have not synced: ${error.message}` }) })
  await queue
}
export const useAccountStore = create<AccountState>((set) => ({
  user: null, ready: false, error: '',
  initialize: async () => {
    try {
      const googleReturn = typeof window !== 'undefined' && window.location.pathname === '/account' && ['success', 'linked'].includes(new URLSearchParams(window.location.search).get('google') ?? '')
      applySession(await api<Session>('/accounts/session'), googleReturn)
      if (googleReturn) await sync()
    }
    catch (error) { set({ ready: true, error: (error as Error).message }) }
  },
  authenticate: async (mode, data) => {
    await queue
    const session = await api<Session>(`/accounts/${mode}`, 'POST', data)
    applySession(session, true)
    await sync()
  },
  logout: async () => {
    await queue
    await api('/accounts/logout', 'POST')
    applySession({ user: null })
  },
  retrySync: sync,
}))
useCartStore.subscribe((state, previous) => { if (state.items !== previous.items) void sync() })
useWishlistStore.subscribe((state, previous) => { if (state.productIds !== previous.productIds) void sync() })
