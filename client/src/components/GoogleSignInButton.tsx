import { useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { LoaderCircle } from 'lucide-react'
import { api } from '../lib/api'

export default function GoogleSignInButton({ intent = 'signin', label = 'Continue with Google' }: { intent?: 'signin' | 'link' | 'reauth'; label?: string }) {
  const config = useQuery({ queryKey: ['google-auth-config'], queryFn: () => api<{ enabled: boolean }>('/accounts/google/config'), retry: false })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(false)
  return <div><button type="button" disabled={busy || !config.data?.enabled} className="flex min-h-[52px] w-full items-center justify-center gap-3 rounded-sm border border-[#dadce0] bg-white px-5 text-sm font-medium text-[#3c4043] transition-colors hover:bg-[#f8faff] focus-visible:outline-offset-4 disabled:cursor-not-allowed disabled:opacity-60" onClick={async () => {
    if (pending.current) return
    pending.current = true; setBusy(true); setError('')
    try {
      const result = await api<{ url: string }>('/accounts/google/start', 'POST', { intent })
      window.location.assign(result.url)
    } catch (failure) { setError((failure as Error).message); setBusy(false); pending.current = false }
  }}>
    {busy ? <LoaderCircle size={20} className="animate-spin" aria-hidden="true" /> : <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6C44.4 38.02 46.98 31.86 46.98 24.55Z"/><path fill="#FBBC05" d="M10.53 28.59A14.41 14.41 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.74 23.74 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>}
    {busy ? 'Connecting to Google…' : label}
  </button>
    {!config.isPending && !config.data?.enabled && <p className="mt-2 text-center text-xs text-muted">Google sign-in is currently unavailable. You can use email below.</p>}
    {error && <p role="alert" className="mt-3 text-sm text-error">{error}</p>}
  </div>
}
