import StoreImage from '../components/ui/StoreImage'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import Container from '../components/ui/Container'

const principles = [
  {
    number: '01',
    title: 'Simplicity',
    description:
      'Clean silhouettes and quiet colors make room for personal expression.',
  },
  {
    number: '02',
    title: 'Versatility',
    description:
      'A considered wardrobe offers different possibilities through familiar pieces.',
  },
  {
    number: '03',
    title: 'Individuality',
    description:
      'Style feels most natural when it reflects the person wearing it.',
  },
]

export default function AboutPage() {
  return (
    <main>
      <section className="section-spacing">
        <Container>
          <div className="mx-auto max-w-3xl text-center">
            <p className="eyebrow mb-5">OUR STORY</p>

            <h1 className="display-heading">
              Less, but Better.
            </h1>

            <p className="mx-auto mt-8 max-w-xl text-sm leading-relaxed text-muted md:text-base">
              Modern essentials. Timeless expression.
              A wardrobe shaped by simplicity and the moments
              that make up everyday life.
            </p>
          </div>
        </Container>
      </section>

      <section
        aria-labelledby="about-philosophy-title"
        className="bg-sand"
      >
        <Container>
          <div className="grid items-center gap-10 py-12 lg:grid-cols-2 lg:gap-16 lg:py-20">
            <StoreImage
              src="/images/brand-story.jpg"
              alt="Woman wearing a beige coat beside a softly lit window"
              width={800}
              height={1000}
              className="aspect-[4/5] w-full object-cover"
            />

            <div className="max-w-lg">
              <p className="eyebrow mb-5">OUR PHILOSOPHY</p>

              <h2
                id="about-philosophy-title"
                className="section-heading"
              >
                Made for the everyday.
              </h2>

              <div className="mt-7 space-y-5 text-sm leading-relaxed md:text-base">
                <p>
                  At ATELIER., we believe style is found in simplicity.
                  Our concept brings together relaxed shapes, quiet
                  colors, and pieces that feel easy to wear.
                </p>

                <p>
                  A shirt for an unhurried morning. A tailored layer
                  for a change of plans. A familiar outfit that feels
                  entirely your own. These ordinary moments inspire
                  the world of ATELIER.
                </p>

                <p>
                  We approach a wardrobe as a collection of
                  possibilities: fewer decisions, thoughtful
                  combinations, and room for individuality.
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section
        aria-labelledby="about-principles-title"
        className="section-spacing"
      >
        <Container>
          <h2
            id="about-principles-title"
            className="section-heading text-center"
          >
            What Shapes Our Perspective
          </h2>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {principles.map((principle) => (
              <div
                key={principle.number}
                className="border-t border-border pt-6"
              >
                <p className="eyebrow text-muted">
                  {principle.number}
                </p>

                <h3 className="mt-5 font-display text-3xl font-medium">
                  {principle.title}
                </h3>

                <p className="mt-4 text-sm leading-relaxed text-muted">
                  {principle.description}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section
        aria-labelledby="about-collection-title"
        className="border-y border-border bg-sand"
      >
        <Container>
          <div className="grid items-center gap-10 py-12 lg:grid-cols-2 lg:gap-16 lg:py-20">
            <div>
              <p className="eyebrow mb-5">EXPLORE THE COLLECTION</p>

              <h2
                id="about-collection-title"
                className="section-heading"
              >
                Find your everyday expression.
              </h2>

              <p className="mt-6 max-w-md text-sm leading-relaxed md:text-base">
                Discover the pieces, combinations, and considered
                details that bring the ATELIER. concept to life.
              </p>

              <Link
                to="/collections"
                className="mt-8 inline-flex min-h-13 items-center
                  justify-center gap-3 bg-charcoal px-7 py-3
                  text-xs font-semibold uppercase tracking-[0.1em]
                  text-white hover:bg-charcoal/90"
              >
                Explore Collections
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>

            <StoreImage
              src="/images/product-trousers.jpg"
              alt="A relaxed white shirt paired with beige trousers"
              width={900}
              height={600}
              loading="lazy"
              decoding="async"
              className="aspect-[3/2] w-full object-cover"
            />
          </div>
        </Container>
      </section>

      <Container className="py-10">
        <p className="mx-auto max-w-2xl text-center text-xs leading-relaxed text-muted">
          ATELIER. is a fictional fashion brand created for a
          full-stack developer portfolio. Brand storytelling,
          products, and service promises are demonstration content.
          Photography is illustrative.
        </p>
      </Container>
    </main>
  )
}
