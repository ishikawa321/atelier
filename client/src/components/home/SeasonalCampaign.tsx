import StoreImage from '../ui/StoreImage'
import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import Container from '../ui/Container'

export default function SeasonalCampaign() {
  const reduceMotion = useReducedMotion()

  return (
    <section
      aria-labelledby="seasonal-campaign-title"
      className="relative isolate flex min-h-[560px]
        items-center overflow-hidden bg-charcoal
        text-white md:min-h-[650px]"
    >
      <StoreImage
        src="/images/seasonal-campaign.jpg"
        alt="Woman wearing a beige blouse and trousers on a quiet beach"
        loading="lazy"
        decoding="async"
        className="absolute inset-0 -z-20 h-full w-full
          object-cover object-center"
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-charcoal/30
          bg-linear-to-r from-charcoal/80
          via-charcoal/40 to-transparent"
      />

      <Container className="py-20 md:py-24">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: reduceMotion ? 0 : 0.8 }}
          className="max-w-xl"
        >
          <p className="eyebrow mb-6">THE SEASONAL EDIT</p>

          <h2
            id="seasonal-campaign-title"
            className="font-display text-[clamp(48px,6vw,80px)]
              font-medium leading-none tracking-[-0.025em]"
          >
            Naturally
            <br />
            Timeless.
          </h2>

          <p className="mt-7 max-w-sm text-sm leading-relaxed text-white/90 md:text-base">
            A collection inspired by simplicity, movement,
            and effortless confidence.
          </p>

          <Link
            to="/collections"
            className="mt-9 inline-flex min-h-13 items-center
              justify-center gap-4 border border-white
              bg-white px-7 py-3 text-xs font-semibold
              uppercase tracking-[0.1em] text-charcoal
              transition-colors hover:border-sand hover:bg-sand
              focus-visible:outline-white
              motion-reduce:transition-none"
          >
            Explore the Edit
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </motion.div>
      </Container>
    </section>
  )
}
