import { Link } from 'react-router-dom'
import Container from '../components/ui/Container'

type ComingSoonPageProps = {
  title: string
}

export default function ComingSoonPage({
  title,
}: ComingSoonPageProps) {
  return (
    <main className="section-spacing min-h-svh">
      <Container>
        <p className="eyebrow mb-5">ATELIER. / PORTFOLIO DEMO</p>

        <h1 className="section-heading">{title}</h1>

        <p className="mt-5 max-w-lg text-muted">
          This page is under construction as we build the ATELIER.
          experience.
        </p>

        <Link
          to="/"
          className="mt-8 inline-flex min-h-12 items-center
            text-sm underline underline-offset-4"
        >
          Return to homepage
        </Link>
      </Container>
    </main>
  )
}