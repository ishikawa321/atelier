import StoreImage from '../ui/StoreImage'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import Container from '../ui/Container'
import SectionHeading from '../ui/SectionHeading'
import { featuredCategories } from '../../data/categories'

export default function FeaturedCategories() {
  return (
    <section
      id="featured-categories"
      aria-label="Featured categories"
      className="section-spacing scroll-mt-24 bg-ivory"
    >
      <Container>
        <SectionHeading
          eyebrow="THE ATELIER. WARDROBE"
          title="Curated for You"
          subtitle="Discover pieces designed for every expression of style."
          align="center"
        />

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:mt-14 lg:grid-cols-3">
          {featuredCategories.map((category) => (
            <Link
              key={category.id}
              to={category.href}
              aria-label={`Explore ${category.name}`}
              className="group relative isolate block
                aspect-[3/4] overflow-hidden rounded-[2px]
                bg-sand focus-visible:outline-charcoal"
            >
              <StoreImage
                src={category.image}
                alt={category.imageAlt}
                width={900}
                height={1200}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 -z-20 h-full w-full
                  object-cover transition-transform duration-700
                  group-hover:scale-105
                  group-focus-visible:scale-105
                  motion-reduce:transform-none
                  motion-reduce:transition-none"
              />

              <div
                aria-hidden="true"
                className="absolute inset-0 -z-10 bg-linear-to-t
                  from-charcoal/90 via-charcoal/10 to-transparent"
              />

              <div
                className="absolute inset-x-0 bottom-0 p-7
                  text-white transition-transform duration-300
                  group-hover:-translate-y-1
                  group-focus-visible:-translate-y-1
                  motion-reduce:transform-none
                  motion-reduce:transition-none"
              >
                <h3 className="font-display text-4xl font-medium lg:text-5xl">
                  {category.name}
                </h3>

                <div
                  className="mt-4 flex items-center justify-between
                    border-t border-white/40 pt-4"
                >
                  <span className="text-[11px] font-medium uppercase tracking-[0.12em]">
                    Explore Collection
                  </span>

                  <ArrowUpRight
                    size={20}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  )
}
