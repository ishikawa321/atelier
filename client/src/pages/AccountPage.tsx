import AccountSettings from '../components/AccountSettings'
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
  const [params, setParams] = useSearchParams()
  const resetToken = params.get('reset')
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login')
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
  return <main className="section-spacing"><Container><h1 className="section-heading">Your Account</h1>
    {!account.ready ? <p>Loading account...</p> : !account.user || resetToken ? <div className="mt-8 max-w-lg">
      <div className="mb-6 flex gap-5">{(['login','register','forgot'] as const).map((option) => <button key={option} className="min-h-11 underline" onClick={() => { setMode(option); setParams({}); setMessage('') }}>{option === 'forgot' ? 'Forgot password' : option === 'login' ? 'Log in' : 'Register'}</button>)}</div>
      <form className="space-y-5" onSubmit={(event) => { event.preventDefault(); const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string,string>; void run(async () => {
        if (resetToken) { const result = await api('/accounts/reset-password','POST',{ token: resetToken, password: data.password }); setParams({}); setMessage(result.message); setMode('login'); await account.initialize() }
        else if (mode === 'forgot') setMessage((await api('/accounts/forgot-password','POST',data)).message)
        else await account.authenticate(mode,data)
      }) }}>
        {mode === 'register' && !resetToken && <label className="block">Name<input name="name" required minLength={2} autoComplete="name" className={field} /></label>}
        {!resetToken && <label className="block">Email<input name="email" type="email" required autoComplete="email" className={field} /></label>}
        {(mode !== 'forgot' || resetToken) && <label className="block">Password<input name="password" type="password" required minLength={mode === 'register' || resetToken ? 12 : 1} maxLength={128} autoComplete={mode === 'login' && !resetToken ? 'current-password' : 'new-password'} className={field} /><span className="text-xs text-muted">New passwords need at least 12 characters.</span></label>}
        <Button type="submit" disabled={busy}>{busy ? 'Please wait...' : resetToken ? 'Set new password' : mode === 'forgot' ? 'Send reset link' : mode === 'register' ? 'Create account' : 'Log in'}</Button>
      </form>
    </div> : <div className="mt-8 space-y-10">
      <div className="flex flex-wrap items-center gap-6"><p>{account.user.name} / {account.user.email}</p><Link to="/orders" className="underline">Order history</Link><Link to="/checkout" className="underline">Checkout</Link>{account.user.role === 'admin' && <Link to="/admin" className="underline">Admin dashboard</Link>}<Button disabled={busy} onClick={() => void run(async () => { await account.logout(); setAddress(emptyAddress) })}>Log out</Button></div>
      <form className="max-w-lg" onSubmit={(event) => { event.preventDefault(); const name = new FormData(event.currentTarget).get('name'); void run(async () => { const result = await api<{ user: NonNullable<typeof account.user> }>('/accounts/profile','PATCH',{ name }); useAccountStore.setState({ user: result.user }); setMessage('Profile saved.') }) }}><h2 className="font-display text-3xl">Profile</h2><label>Name<input name="name" defaultValue={account.user.name} required minLength={2} maxLength={100} autoComplete="name" className={field} /></label><Button type="submit" disabled={busy} className="mt-4">Save profile</Button></form>
      <section><h2 className="font-display text-3xl">Saved addresses</h2>{addresses.error && <p role="alert">{addresses.error.message}</p>}<div className="my-5 grid gap-4 md:grid-cols-2">{addresses.data?.map((entry) => <div key={entry.id} className="border border-border p-5"><p>{entry.name} / {entry.phone}</p><p>{entry.line1}, {entry.line2}, {entry.city}, {entry.province} {entry.postalCode}</p><Button disabled={busy} onClick={() => { setAddress(entry); setMessage('Edit the address below, then save it.') }}>Edit</Button><Button disabled={busy} onClick={() => void run(async () => { await api(`/accounts/addresses/${entry.id}`,'DELETE'); if (address.id === entry.id) setAddress(emptyAddress); await addresses.refetch() })}>Remove</Button></div>)}</div>
      <form className="max-w-2xl" onSubmit={(event) => { event.preventDefault(); void run(async () => { if (address.id) await api(`/accounts/addresses/${address.id}`,'PUT',address); else await api('/accounts/addresses','POST',address); setAddress(emptyAddress); await addresses.refetch(); setMessage('Address saved.') }) }}><AddressFields value={address} onChange={setAddress} /><Button className="mt-5" type="submit" disabled={busy}>{address.id ? 'Update address' : 'Save address'}</Button>{address.id && <Button className="mt-5 ml-3" disabled={busy} variant="secondary" onClick={() => setAddress(emptyAddress)}>Cancel editing</Button>}</form></section>
    </div>}
    <p role="status" className="mt-6 text-sm">{message}</p>
  <AccountSettings /></Container></main>
}
