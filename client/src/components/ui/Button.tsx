import type { ButtonHTMLAttributes } from 'react'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary'
}

const variants = {
  primary:
    'border-charcoal bg-charcoal text-white hover:bg-charcoal/90',
  secondary:
    'border-charcoal bg-transparent text-charcoal hover:bg-sand',
}

export default function Button({
  children,
  variant = 'primary',
  className = '',
  type = 'button',
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled}
      className={`
        inline-flex min-h-12 items-center justify-center gap-3
        border px-7 py-3 text-xs font-semibold uppercase
        tracking-[0.1em] transition-colors duration-200
        disabled:pointer-events-none disabled:opacity-50
        motion-reduce:transition-none
        ${variants[variant]}
        ${className}
      `}
    >
      {children}
    </button>
  )
}