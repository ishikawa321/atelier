import { Link } from 'react-router-dom'
import { Ruler } from 'lucide-react'
import Container from '../components/ui/Container'

const measurements = [
  {
    title: 'Chest / Bust',
    description:
      'Measure around the fullest part of your chest or bust. Keep the tape level across your back and comfortably close to your body.',
  },
  {
    title: 'Waist',
    description:
      'Measure around your natural waist while standing comfortably. Keep the tape level without pulling it tight.',
  },
  {
    title: 'Hips',
    description:
      'With your feet together, measure around the fullest part of your hips and seat.',
  },
  {
    title: 'Inside Leg',
    description:
      'Use a pair of trousers that fits you well. Measure along the inside seam from the crotch to the hem.',
  },
]

const sizeOptions = [
  {
    category: 'Shirts, T-Shirts, Blazers & Coats',
    sizes: 'XS, S, M, L, XL',
    note: 'Available options vary by product.',
  },
  {
    category: 'Knitwear',
    sizes: 'XS, S, M, L',
    note: 'Sample options for the demo cardigan.',
  },
  {
    category: 'Tailored Trousers',
    sizes: 'XS, S, M, L, XL',
    note: 'Letter sizes are not mapped to measurements in this demo.',
  },
  {
    category: 'Denim',
    sizes: '26, 28, 30, 32, 34, 36',
    note: 'Demo size labels; garment measurements are not provided.',
  },
  {
    category: 'Accessories',
    sizes: 'One Size',
    note: 'A single demo option; this does not indicate dimensions.',
  },
]

export default function SizeGuidePage() {
  return (
    <main className="section-spacing">
      <Container>
        <header className="mx-auto max-w-2xl text-center">
          <Ruler
            size={32}
            strokeWidth={1.25}
            aria-hidden="true"
            className="mx-auto mb-6"
          />

          <p className="eyebrow mb-4">CUSTOMER CARE</p>
          <h1 className="section-heading">A Guide to Your Fit.</h1>

          <p className="mt-5 text-sm leading-relaxed text-muted md:text-base">
            Start with your measurements, then compare them with
            the specific garment’s size information.
          </p>
        </header>

        <div className="mx-auto mt-12 max-w-4xl">
          <aside className="border border-border bg-sand p-6 md:p-8">
            <h2 className="text-sm font-semibold">
              About sizing in this portfolio
            </h2>

            <p className="mt-3 text-sm leading-relaxed">
              ATELIER. products and size options are fictional.
              Verified garment measurements are not available.
              The options below demonstrate size selection and
              should not be used to determine a real purchase.
            </p>
          </aside>

          <section
            aria-labelledby="measurements-title"
            className="mt-12"
          >
            <h2 id="measurements-title" className="section-heading">
              How to Measure
            </h2>

            <p className="mt-5 text-sm leading-relaxed text-muted">
              Use a flexible measuring tape and measure over light
              clothing. Ask someone to help keep the tape level
              when needed.
            </p>

            <dl className="mt-8 grid gap-6 md:grid-cols-2">
              {measurements.map((measurement) => (
                <div
                  key={measurement.title}
                  className="border-t border-border pt-5"
                >
                  <dt className="text-sm font-semibold">
                    {measurement.title}
                  </dt>

                  <dd className="mt-3 text-sm leading-relaxed text-muted">
                    {measurement.description}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section
            aria-labelledby="size-options-title"
            className="mt-14"
          >
            <h2 id="size-options-title" className="section-heading">
              Demo Size Options
            </h2>

            <div
              role="region"
              aria-label="Demo size options table"
              tabIndex={0}
              className="mt-8 overflow-x-auto border border-border"
            >
              <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                <caption className="sr-only">
                  Sample size labels by product category.
                  These are not garment measurements.
                </caption>

                <thead className="bg-sand">
                  <tr>
                    <th scope="col" className="p-4 font-semibold">
                      Category
                    </th>
                    <th scope="col" className="p-4 font-semibold">
                      Options
                    </th>
                    <th scope="col" className="p-4 font-semibold">
                      Notes
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-border">
                  {sizeOptions.map((option) => (
                    <tr key={option.category}>
                      <th
                        scope="row"
                        className="p-4 align-top font-medium"
                      >
                        {option.category}
                      </th>
                      <td className="p-4 align-top">{option.sizes}</td>
                      <td className="p-4 align-top text-muted">
                        {option.note}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="mt-12 text-center">
            <Link
              to="/shop"
              className="inline-flex min-h-12 items-center
                justify-center bg-charcoal px-7 py-3
                text-xs font-semibold uppercase tracking-[0.1em]
                text-white hover:bg-charcoal/90"
            >
              Explore the Collection
            </Link>
          </div>
        </div>
      </Container>
    </main>
  )
}