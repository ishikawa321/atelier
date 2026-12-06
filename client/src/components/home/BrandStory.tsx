import StoreImage from '../ui/StoreImage'
import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'

export default function BrandStory() {
  const reduceMotion = useReducedMotion()

  return (
    <section
      aria-labelledby="brand-story-title"
      className="bg-sand"
    >
      <div className="mx-auto grid max-w-[1600px] lg:grid-cols-2">
        <div className="relative aspect-[4/5] overflow-hidden lg:aspect-auto lg:min-h-[680px]">
          <StoreImage
            src="/images/brand-story.jpg"
            alt="Woman in a beige coat standing beside a softly lit window"
            width={1000}
            height={1250}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full
              object-cover object-center"
          />
        </div>

        <div className="flex items-center px-5 py-16 md:px-12 lg:px-16 lg:py-24">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: reduceMotion ? 0 : 0.7 }}
            className="mx-auto w-full max-w-lg"
          >
            <p className="eyebrow mb-6">OUR PHILOSOPHY</p>

            <h2
              id="brand-story-title"
              className="section-heading"
            >
              Less, but Better.
            </h2>

            <div className="mt-8 space-y-5 text-sm leading-relaxed md:text-base">
              <p>
                At ATELIER., we believe style is found in simplicity.
                Every piece is thoughtfully selected to bring
                confidence, comfort, and timeless elegance to your
                everyday wardrobe.
              </p>

              <p>
                Designed for the moments that matter, our collections
                celebrate quality, versatility, and a refined sense
                of individuality.
              </p>
            </div>

            <Link
              to="/about"
              className="mt-9 inline-flex min-h-13 items-center
                justify-center gap-4 border border-charcoal
                px-7 py-3 text-xs font-semibold uppercase
                tracking-[0.1em] transition-colors
                hover:bg-charcoal hover:text-white
                motion-reduce:transition-none"
            >
              Discover Our Story
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
