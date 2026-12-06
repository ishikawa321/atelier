import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import Container from '../ui/Container'
import { responsiveImage } from '../../lib/responsiveImage'

export default function Hero() {
  const reduceMotion = useReducedMotion()

  function reveal(delay: number) {
    return {
      initial: reduceMotion ? false as const : { opacity: 0, y: 20 },
      animate: { opacity: 1, y: 0 },
      transition: {
        duration: reduceMotion ? 0 : 0.7,
        delay: reduceMotion ? 0 : delay,
      },
    }
  }

  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[80svh]
        items-end overflow-hidden bg-charcoal text-white
        lg:min-h-[max(720px,90svh)] lg:items-center"
    >
      <motion.img
        {...responsiveImage('/images/hero-model.jpg')}
        sizes="100vw"
        alt="Model wearing a beige coat against modern architecture"
        fetchPriority="high"
        loading="eager"
        initial={reduceMotion ? false : { scale: 1.05 }}
        animate={{ scale: 1 }}
        transition={{ duration: reduceMotion ? 0 : 1.6 }}
        className="absolute inset-0 -z-20 h-full w-full
          object-cover object-[center_25%]"
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10
          bg-linear-to-t from-charcoal/95 via-charcoal/45
          to-charcoal/10 lg:bg-linear-to-r
          lg:from-charcoal/90 lg:via-charcoal/50
          lg:to-charcoal/10"
      />

      <Container className="py-20 lg:py-28">
        <div className="max-w-2xl">
          <motion.p {...reveal(0.1)} className="eyebrow mb-6">
            NEW SEASON / 2026
          </motion.p>

          <motion.h1
            {...reveal(0.2)}
            id="hero-title"
            className="display-heading"
          >
            The Art of
            <br />
            Everyday
            <br />
            Elegance.
          </motion.h1>

          <motion.p
            {...reveal(0.35)}
            className="mt-7 max-w-sm text-sm leading-relaxed
              text-white/90 md:text-base"
          >
            Modern essentials. Timeless expression.
          </motion.p>

          <motion.div
            {...reveal(0.5)}
            className="mt-9 flex flex-col items-start gap-5
              sm:flex-row sm:items-center sm:gap-8"
          >
            <Link
              to="/new-arrivals"
              className="inline-flex min-h-13 items-center
                justify-center border border-white bg-white
                px-7 py-3 text-xs font-semibold uppercase
                tracking-[0.1em] text-charcoal
                transition-colors hover:border-sand hover:bg-sand
                focus-visible:outline-white
                motion-reduce:transition-none"
            >
              Shop New Arrivals
            </Link>

            <Link
              to="/collections"
              className="inline-flex min-h-12 items-center
                gap-3 text-xs font-medium uppercase
                tracking-[0.1em] underline-offset-8
                hover:underline focus-visible:outline-white"
            >
              Explore Collections
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </motion.div>
        </div>
      </Container>

      <div
        aria-hidden="true"
        className="absolute bottom-6 right-5 hidden
          items-center gap-3 lg:right-16 lg:flex"
      >
        <span className="h-px w-12 bg-white/60" />
        <span className="text-[10px] uppercase tracking-[0.2em]">
          The everyday edit
        </span>
      </div>
    </section>
  )
}
