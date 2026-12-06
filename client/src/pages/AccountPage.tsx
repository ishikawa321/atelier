import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Heart, LayoutDashboard, LogOut, MapPin, Package, Plus, ShieldCheck, UserRound } from 'lucide-react'
import AccountSettings from '../components/AccountSettings'
import AuthPanel, { GoogleAuthNotice } from '../components/AuthPanel'
import Container from '../components/ui/Container'
import Button from '../components/ui/Button'
import AddressFields from '../components/forms/AddressFields'
import { api, emptyAddress } from '../lib/api'
import type { Address } from '../lib/api'
import { useAccountStore } from '../store/accountStore'

const input = 'mt-2 block min-h-12 w-full rounded-sm border border-border bg-[#fcfbf9] px-4 text-sm focus:border-charcoal focus:outline-none focus:ring-1 focus:ring-charcoal'
const tabs = [{ id: 'profile', label: 'Personal details', icon: UserRound }, { id: 'addresses', label: 'Addresses', icon: MapPin }, { id: 'security', label: 'Sign-in & security', icon: ShieldCheck }] as const
type Tab = typeof tabs[number]['id']

export default function AccountPage() {
  const account = useAccountStore()
  const [params, setParams] = useSearchParams()
  const requestedTab = params.get('section')
  const tab: Tab = tabs.some((entry) => entry.id === requestedTab) ? requestedTab as Tab : 'profile'
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const [address, setAddress] = useState<Address>(emptyAddress)
  const [editingAddress, setEditingAddress] = useState(false)
  const addresses = useQuery({ queryKey: ['addresses', account.user?.id], queryFn: () => api<Address[]>('/accounts/addresses'), enabled: Boolean(account.user) })
  useEffect(() => { document.title = 'Your Account | ATELIER.' }, [])
  async function run(task: () => Promise<void>) {
    if (pending.current) return
    pending.current = true; setBusy(true); setMessage(''); setFailed(false)
    try { await task() } catch (error) { setFailed(true); setMessage((error as Error).message) }
    finally { pending.current = false; setBusy(false) }
  }
  function selectTab(next: Tab) {
    setParams((current) => { const updated = new URLSearchParams(current); updated.set('section', next); return updated }, { replace: true })
    setMessage(''); setEditingAddress(false)
  }
  if (!account.ready) return <main className="section-spacing"><Container><p role="status">Loading your account...</p></Container></main>
  if (!account.user || params.has('reset')) return <main className="px-5 py-10 sm:px-8 sm:py-14 lg:py-16"><AuthPanel /><details className="mx-auto mt-8 max-w-[1120px] rounded-sm border border-border bg-white px-6 py-3 sm:px-10" open={params.has('guest') || params.has('verify')}><summary className="cursor-pointer py-2 text-sm text-muted">Checking on a guest order or confirming your email?</summary><AccountSettings /></details></main>
  const user = account.user
  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  return <main className="px-5 pb-16 pt-10 sm:px-8 sm:pt-14 lg:pb-24 lg:pt-16">
    <div className="mx-auto max-w-[1180px]">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-8 sm:mb-10">
        <div><p className="eyebrow mb-3 text-taupe">A SPACE OF YOUR OWN</p><h1 className="font-display text-[44px] leading-none tracking-[-0.025em] sm:text-[54px]">Your Account</h1><p className="mt-3 text-sm text-muted">The details that make your ATELIER. experience yours.</p></div>
        <Link to="/shop" className="flex min-h-11 items-center gap-3 text-xs font-medium text-muted transition-colors hover:text-charcoal">Continue exploring <ArrowUpRight size={15} aria-hidden="true" /></Link>
      </header>
      <GoogleAuthNotice />
      <div className="grid items-start gap-8 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-12">
        <aside className="min-w-0 lg:sticky lg:top-28">
          <div className="mb-6 flex items-center gap-3 lg:mb-7 lg:items-start">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#d8cfc3] bg-[#eae3d8] font-display text-xl text-[#655746]">{initials}</div>
            <div className="min-w-0 pt-0.5"><p className="text-sm font-medium leading-6">{user.name}</p><p className="break-all text-xs leading-5 text-muted">{user.email}</p>{user.isGuest && <span className="mt-1 inline-block text-[10px] uppercase tracking-wider text-taupe">Guest account</span>}</div>
          </div>
          <nav aria-label="Account sections" className={`grid ${user.isGuest ? 'grid-cols-2' : 'grid-cols-3'} gap-1 rounded-sm border border-border bg-[#efebe5] p-1 lg:grid-cols-1 lg:border-0 lg:bg-transparent lg:p-0`}>
            {tabs.filter((entry) => !user.isGuest || entry.id !== 'security').map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => selectTab(id)} className={`flex min-h-12 items-center justify-center gap-2 rounded-sm px-2 py-3 text-[11px] transition-colors sm:text-xs lg:justify-start lg:gap-3 lg:px-4 lg:text-sm ${tab === id ? 'bg-white text-charcoal shadow-sm lg:border lg:border-border' : 'text-muted hover:bg-white/60 hover:text-charcoal lg:border lg:border-transparent'}`}><Icon size={16} className="hidden shrink-0 sm:block" strokeWidth={1.5} aria-hidden="true" />{label}<ArrowRight size={14} className={`ml-auto hidden lg:block ${tab === id ? '' : 'opacity-0'}`} aria-hidden="true" /></button>)}
          </nav>
          <div className="mt-6 hidden space-y-1 border-t border-border pt-5 lg:block">
            {[{ to: '/orders', label: 'Your orders', icon: Package }, { to: '/wishlist', label: 'Saved pieces', icon: Heart }, ...(user.role === 'admin' ? [{ to: '/admin', label: 'Store administration', icon: LayoutDashboard }] : [])].map(({ to, label, icon: Icon }) => <Link key={to} to={to} className="flex min-h-11 items-center gap-3 px-4 text-sm text-muted hover:text-charcoal"><Icon size={16} strokeWidth={1.5} aria-hidden="true" />{label}<ArrowUpRight size={13} className="ml-auto" aria-hidden="true" /></Link>)}
          </div>
          <button type="button" disabled={busy} onClick={() => void run(async () => { await account.logout(); setAddress(emptyAddress) })} className="mt-4 flex min-h-11 items-center gap-3 px-1 text-xs text-muted hover:text-charcoal disabled:opacity-50 lg:mt-7 lg:px-4"><LogOut size={15} strokeWidth={1.5} aria-hidden="true" />Log out</button>
        </aside>
        <div className="min-w-0">
          {message && <p role={failed ? 'alert' : 'status'} className={`mb-5 flex items-center gap-2 rounded-sm border px-4 py-3 text-sm ${failed ? 'border-error/20 bg-error/5 text-error' : 'border-success/20 bg-success/5 text-success'}`}>{!failed && <Check size={16} aria-hidden="true" />}{message}</p>}
          {tab === 'profile' && <>
            <section className="overflow-hidden rounded-sm border border-border bg-white">
              <div className="border-b border-border px-6 py-5 sm:px-8 sm:py-6"><h2 className="font-display text-[30px] leading-tight">Personal details</h2><p className="mt-1 text-xs text-muted">A few essentials, so we know it’s you.</p></div>
              <form className="p-6 sm:p-8" onSubmit={(event) => { event.preventDefault(); const name = new FormData(event.currentTarget).get('name'); void run(async () => { const result = await api<{ user: NonNullable<typeof account.user> }>('/accounts/profile', 'PATCH', { name }); useAccountStore.setState({ user: result.user }); setMessage('Your personal details have been updated.') }) }}>
                <div className="grid gap-5 sm:grid-cols-2"><label className="block text-xs font-medium">Full name<input name="name" defaultValue={user.name} required minLength={2} maxLength={100} autoComplete="name" className={input} /></label><div><p className="text-xs font-medium">Email address</p><div className="mt-2 flex min-h-12 items-center rounded-sm border border-border bg-[#f5f3ef] px-4"><p className="break-all text-sm text-muted">{user.email}</p></div><p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted">{user.emailVerified ? <><Check size={12} className="text-success" aria-hidden="true" />Verified email</> : 'Email verification pending'}</p></div></div>
                <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6"><p className="max-w-[290px] text-xs leading-5 text-muted">{user.isGuest ? 'Your details stay with this guest session.' : 'Manage your email and password in sign-in & security.'}</p><Button type="submit" disabled={busy} className="rounded-sm">{busy ? 'Saving...' : 'Save changes'}</Button></div>
              </form>
            </section>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">{[{ to: '/orders', title: 'Your orders', description: 'Follow every piece, from bag to doorstep.', icon: Package }, { to: '/wishlist', title: 'Saved pieces', description: 'The ones you’re keeping an eye on.', icon: Heart }].map(({ to, title, description, icon: Icon }) => <Link key={to} to={to} className="group rounded-sm border border-border bg-[#f0ece6] p-6 transition-colors hover:bg-[#e8e1d7]"><div className="mb-5 flex items-center justify-between"><Icon size={20} strokeWidth={1.3} aria-hidden="true" /><ArrowUpRight size={16} className="text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" /></div><h2 className="font-display text-2xl">{title}</h2><p className="mt-1 text-xs leading-5 text-muted">{description}</p></Link>)}</div>
            {user.role === 'admin' && <Link to="/admin" className="mt-5 inline-flex min-h-11 items-center gap-2 text-xs text-muted underline underline-offset-4 lg:hidden">Store administration<ArrowUpRight size={13} /></Link>}
          </>}
          {tab === 'addresses' && <section className="overflow-hidden rounded-sm border border-border bg-white">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-6 py-5 sm:px-8 sm:py-6"><div><h2 className="font-display text-[30px] leading-tight">Your address book</h2><p className="mt-1 text-xs text-muted">A familiar destination for your next find.</p></div>{!editingAddress && Boolean(addresses.data?.length) && <button type="button" className="flex min-h-10 items-center gap-2 text-xs font-medium" onClick={() => { setAddress(emptyAddress); setEditingAddress(true) }}><Plus size={15} />Add address</button>}</div>
            <div className="p-6 sm:p-8">
              {addresses.isError && <p role="alert" className="mb-5 text-sm text-error">{addresses.error.message}</p>}
              {editingAddress ? <><button type="button" onClick={() => setEditingAddress(false)} className="mb-6 flex min-h-9 items-center gap-2 text-xs text-muted"><ArrowLeft size={14} />Back to addresses</button><h3 className="mb-5 font-display text-2xl">{address.id ? 'Edit address' : 'Add a new address'}</h3><form onSubmit={(event) => { event.preventDefault(); void run(async () => { if (address.id) await api(`/accounts/addresses/${address.id}`, 'PUT', address); else await api('/accounts/addresses', 'POST', address); setAddress(emptyAddress); setEditingAddress(false); await addresses.refetch(); setMessage('Your address has been saved.') }) }}><fieldset disabled={busy}><AddressFields value={address} onChange={setAddress} compact /><div className="mt-7 flex flex-wrap gap-3 border-t border-border pt-6"><Button className="rounded-sm" type="submit" disabled={busy}>{address.id ? 'Update address' : 'Save address'}</Button><Button className="rounded-sm" variant="secondary" disabled={busy} onClick={() => setEditingAddress(false)}>Cancel</Button></div></fieldset></form></> : addresses.isPending ? <p role="status" className="py-8 text-center text-sm text-muted">Loading your addresses...</p> : addresses.data?.length ? <div className="grid gap-4 sm:grid-cols-2">{addresses.data.map((entry) => <article key={entry.id} className="rounded-sm border border-border bg-[#fcfbf9] p-5"><div className="mb-4 flex items-center justify-between"><MapPin size={18} strokeWidth={1.5} className="text-taupe" aria-hidden="true" /><span className="text-[9px] uppercase tracking-[0.15em] text-muted">Philippines</span></div><h3 className="text-sm font-medium">{entry.name}</h3><p className="mt-2 text-xs leading-6 text-muted">{entry.line1}{entry.line2 && <><br />{entry.line2}</>}<br />{entry.city}, {entry.province} {entry.postalCode}<br />{entry.phone}</p><div className="mt-5 flex gap-5 border-t border-border pt-4"><button type="button" disabled={busy} className="min-h-9 text-xs underline underline-offset-4" onClick={() => { setAddress(entry); setEditingAddress(true); setMessage('') }}>Edit address</button><button type="button" disabled={busy} className="min-h-9 text-xs text-muted underline underline-offset-4" onClick={() => void run(async () => { await api(`/accounts/addresses/${entry.id}`, 'DELETE'); await addresses.refetch(); setMessage('Address removed.') })}>Remove</button></div></article>)}</div> : <div className="flex flex-col items-center py-10 text-center"><div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#f0ece6]"><MapPin size={23} strokeWidth={1.25} aria-hidden="true" /></div><h3 className="font-display text-[28px]">Where should we send your favourites?</h3><p className="mb-6 mt-2 max-w-xs text-xs leading-6 text-muted">Save an address for a little less typing at checkout.</p><Button className="rounded-sm" onClick={() => { setAddress(emptyAddress); setEditingAddress(true) }}><Plus size={15} />Add your first address</Button></div>}
            </div>
          </section>}
          {tab === 'security' && !user.isGuest && <AccountSettings />}
          {tab !== 'security' && (params.has('verify') || params.has('guest')) && <AccountSettings recoveryOnly />}
          <p className="mt-7 flex items-center justify-center gap-2 text-[10px] text-muted"><ShieldCheck size={13} strokeWidth={1.5} aria-hidden="true" />Your details, thoughtfully kept.</p>
        </div>
      </div>
    </div>
  </main>
}
