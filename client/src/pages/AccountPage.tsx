import AccountSettings from '../components/AccountSettings'
import AuthPanel, { GoogleAuthNotice } from '../components/AuthPanel'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import Container from '../components/ui/Container'
import Button from '../components/ui/Button'
import AddressFields from '../components/forms/AddressFields'
import { api, emptyAddress } from '../lib/api'
import type { Address } from '../lib/api'
import { useAccountStore } from '../store/accountStore'

export default function AccountPage() {
  const account = useAccountStore()
  const [params] = useSearchParams()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [address, setAddress] = useState<Address>(emptyAddress)
  const addresses = useQuery({ queryKey: ['addresses', account.user?.id], queryFn: () => api<Address[]>('/accounts/addresses'), enabled: Boolean(account.user) })
  useEffect(() => { document.title = 'Your Account | ATELIER.' }, [])
  async function run(task: () => Promise<void>) {
    setBusy(true); setMessage('')
    try { await task() } catch (error) { setMessage((error as Error).message) } finally { setBusy(false) }
  }
  const field = 'mt-2 block min-h-12 w-full border border-border bg-white px-3'
  if (!account.ready) return <main className="section-spacing"><Container><p role="status">Loading your account...</p></Container></main>
  if (!account.user || params.has('reset')) return <main className="px-5 py-10 sm:px-8 sm:py-14 lg:py-16"><AuthPanel /><details className="mx-auto mt-8 max-w-[1120px] rounded-sm border border-border bg-white px-6 py-3 sm:px-10" open={params.has('guest') || params.has('verify')}><summary className="cursor-pointer py-2 text-sm text-muted">Checking on a guest order or confirming your email?</summary><AccountSettings /></details></main>
  return <main className="section-spacing"><Container><p className="eyebrow mb-4 text-taupe">YOUR ATELIER.</p><h1 className="section-heading">Your Account</h1><div className="mt-6"><GoogleAuthNotice /></div>
<div className="mt-8 space-y-10">
      <div className="flex flex-wrap items-center gap-6"><p>{account.user.name} / {account.user.email}</p><Link to="/orders" className="underline">Order history</Link><Link to="/checkout" className="underline">Checkout</Link>{account.user.role === 'admin' && <Link to="/admin" className="underline">Admin dashboard</Link>}<Button disabled={busy} onClick={() => void run(async () => { await account.logout(); setAddress(emptyAddress) })}>Log out</Button></div>
      <form className="max-w-lg" onSubmit={(event) => { event.preventDefault(); const name = new FormData(event.currentTarget).get('name'); void run(async () => { const result = await api<{ user: NonNullable<typeof account.user> }>('/accounts/profile','PATCH',{ name }); useAccountStore.setState({ user: result.user }); setMessage('Profile saved.') }) }}><h2 className="font-display text-3xl">Profile</h2><label>Name<input name="name" defaultValue={account.user.name} required minLength={2} maxLength={100} autoComplete="name" className={field} /></label><Button type="submit" disabled={busy} className="mt-4">Save profile</Button></form>
      <section><h2 className="font-display text-3xl">Saved addresses</h2>{addresses.error && <p role="alert">{addresses.error.message}</p>}<div className="my-5 grid gap-4 md:grid-cols-2">{addresses.data?.map((entry) => <div key={entry.id} className="border border-border p-5"><p>{entry.name} / {entry.phone}</p><p>{entry.line1}, {entry.line2}, {entry.city}, {entry.province} {entry.postalCode}</p><Button disabled={busy} onClick={() => { setAddress(entry); setMessage('Edit the address below, then save it.') }}>Edit</Button><Button disabled={busy} onClick={() => void run(async () => { await api(`/accounts/addresses/${entry.id}`,'DELETE'); if (address.id === entry.id) setAddress(emptyAddress); await addresses.refetch() })}>Remove</Button></div>)}</div>
      <form className="max-w-2xl" onSubmit={(event) => { event.preventDefault(); void run(async () => { if (address.id) await api(`/accounts/addresses/${address.id}`,'PUT',address); else await api('/accounts/addresses','POST',address); setAddress(emptyAddress); await addresses.refetch(); setMessage('Address saved.') }) }}><AddressFields value={address} onChange={setAddress} /><Button className="mt-5" type="submit" disabled={busy}>{address.id ? 'Update address' : 'Save address'}</Button>{address.id && <Button className="mt-5 ml-3" disabled={busy} variant="secondary" onClick={() => setAddress(emptyAddress)}>Cancel editing</Button>}</form></section>
    </div>
    <p role="status" className="mt-6 text-sm">{message}</p>
    <AccountSettings />
  </Container></main>
}
