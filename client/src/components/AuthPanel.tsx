import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Check, Eye, EyeOff, LockKeyhole } from 'lucide-react'
import StoreImage from './ui/StoreImage'
import GoogleSignInButton from './GoogleSignInButton'
import { api } from '../lib/api'
import { useAccountStore } from '../store/accountStore'

const input = 'mt-2 block h-[52px] w-full rounded-sm border border-border bg-[#fcfbf9] px-4 text-sm transition-colors placeholder:text-[#a6a099] focus:border-charcoal focus:bg-white focus:outline-none focus:ring-1 focus:ring-charcoal'
const oauthErrors: Record<string, string> = {
  existing_account: 'You already have an account with this email. Sign in with your password, then connect Google in Account settings.',
  expired: 'Your Google sign-in link expired or was already used. Please try again in this browser.',
  cancelled: 'Google sign-in was cancelled. You can try again or use your email.',
  link_mismatch: 'Choose the Google account that matches your ATELIER email address.',
  wrong_google_account: 'Please use the Google account already connected to your ATELIER account.',
  not_configured: 'Google sign-in is currently unavailable. Please use email.',
  failed: 'We could not complete Google sign-in. Please try again.',
}
export function GoogleAuthNotice() {
  const [params] = useSearchParams()
  if (params.get('google') === 'error') return <p role="alert" className="mb-6 rounded-sm border border-error/20 bg-error/5 p-4 text-sm text-error">{oauthErrors[params.get('reason') ?? 'failed'] ?? oauthErrors.failed}</p>
  if (params.get('google') === 'linked') return <p role="status" className="mb-6 rounded-sm border border-success/20 bg-success/5 p-4 text-sm text-success">Google is connected. You can use it the next time you sign in.</p>
  if (params.get('google') === 'success') return <p role="status" className="mb-6 rounded-sm border border-success/20 bg-success/5 p-4 text-sm text-success">You’re signed in with Google.</p>
  return null
}
export default function AuthPanel() {
  const [params, setParams] = useSearchParams()
  const mode = params.get('mode') === 'signup' ? 'register' : params.get('mode') === 'forgot' ? 'forgot' : 'login'
  const resetToken = params.get('reset')
  const register = mode === 'register' && !resetToken
  const recovery = mode === 'forgot' || Boolean(resetToken)
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState(false)
  const [password, setPassword] = useState('')
  const pending = useRef(false)
  function changeMode(next: 'login' | 'signup' | 'forgot') {
    setParams(next === 'login' ? {} : { mode: next }, { replace: true })
    setMessage(''); setPassword(''); setShowPassword(false)
  }
  const title = resetToken ? 'A fresh start.' : register ? 'Make yourself at home.' : mode === 'forgot' ? 'Let’s get you back in.' : 'Welcome back.'
  return <section className="mx-auto grid max-w-[1120px] overflow-hidden rounded-sm border border-border bg-white shadow-[0_16px_70px_-38px_rgba(36,35,33,0.3)] lg:grid-cols-[0.94fr_1fr]">
    <div className="relative hidden min-h-[740px] overflow-hidden bg-[#747367] lg:block">
      <StoreImage src="/images/brand-story.jpg" alt="A considered wardrobe in soft neutral tones" className="absolute inset-0 h-full w-full object-cover" sizes="(min-width: 1024px) 520px, 0px" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/15" />
      <div className="relative flex h-full flex-col justify-between p-11 text-white"><Link to="/" className="w-fit font-display text-[34px] tracking-[0.07em]">ATELIER.</Link><div><p className="mb-5 text-[10px] font-medium tracking-[0.24em] text-white/80">LESS, BUT BETTER.</p><h2 className="max-w-sm font-display text-[58px] leading-[1.02] tracking-[-0.025em]">A little space<br />for your style.</h2><p className="mt-6 max-w-[290px] text-sm leading-7 text-white/85">Save the pieces you love.<br />Build a wardrobe that feels like you.</p><div className="mt-10 flex items-center gap-3 border-t border-white/30 pt-6 text-[10px] tracking-[0.16em] text-white/80"><span className="h-1 w-1 rounded-full bg-white" /> CONSIDERED ESSENTIALS. EVERY DAY.</div></div></div>
    </div>
    <div className="flex flex-col justify-center px-6 py-10 sm:px-12 sm:py-12 lg:px-14">
      {!recovery ? <div className="mb-9 grid grid-cols-2 border-b border-border" aria-label="Account options">{(['login','signup'] as const).map((entry) => <button type="button" key={entry} aria-pressed={(entry === 'signup') === register} onClick={() => changeMode(entry)} className={`min-h-11 border-b-2 pb-3 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors ${((entry === 'signup') === register) ? 'border-charcoal text-charcoal' : 'border-transparent text-muted hover:text-charcoal'}`}>{entry === 'login' ? 'Sign in' : 'Create account'}</button>)}</div> : <button type="button" className="mb-8 w-fit text-xs text-muted underline underline-offset-4" onClick={() => changeMode('login')}>Back to sign in</button>}
      <p className="eyebrow mb-3 text-taupe">YOUR ATELIER.</p>
      <h1 className="font-display text-[40px] leading-[1.06] tracking-[-0.025em] sm:text-[46px]">{title}</h1>
      <p className="mb-7 mt-3 text-sm leading-6 text-muted">{resetToken ? 'Choose a new password to secure your account.' : register ? 'Your favourites, order history, and next essentials — all in one place.' : mode === 'forgot' ? 'Enter your email and we’ll send you a link to reset your password.' : 'Sign in for saved favourites and a more personal experience.'}</p>
      <GoogleAuthNotice />
      {!recovery && <><GoogleSignInButton /><div className="my-6 flex items-center gap-4"><span className="h-px flex-1 bg-border" /><span className="text-[10px] uppercase tracking-[0.13em] text-muted">or {register ? 'sign up' : 'sign in'} with email</span><span className="h-px flex-1 bg-border" /></div></>}
      <form key={`${mode}:${resetToken ?? ''}`} className="space-y-5" onSubmit={async (event) => {
        event.preventDefault()
        if (pending.current) return
        const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>
        setMessage(''); setFailed(false)
        if ((register || resetToken) && data.password !== data.confirmPassword) { setFailed(true); setMessage('Your passwords don’t match. Please check both fields.'); return }
        pending.current = true; setBusy(true)
        try {
          if (resetToken) {
            const result = await api('/accounts/reset-password', 'POST', { token: resetToken, password: data.password })
            setParams({}, { replace: true }); setMessage(result.message); await useAccountStore.getState().initialize()
          } else if (mode === 'forgot') setMessage((await api('/accounts/forgot-password', 'POST', { email: data.email })).message)
          else await useAccountStore.getState().authenticate(mode, data)
        } catch (error) { setFailed(true); setMessage((error as Error).message) }
        finally { pending.current = false; setBusy(false) }
      }}>
        <fieldset disabled={busy} className="space-y-4">
          {register && <label className="block text-xs font-medium">Full name<input name="name" required minLength={2} maxLength={100} autoComplete="name" placeholder="Your name" className={input} /></label>}
          {!resetToken && <label className="block text-xs font-medium">Email address<input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="you@example.com" className={input} /></label>}
          {(mode !== 'forgot' || resetToken) && <div><div className="flex items-center justify-between"><label htmlFor="account-password" className="text-xs font-medium">{resetToken ? 'New password' : 'Password'}</label>{!register && !resetToken && <button type="button" onClick={() => changeMode('forgot')} className="text-xs text-muted underline underline-offset-4">Forgot password?</button>}</div><div className="relative"><input id="account-password" name="password" type={showPassword ? 'text' : 'password'} required minLength={register || resetToken ? 12 : 1} maxLength={128} autoComplete={register || resetToken ? 'new-password' : 'current-password'} placeholder={register || resetToken ? 'Create a strong password' : 'Enter your password'} value={password} onChange={(event) => setPassword(event.target.value)} className={`${input} pr-12`} /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} className="absolute right-0 top-0 flex h-[52px] w-12 items-center justify-center text-muted" onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>{(register || resetToken) && <p className={`mt-2 flex items-center gap-1.5 text-[11px] ${password.length >= 12 ? 'text-success' : 'text-muted'}`}>{password.length >= 12 && <Check size={12} aria-hidden="true" />}At least 12 characters</p>}</div>}
          {(register || resetToken) && <label className="block text-xs font-medium">Confirm password<input name="confirmPassword" type={showPassword ? 'text' : 'password'} required minLength={12} maxLength={128} autoComplete="new-password" placeholder="Enter your password again" className={input} /></label>}
          {register && <label className="flex items-start gap-3 pt-1 text-xs leading-6 text-muted"><input name="terms" type="checkbox" required className="mt-1.5 h-4 w-4 shrink-0 accent-charcoal" /><span>I agree to the <Link to="/terms" className="text-charcoal underline underline-offset-4">Terms</Link> and <Link to="/privacy" className="text-charcoal underline underline-offset-4">Privacy Policy</Link>.</span></label>}
          {message && <p role={failed ? 'alert' : 'status'} className={`rounded-sm p-3 text-sm ${failed ? 'bg-error/5 text-error' : 'bg-success/5 text-success'}`}>{message}</p>}
          <button type="submit" className="flex min-h-[52px] w-full items-center justify-center gap-3 rounded-sm bg-charcoal px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#45413c] disabled:opacity-60">{busy ? 'Please wait…' : resetToken ? 'Set new password' : mode === 'forgot' ? 'Send reset link' : register ? 'Create my account' : 'Sign in'}{!busy && <ArrowRight size={16} aria-hidden="true" />}</button>
        </fieldset>
      </form>
      {!recovery && <p className="mt-6 text-center text-xs text-muted">{register ? 'Already part of ATELIER.?' : 'New to ATELIER.?'} <button type="button" onClick={() => changeMode(register ? 'login' : 'signup')} className="ml-1 font-medium text-charcoal underline underline-offset-4">{register ? 'Sign in' : 'Create an account'}</button></p>}
      <p className="mt-8 flex items-center justify-center gap-2 text-[10px] text-muted"><LockKeyhole size={12} aria-hidden="true" /> A private space for your personal style.</p>
    </div>
  </section>
}
