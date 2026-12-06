import { useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useAccountStore } from '../store/accountStore'
import ActionForm, { inputClass } from './forms/ActionForm'

export default function AccountSettings() {
  const user = useAccountStore((s) => s.user)
  const [params] = useSearchParams()
  const guestToken = params.get('guest')
  const verification = params.get('verify')
  return <section className="my-10 space-y-8">
    {guestToken && <ActionForm label="Access guest orders" submit={async () => { const result = await api('/accounts/guest-session', 'POST', { token: guestToken }); await useAccountStore.getState().initialize(); return result.message }}><h2 className="font-display text-3xl">Restore guest session</h2></ActionForm>}
    {!user && <ActionForm label="Email guest order access link" submit={async (data) => (await api('/accounts/guest-access', 'POST', Object.fromEntries(data))).message}><h2 className="font-display text-3xl">Find a guest order</h2><label className="block">Order reference<input className={inputClass} name="orderId" required /></label><label className="block">Checkout email<input className={inputClass} type="email" name="email" required /></label></ActionForm>}
    {verification && <ActionForm label="Confirm email address" submit={async () => { const result = await api('/accounts/verify', 'POST', { token: verification }); await useAccountStore.getState().initialize(); return result.message }}><h2 className="font-display text-3xl">Verify your email</h2><p>Confirm the email address associated with this link.</p></ActionForm>}
    {user && !user.isGuest && <div className="grid gap-10 md:grid-cols-2">
      <ActionForm label="Change password" submit={async (data) => (await api('/accounts/password', 'POST', Object.fromEntries(data))).message}><h2 className="font-display text-3xl">Password</h2><label className="block">Current password<input className={inputClass} type="password" name="currentPassword" required autoComplete="current-password" /></label><label className="block">New password<input className={inputClass} type="password" name="password" required minLength={12} maxLength={128} autoComplete="new-password" /></label></ActionForm>
      <ActionForm label="Send verification link" submit={async (data) => (await api('/accounts/verification', 'POST', Object.fromEntries(data))).message}><h2 className="font-display text-3xl">Email address</h2><p>{user.emailVerified ? 'Verified' : 'Not yet verified'}</p><label className="block">Email<input className={inputClass} type="email" name="email" defaultValue={user.email} required /></label><label className="block">Current password (required to change email)<input className={inputClass} type="password" name="password" autoComplete="current-password" /></label></ActionForm>
      <ActionForm label="Delete my account" confirm="Delete your account and personal details? This cannot be undone. Anonymized order records are retained." submit={async (data) => { const result = await api('/accounts/profile', 'DELETE', Object.fromEntries(data)); await useAccountStore.getState().initialize(); return result.message }}><h2 className="font-display text-3xl">Delete account</h2><p>Complete or cancel open orders first. Personal details are removed; anonymized order records remain.</p><label className="block">Current password<input className={inputClass} type="password" name="password" required autoComplete="current-password" /></label></ActionForm>
    </div>}
  </section>
}
