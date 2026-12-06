import { api } from '../../lib/api'
import { useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Button from '../ui/Button'

const newsletterSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Please enter your email address.')
    .max(254, 'Email must be 254 characters or fewer.')
    .pipe(z.email('Please enter a valid email address.')),

  consent: z.boolean().refine((value) => value, {
    message: 'Please select the consent checkbox to continue.',
  }),
})

type NewsletterValues = z.infer<typeof newsletterSchema>

export default function NewsletterForm() {
  const uniqueId = useId()
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState(false)
  const pending = useRef(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<NewsletterValues>({
    resolver: zodResolver(newsletterSchema),
    defaultValues: {
      email: '',
      consent: false,
    },
  })

  async function handleValidSubmit(values: NewsletterValues) {
    if (pending.current) return
    pending.current = true
    setMessage(''); setFailed(false)
    try { const result = await api('/newsletter', 'POST', values); setMessage(result.message); reset() }
    catch (error) { setFailed(true); setMessage((error as Error).message) }
    finally { pending.current = false }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => { void handleSubmit(handleValidSubmit)(event) }}
      onChange={() => setMessage('')}
      aria-label="Newsletter signup"
      aria-describedby={`${uniqueId}-disclosure`}
    >
      <label
        htmlFor={`${uniqueId}-email`}
        className="mb-3 block text-xs font-medium"
      >
        Email address
      </label>

      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          {...register('email')}
          id={`${uniqueId}-email`}
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          required
          maxLength={254}
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={
            errors.email ? `${uniqueId}-email-error` : undefined
          }
          className="min-h-13 min-w-0 flex-1 border
            border-charcoal/30 bg-ivory px-4 py-3
            text-sm placeholder:text-muted
            aria-invalid:border-error"
        />

        <Button
          type="submit"
          disabled={isSubmitting}
          className="min-h-13 shrink-0"
        >
          {isSubmitting ? 'Subscribing...' : 'Subscribe'}
        </Button>
      </div>

      {errors.email && (
        <p
          id={`${uniqueId}-email-error`}
          role="alert"
          className="mt-2 text-xs text-error"
        >
          {errors.email.message}
        </p>
      )}

      <div className="mt-5">
        <label
          htmlFor={`${uniqueId}-consent`}
          className="flex cursor-pointer items-start gap-3"
        >
          <input
            {...register('consent')}
            id={`${uniqueId}-consent`}
            type="checkbox"
            disabled={isSubmitting}
            required
            aria-invalid={Boolean(errors.consent)}
            aria-describedby={
              errors.consent
                ? `${uniqueId}-consent-error`
                : undefined
            }
            className="mt-0.5 h-4 w-4 shrink-0 accent-charcoal"
          />

          <span className="text-xs leading-relaxed">
            I would like to receive collection news and editorial
            updates from ATELIER.
          </span>
        </label>

        {errors.consent && (
          <p
            id={`${uniqueId}-consent-error`}
            role="alert"
            className="mt-2 text-xs text-error"
          >
            {errors.consent.message}
          </p>
        )}
      </div>

      <p
        id={`${uniqueId}-disclosure`}
        className="mt-4 text-xs leading-relaxed"
      >
        Your email and consent are stored for newsletter updates. Read our <Link to="/privacy" className="underline">privacy notice</Link> or <Link to="/contact" className="underline">contact support</Link>. A welcome email is queued when you subscribe. Use the unsubscribe link in newsletter emails to leave.
      </p>

      <p
        role={failed ? 'alert' : 'status'}
        aria-live="polite"
        aria-atomic="true"
        className={`mt-4 text-sm ${failed ? 'text-error' : 'text-success'}`}
      >
        {message}
      </p>
    </form>
  )
}
