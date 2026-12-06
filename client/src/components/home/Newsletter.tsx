import Container from '../ui/Container'
import NewsletterForm from '../forms/NewsletterForm'

export default function Newsletter() {
  return (
    <section
      aria-labelledby="newsletter-title"
      className="section-spacing bg-sand"
    >
      <Container>
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
          <div>
            <p className="eyebrow mb-5">LET’S STAY IN TOUCH</p>

            <h2
              id="newsletter-title"
              className="section-heading max-w-lg"
            >
              A Little Something
              <br />
              for Your Inbox.
            </h2>

            <p className="mt-6 max-w-md text-sm leading-relaxed md:text-base">
              Be the first to discover new collections, exclusive
              releases, and stories from ATELIER.
            </p>
          </div>

          <NewsletterForm />
        </div>
      </Container>
    </section>
  )
}