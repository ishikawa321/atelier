import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import Button from '../ui/Button'

export const inputClass = 'mt-2 block min-h-11 w-full border border-border bg-white px-3 py-2 text-sm'
export default function ActionForm({ children, submit, label = 'Save', confirm }: { children: ReactNode; submit: (data: FormData) => Promise<string | void>; label?: string; confirm?: string }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const pending = useRef(false)
  return <form className="space-y-4" onSubmit={async (event) => {
    event.preventDefault()
    if (pending.current || (confirm && !window.confirm(confirm))) return
    const data = new FormData(event.currentTarget)
    pending.current = true; setBusy(true); setMessage('')
    try { setMessage(await submit(data) || 'Saved.') } catch (error) { setMessage((error as Error).message) }
    finally { pending.current = false; setBusy(false) }
  }}><fieldset disabled={busy} className="space-y-4">{children}<Button type="submit">{busy ? 'Please wait…' : label}</Button></fieldset><p role="status" className="text-sm whitespace-pre-wrap">{message}</p></form>
}
