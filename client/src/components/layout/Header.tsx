import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react'
import Container from '../ui/Container'
import { useCartStore } from '../../store/cartStore'

const navigation = [
  { label: 'Shop', to: '/shop' },
  { label: 'New Arrivals', to: '/new-arrivals' },
  { label: 'Collections', to: '/collections' },
  { label: 'About', to: '/about' },
]

const actions = [
  { label: 'Search', to: '/search', icon: Search },
  { label: 'Account', to: '/account', icon: User },
  { label: 'Wishlist', to: '/wishlist', icon: Heart },
  { label: 'Shopping bag', to: '/cart', icon: ShoppingBag },
]

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const location = useLocation()

  const cartCount = useCartStore((state) =>
    state.items.reduce((total, item) => total + item.quantity, 0),
  )

  const bagLabel = `Shopping bag, ${cartCount} ${
    cartCount === 1 ? 'item' : 'items'
  }`

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) return

    if (!menuOpen) {
      if (dialog.open) dialog.close()
      return
    }

    if (!dialog.open) dialog.showModal()

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
      if (dialog.open) dialog.close()
    }
  }, [menuOpen])

  useEffect(() => {
    const desktopQuery = window.matchMedia('(min-width: 1024px)')

    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches) setMenuOpen(false)
    }

    desktopQuery.addEventListener('change', closeOnDesktop)

    return () => {
      desktopQuery.removeEventListener('change', closeOnDesktop)
    }
  }, [])

  function closeMenu() {
    setMenuOpen(false)
    menuButtonRef.current?.focus()
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-ivory">
        <Container>
          <div className="grid h-18 grid-cols-[1fr_auto_1fr] items-center lg:h-20">
            <nav
              aria-label="Main navigation"
              className="hidden items-center gap-5 lg:flex xl:gap-7"
            >
              {navigation.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `text-[11px] font-medium uppercase tracking-[0.08em]
                    underline-offset-8 hover:underline ${
                      isActive ? 'underline' : ''
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <button
              ref={menuButtonRef}
              type="button"
              aria-label="Open navigation menu"
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setMenuOpen(true)}
              className="-ml-3 flex h-11 w-11 items-center justify-center lg:hidden"
            >
              <Menu size={22} strokeWidth={1.5} aria-hidden="true" />
            </button>

            <Link
              to="/"
              aria-label="ATELIER. homepage"
              className="font-display text-[30px] font-semibold tracking-[0.06em]"
            >
              ATELIER.
            </Link>

            <nav
              aria-label="Shopping tools"
              className="-mr-3 flex items-center justify-end sm:gap-1"
            >
              {actions.map((action) => {
                const Icon = action.icon
                const isBag = action.to === '/cart'
                const hideOnMobile =
                  action.to === '/account' || action.to === '/wishlist'

                return (
                  <Link
                    key={action.to}
                    to={action.to}
                    aria-label={isBag ? bagLabel : action.label}
                    className={`relative h-11 w-11 items-center
                      justify-center transition-colors hover:text-muted
                      motion-reduce:transition-none ${
                        hideOnMobile
                          ? 'hidden sm:inline-flex'
                          : 'inline-flex'
                      }`}
                  >
                    <Icon
                      size={20}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />

                    {isBag && cartCount > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute right-0 top-0 flex h-5
                          min-w-5 items-center justify-center
                          rounded-full bg-charcoal px-1 text-[9px]
                          font-semibold leading-none text-white"
                      >
                        {cartCount > 99 ? '99+' : cartCount}
                      </span>
                    )}
                  </Link>
                )
              })}
            </nav>
          </div>
        </Container>
      </header>

      <dialog
        ref={dialogRef}
        id="mobile-navigation"
        aria-labelledby="mobile-navigation-title"
        onCancel={(event) => {
          event.preventDefault()
          closeMenu()
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeMenu()
        }}
        className="fixed inset-y-0 left-auto right-0 m-0
          h-dvh max-h-none w-[min(88vw,380px)] max-w-none
          border-0 bg-ivory p-0 text-charcoal
          backdrop:bg-overlay"
      >
        <div className="flex min-h-full flex-col p-6">
          <div className="flex items-center justify-between border-b border-border pb-5">
            <h2
              id="mobile-navigation-title"
              className="font-display text-3xl font-semibold"
            >
              ATELIER.
            </h2>

            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={closeMenu}
              className="-mr-3 flex h-11 w-11 items-center justify-center"
            >
              <X size={22} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Mobile navigation" className="py-7">
            {navigation.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={closeMenu}
                aria-current={
                  location.pathname === item.to ? 'page' : undefined
                }
                className="block py-3 font-display text-3xl
                  underline-offset-8 hover:underline
                  aria-[current=page]:underline"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <nav
            aria-label="Mobile shopping tools"
            className="grid gap-1 border-t border-border pt-5"
          >
            {actions.map((action) => {
              const Icon = action.icon
              const isBag = action.to === '/cart'

              return (
                <Link
                  key={action.to}
                  to={action.to}
                  onClick={closeMenu}
                  aria-label={isBag ? bagLabel : action.label}
                  className="flex min-h-12 items-center gap-4 text-sm"
                >
                  <Icon
                    size={19}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />

                  <span>{action.label}</span>

                  {isBag && cartCount > 0 && (
                    <span
                      aria-hidden="true"
                      className="ml-auto flex h-6 min-w-6
                        items-center justify-center rounded-full
                        bg-charcoal px-2 text-[10px] text-white"
                    >
                      {cartCount > 99 ? '99+' : cartCount}
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>

          <p className="mt-auto pt-10 text-xs text-muted">
            Modern essentials. Timeless expression.
          </p>
        </div>
      </dialog>
    </>
  )
}