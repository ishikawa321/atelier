import StoreImage from '../ui/StoreImage'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import Container from '../ui/Container'
import SectionHeading from '../ui/SectionHeading'
import { useJournal } from '../../lib/useJournal'

export default function Journal() {
  const journal = useJournal()
  const journalArticles = journal.data ?? []
  return (
    <section
      id="journal"
      aria-label="The Journal"
      className="section-spacing scroll-mt-24 border-t
        border-border bg-ivory"
    >
      <Container>
        <SectionHeading
          eyebrow="A CONSIDERED PERSPECTIVE"
          title="The Journal"
          subtitle="Stories on style, simplicity, and modern living."
          align="center"
        />

        {journal.isPending && <p role="status" className="mt-8 text-center">Loading stories...</p>}
        {journal.isError && <p role="alert" className="mt-8 text-center">Stories could not be loaded. Please refresh to retry.</p>}
        {journal.isSuccess && !journalArticles.length && <p className="mt-8 text-center">New stories are on the way.</p>}
        <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-6 lg:mt-14">
          {journalArticles.map((article) => (
            <article key={article.slug}>
              <Link
                to={`/journal/${article.slug}`}
                className="group block"
              >
                <div className="aspect-[4/3] overflow-hidden bg-sand">
                  <StoreImage
                    src={article.image}
                    alt={article.imageAlt}
                    width={800}
                    height={600}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover
                      transition-transform duration-700
                      group-hover:scale-105
                      group-focus-visible:scale-105
                      motion-reduce:transform-none
                      motion-reduce:transition-none"
                  />
                </div>

                <p className="eyebrow mt-6 text-muted">
                  {article.category}
                </p>

                <h3 className="mt-3 font-display text-3xl font-medium leading-tight">
                  {article.title}
                </h3>

                <p className="mt-4 text-sm leading-relaxed text-muted">
                  {article.excerpt}
                </p>

                <span
                  className="mt-5 inline-flex min-h-11
                    items-center gap-3 text-[11px] font-semibold
                    uppercase tracking-[0.1em]
                    underline-offset-8 group-hover:underline
                    group-focus-visible:underline"
                >
                  Read More
                  <ArrowUpRight size={17} aria-hidden="true" />
                </span>
              </Link>
            </article>
          ))}
        </div>

        <p className="mt-8 text-center text-xs text-muted">
          Sample editorial content for the ATELIER. portfolio.
        </p>
      </Container>
    </section>
  )
}
