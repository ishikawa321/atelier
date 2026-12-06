import StoreImage from '../ui/StoreImage'
import { useProductAvailability } from '../../lib/useProductAvailability'
import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Plus, X } from 'lucide-react'
import type { Product } from '../../types/product'
import { useCartStore } from '../../store/cartStore'
import { formatCurrency } from '../../lib/formatCurrency'
import Button from '../ui/Button'
import { CART_ANIMATION_DURATION } from '../../lib/cartAnimationTiming'

type QuickAddProps = {
  product: Product
}

export default function QuickAdd({ product }: QuickAddProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [size, setSize] = useState('')
  const [color, setColor] = useState('')
  const [message, setMessage] = useState('')
  const [hasError, setHasError] = useState(false)
  const [isAdding, setIsAdding] = useState(false)

  const dialogRef = useRef<HTMLDialogElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const uniqueId = useId()

  const availability = useProductAvailability(product.id, size, color)
  const addItem = useCartStore((state) => state.addItem)

  useEffect(() => {
    if (!isOpen) return

    const dialog = dialogRef.current
    if (!dialog) return

    dialog.showModal()

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
      if (dialog.open) dialog.close()
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || !isAdding) return

    const timeout = window.setTimeout(() => {
      dialogRef.current?.close()
      setIsOpen(false)
      setIsAdding(false)
      triggerRef.current?.focus()
    }, CART_ANIMATION_DURATION)

    return () => window.clearTimeout(timeout)
  }, [isOpen, isAdding])

  function openDialog() {
    setIsAdding(false)
    setSize(product.sizes.length === 1 ? product.sizes[0] ?? '' : '')
    setColor(
      product.colors.length === 1
        ? product.colors[0]?.name ?? ''
        : '',
    )
    setMessage('')
    setHasError(false)
    setIsOpen(true)
  }

  function closeDialog() {
    dialogRef.current?.close()
    setIsOpen(false)
    setIsAdding(false)
    triggerRef.current?.focus()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isAdding) return

    if (!size || !color) {
      setHasError(true)
      setMessage('Please choose a size and color.')
      return
    }

    const addError = useCartStore.getState().getAddError(product.id, size, color)
    if (addError) {
      setHasError(true)
      setMessage(addError)
      return
    }

    const added = addItem(product.id, size, color)
    setIsAdding(added)

    setHasError(!added)
    setMessage(
      added
        ? `${product.name} — ${color}, ${size} — added to your bag.`
        : useCartStore.getState().getAddError(product.id, size, color) ?? 'Stock changed. Please try again.',
    )
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Quick add ${product.name}`}
        aria-haspopup="dialog"
        aria-controls={`${uniqueId}-dialog`}
        onClick={openDialog}
        className="absolute inset-x-3 bottom-3 flex min-h-11
          items-center justify-center gap-2 bg-ivory px-3 py-2
          text-[10px] font-semibold uppercase tracking-[0.1em]
          transition-opacity hover:bg-sand
          lg:opacity-0 lg:group-hover:opacity-100
          lg:group-focus-within:opacity-100
          motion-reduce:transition-none"
      >
        <Plus size={15} aria-hidden="true" />
        Quick Add
      </button>

      <dialog
        ref={dialogRef}
        id={`${uniqueId}-dialog`}
        aria-labelledby={`${uniqueId}-title`}
        onCancel={(event) => {
          event.preventDefault()
          closeDialog()
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDialog()
        }}
        className="fixed inset-0 m-auto max-h-[90svh]
          w-[calc(100%-2rem)] max-w-lg overflow-y-auto
          border border-border bg-ivory p-0 text-charcoal
          backdrop:bg-overlay"
      >
        <div className="p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <p className="eyebrow">A CONSIDERED ADDITION</p>

            <button
              type="button"
              aria-label="Close quick add"
              onClick={closeDialog}
              className="-mr-3 flex h-11 w-11 items-center justify-center"
            >
              <X size={21} strokeWidth={1.5} />
            </button>
          </div>

          <div className="mt-5 flex items-center gap-5">
            <StoreImage
              src={product.image}
              alt={product.imageAlt}
              width={96}
              height={128}
              className="h-32 w-24 shrink-0 bg-white object-cover"
            />

            <div>
              <p className="text-xs text-muted">{product.category}</p>

              <h2
                id={`${uniqueId}-title`}
                className="mt-2 font-display text-3xl leading-tight"
              >
                {product.name}
              </h2>

              <p className="mt-3 text-sm">
                {formatCurrency(product.priceInCentavos)}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-7">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor={`${uniqueId}-size`}
                  className="mb-2 block text-xs font-medium"
                >
                  Size
                </label>

                <select
                  id={`${uniqueId}-size`}
                  required
                  value={size}
                  onChange={(event) => {
                    setSize(event.target.value)
                    setMessage('')
                  }}
                  className="min-h-12 w-full border border-border
                    bg-white px-3 text-sm"
                >
                  <option value="" disabled>
                    Select size
                  </option>

                  {product.sizes.map((option) => (
                    <option key={option} value={option} disabled={availability.sizeStock(option) === 0}>
                      {option}{availability.sizeStock(option) === 0 ? ' - Sold out' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`${uniqueId}-color`}
                  className="mb-2 block text-xs font-medium"
                >
                  Color
                </label>

                <select
                  id={`${uniqueId}-color`}
                  required
                  value={color}
                  onChange={(event) => {
                    setColor(event.target.value)
                    setSize(availability.sizeForColor(event.target.value))
                    setMessage('')
                  }}
                  className="min-h-12 w-full border border-border
                    bg-white px-3 text-sm"
                >
                  <option value="" disabled>
                    Select color
                  </option>

                  {product.colors.map((option) => (
                    <option key={option.name} value={option.name} disabled={availability.colorStock(option.name) === 0}>
                      {option.name}{availability.colorStock(option.name) === 0 ? ' - Sold out' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <Button type="submit" disabled={isAdding || Boolean(availability.message)} className="mt-6 w-full">
              {isAdding ? 'Added to Bag' : 'Add to Bag'}
            </Button>

            <p role="status" className="mt-3 text-sm text-muted">{availability.loaded && size && color ? `${availability.stock} in stock; ${availability.inBag} in your bag; ${availability.remaining} more can be added.` : 'Choose a size and color to see stock.'}</p>
            {availability.message && <p role="status" className="mt-3 text-sm text-error">{availability.message}</p>}
            <p
              role="status"
              aria-live="polite"
              aria-atomic="true"
              className={`mt-4 text-sm ${
                hasError ? 'text-error' : 'text-success'
              }`}
            >
              {message}
            </p>

            {message && !hasError && (
              <Link
                to="/cart"
                onClick={closeDialog}
                className="mt-3 inline-flex min-h-11 items-center
                  text-sm underline underline-offset-4"
              >
                View Shopping Bag
              </Link>
            )}

            <p className="mt-5 text-xs leading-relaxed text-muted">
              Demo sizes and colors. Photography illustrates the
              product and does not change with your selection.
            </p>
          </form>
        </div>
      </dialog>
    </>
  )
}
