import StoreImage from '../components/ui/StoreImage'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import Container from '../components/ui/Container'
import { useJournal } from '../lib/useJournal'

export default function JournalArticlePage() {
  const { slug } = useParams()
  const journal = useJournal()
  const journalArticles = journal.data ?? []
  if (journal.isPending) return <main className="section-spacing"><Container><p role="status">Loading journal?</p></Container></main>
  if (journal.isError) return <main className="section-spacing"><Container><p role="alert">Could not load this story.</p></Container></main>

  const article = journalArticles.find(
    (entry) => entry.slug === slug,
  )

  if (!article) {
    return (
      <main className="section-spacing min-h-[60svh]">
        <Container>
          <p className="eyebrow mb-4">THE JOURNAL</p>
          <h1 className="section-heading">Story not found.</h1>

          <Link
            to="/"
            className="mt-6 inline-flex min-h-11 items-center
              text-sm underline underline-offset-4"
          >
            Return to homepage
          </Link>
        </Container>
      </main>
    )
  }

  const otherArticles = journalArticles.filter(
    (entry) => entry.slug !== article.slug,
  )

  return (
    <main>
      <article>
        <header className="px-5 pb-10 pt-16 text-center md:pb-14 md:pt-24">
          <p className="eyebrow">{article.category}</p>

          <h1
            className="mx-auto mt-5 max-w-4xl font-display
              text-[clamp(40px,5vw,68px)] font-medium
              leading-[1.05] tracking-[-0.02em]"
          >
            {article.title}
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-sm text-muted md:text-base">
            {article.excerpt}
          </p>

          <p className="mt-5 text-xs text-muted">
            ATELIER. Editorial · Portfolio sample
          </p>
        </header>

        <Container>
          <div className="mx-auto max-w-5xl overflow-hidden bg-sand">
            <StoreImage
              src={article.image}
              alt={article.imageAlt}
              width={1200}
              height={800}
              className="aspect-[3/2] w-full object-cover"
            />
          </div>

          <div className="mx-auto max-w-2xl py-12 md:py-16">
            <div className="space-y-6 text-base leading-relaxed">
              {article.paragraphs.map((paragraph, index) => (
                <p key={`${article.slug}-${index}`}>
                  {paragraph}
                </p>
              ))}
            </div>

            <Link
              to="/"
              className="mt-10 inline-flex min-h-11 items-center
                gap-3 text-xs font-semibold uppercase
                tracking-[0.1em] underline-offset-8 hover:underline"
            >
              <ArrowLeft size={17} aria-hidden="true" />
              Back to ATELIER.
            </Link>
          </div>
        </Container>
      </article>

      <section
        aria-labelledby="more-stories-title"
        className="border-t border-border bg-sand py-12 md:py-16"
      >
        <Container>
          <h2 id="more-stories-title" className="section-heading">
            Continue Reading
          </h2>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {otherArticles.map((otherArticle) => (
              <Link
                key={otherArticle.slug}
                to={`/journal/${otherArticle.slug}`}
                className="border border-border bg-ivory p-6
                  transition-colors hover:bg-white
                  motion-reduce:transition-none"
              >
                <p className="eyebrow text-muted">
                  {otherArticle.category}
                </p>

                <h3 className="mt-3 font-display text-3xl leading-tight">
                  {otherArticle.title}
                </h3>
              </Link>
            ))}
          </div>
        </Container>
      </section>
    </main>
  )
}
