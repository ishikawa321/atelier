import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight, Star } from 'lucide-react'
import Container from '../ui/Container'
import SectionHeading from '../ui/SectionHeading'
import { demoTestimonials } from '../../data/testimonials'

export default function TestimonialCarousel() {
  const viewportRef = useRef<HTMLDivElement>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [visibleCount, setVisibleCount] = useState(1)
  const reduceMotion = useReducedMotion()

  const total = demoTestimonials.length
  const maxIndex = Math.max(0, total - visibleCount)

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return

    function updatePosition() {
      if (!viewport) return

      const firstCard = viewport.firstElementChild
      if (!firstCard) return

      const cardWidth = firstCard.getBoundingClientRect().width
      const gap = 24
      const step = cardWidth + gap

      if (step <= 0) return

      const visible = Math.min(
        total,
        Math.max(1, Math.round((viewport.clientWidth + gap) / step)),
      )

      const index = Math.min(
        total - visible,
        Math.max(0, Math.round(viewport.scrollLeft / step)),
      )

      setVisibleCount(visible)
      setActiveIndex(index)
    }

    const observer = new ResizeObserver(updatePosition)
    observer.observe(viewport)

    viewport.addEventListener('scroll', updatePosition, {
      passive: true,
    })

    updatePosition()

    return () => {
      observer.disconnect()
      viewport.removeEventListener('scroll', updatePosition)
    }
  }, [total])

  function goTo(index: number) {
    const viewport = viewportRef.current
    const firstCard = viewport?.firstElementChild

    if (!viewport || !firstCard) return

    const step = firstCard.getBoundingClientRect().width + 24
    const target = Math.max(0, Math.min(index, maxIndex))

    viewport.scrollTo({
      left: target * step,
      behavior: reduceMotion ? 'instant' : 'smooth',
    })
  }

  return (
    <section
      aria-label="Sample testimonials"
      className="section-spacing bg-ivory"
    >
      <Container>
        <SectionHeading
          eyebrow="THE ATELIER. COMMUNITY"
          title="Worn & Loved"
          subtitle="Thoughts from the ATELIER. community."
          align="center"
        />

        <p className="mt-4 text-center text-xs text-muted">
          Fictional sample reviews for this portfolio demo.
        </p>

        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="Sample customer reviews"
          className="mt-10 lg:mt-14"
        >
          <div
            ref={viewportRef}
            id="testimonial-slides"
            className="flex snap-x snap-mandatory gap-6
              overflow-x-auto overscroll-x-contain pb-4"
          >
            {demoTestimonials.map((review, index) => (
              <div
                key={review.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`Sample review ${index + 1} of ${total}`}
                className="flex w-full shrink-0 snap-start
                  flex-col border border-border bg-white p-7
                  md:w-[calc((100%-24px)/2)]
                  lg:w-[calc((100%-48px)/3)] lg:p-8"
              >
                <div
                  role="img"
                  aria-label={`${review.rating} out of 5 stars`}
                  className="flex gap-1"
                >
                  {Array.from({ length: 5 }, (_, starIndex) => (
                    <Star
                      key={starIndex}
                      size={14}
                      strokeWidth={1.25}
                      fill={
                        starIndex < review.rating
                          ? 'currentColor'
                          : 'none'
                      }
                      aria-hidden="true"
                    />
                  ))}
                </div>

                <blockquote className="my-7 flex-1 font-display text-2xl leading-snug">
                  “{review.quote}”
                </blockquote>

                <div className="border-t border-border pt-5">
                  <p className="text-xs font-semibold tracking-wide">
                    {review.name}
                  </p>

                  <p className="mt-1 text-[10px] uppercase tracking-[0.1em] text-muted">
                    Sample review
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              aria-label="Previous review"
              aria-controls="testimonial-slides"
              disabled={activeIndex === 0}
              onClick={() => goTo(activeIndex - 1)}
              className="flex h-11 w-11 items-center
                justify-center border border-border
                hover:bg-sand disabled:opacity-30"
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </button>

            <div className="flex">
              {Array.from({ length: maxIndex + 1 }, (_, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={`Show reviews starting at ${index + 1}`}
                  aria-current={activeIndex === index ? 'true' : undefined}
                  aria-controls="testimonial-slides"
                  onClick={() => goTo(index)}
                  className="flex h-11 w-7 items-center justify-center"
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${
                      activeIndex === index
                        ? 'bg-charcoal'
                        : 'bg-taupe'
                    }`}
                  />
                </button>
              ))}
            </div>

            <button
              type="button"
              aria-label="Next review"
              aria-controls="testimonial-slides"
              disabled={activeIndex >= maxIndex}
              onClick={() => goTo(activeIndex + 1)}
              className="flex h-11 w-11 items-center
                justify-center border border-border
                hover:bg-sand disabled:opacity-30"
            >
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>

          <p role="status" className="sr-only">
            Showing sample reviews {activeIndex + 1} through{' '}
            {Math.min(activeIndex + visibleCount, total)} of {total}.
          </p>
        </div>
      </Container>
    </section>
  )
}