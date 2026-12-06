import { Link } from 'react-router-dom'
import Container from '../ui/Container'
import { useShipping } from '../../lib/useShipping'

const footerGroups = [
  {
    title: 'Shop',
    links: [
      { label: 'New Arrivals', to: '/new-arrivals' },
      { label: 'Women', to: '/shop?category=women' },
      { label: 'Men', to: '/shop?category=men' },
      { label: 'Accessories', to: '/shop?category=accessories' },
      { label: 'Best Sellers', to: '/shop?sort=best-selling' },
    ],
  },
  {
    title: 'Customer Care',
    links: [
      { label: 'Contact Us', to: '/contact' },
      { label: 'Shipping Information', to: '/shipping' },
      { label: 'Returns & Exchanges', to: '/returns' },
      { label: 'FAQs', to: '/faqs' },
      { label: 'Size Guide', to: '/size-guide' },
    ],
  },
  {
    title: 'About',
    links: [
      { label: 'Our Story', to: '/about' },
      { label: 'Journal', to: '/journal' },
      { label: 'Privacy Policy', to: '/privacy' },
      { label: 'Terms and Conditions', to: '/terms' },
    ],
  },
]

export default function Footer() {
  const shipping = useShipping()
  const year = new Date().getFullYear()

  return (
    <footer className="bg-charcoal text-white">
      <Container>
        <div
          className="grid grid-cols-2 gap-x-6 gap-y-12
            py-16 md:grid-cols-3 lg:grid-cols-[1.4fr_1fr_1fr_1fr]
            lg:gap-12 lg:py-20"
        >
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <Link
              to="/"
              aria-label="ATELIER. homepage"
              className="inline-block font-display text-4xl
                font-semibold tracking-[0.06em]
                focus-visible:outline-white"
            >
              ATELIER.
            </Link>

            <p className="mt-5 max-w-xs text-sm leading-relaxed text-border">
              Modern essentials. Timeless expression.
              A considered approach to everyday dressing.
            </p>

            <p className="mt-6 max-w-xs text-xs leading-relaxed text-border">
              A fashion e-commerce portfolio demonstration.
              Products, prices, and service promises are sample content.
            </p>
          </div>

          {footerGroups.map((group) => (
            <nav key={group.title} aria-label={`Footer ${group.title}`}>
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em]">
                {group.title}
              </h2>

              <ul className="mt-5 space-y-1">
                {group.links.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className="inline-flex min-h-11 items-center
                        py-2 text-sm text-border underline-offset-4
                        hover:text-white hover:underline
                        focus-visible:outline-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div
          className="flex flex-col gap-4 border-t border-white/20
            py-7 text-xs text-border sm:flex-row
            sm:items-center sm:justify-between"
        >
          <p>© {year} ATELIER. Portfolio demo.</p>
          <p>Prices in PHP · {shipping.data?.test === false ? 'Secure payments' : 'Test storefront'}</p>
        </div>
      </Container>
    </footer>
  )
}
