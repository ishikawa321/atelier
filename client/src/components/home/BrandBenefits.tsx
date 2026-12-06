import { BadgeCheck, Truck, RefreshCcw } from 'lucide-react'
import Container from '../ui/Container'

const benefits = [
  {
    title: 'Thoughtful Quality',
    description:
      'Carefully selected pieces designed for lasting everyday wear.',
    icon: BadgeCheck,
  },
  {
    title: 'Complimentary Shipping',
    description:
      'Enjoy complimentary shipping on eligible orders.',
    icon: Truck,
  },
  {
    title: 'Easy Returns',
    description:
      'A straightforward return experience for your peace of mind.',
    icon: RefreshCcw,
  },
]

export default function BrandBenefits() {
  return (
    <section
      aria-label="Why shop with ATELIER."
      className="border-y border-border bg-ivory py-14 md:py-20"
    >
      <Container>
        <div
          className="grid grid-cols-1 divide-y divide-border
            md:grid-cols-3 md:divide-x md:divide-y-0"
        >
          {benefits.map((benefit) => {
            const Icon = benefit.icon

            return (
              <div
                key={benefit.title}
                className="px-5 py-8 text-center
                  first:pt-0 last:pb-0
                  md:px-7 md:py-0 md:first:pt-0 md:last:pb-0"
              >
                <Icon
                  size={30}
                  strokeWidth={1.25}
                  aria-hidden="true"
                  className="mx-auto"
                />

                <h2 className="mt-5 text-base font-medium">
                  {benefit.title}
                </h2>

                <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-muted">
                  {benefit.description}
                </p>
              </div>
            )
          })}
        </div>

        <p className="mt-10 text-center text-xs text-muted">
          Portfolio demonstration — sample service promises,
          not an operating store.
        </p>
      </Container>
    </section>
  )
}