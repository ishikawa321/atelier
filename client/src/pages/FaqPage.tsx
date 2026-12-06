import { Link } from 'react-router-dom'
import { ArrowUpRight, Plus } from 'lucide-react'
import Container from '../components/ui/Container'

const faqGroups = [
  {
    title: 'About ATELIER.',
    questions: [
      {
        question: 'Is ATELIER. a real store?',
        answer:
          'ATELIER. is a fictional fashion brand created for a developer portfolio. Products, prices, reviews, and service promises are demonstration content.',
      },
      {
        question: 'Can I place an order or make a payment?',
        answer:
          'You can use an account or guest checkout, review delivery costs, apply a valid voucher, and place orders using configured card, GCash, Maya, or COD methods. Payment is confirmed by verified provider notifications. No real goods are shipped; use test cards only.',
      },
    ],
  },
  {
    title: 'Products & Styling',
    questions: [
      {
        question: 'How can I find a particular product?',
        answer:
          'Open the Shop page to search by product name or description. You can also filter by department, category, size, color, and price. Use Reset filters to start again.',
      },
      {
        question: 'Does the photograph change when I select a color?',
        answer:
          'Product pages show all uploaded photos with thumbnails and a zoom viewer. Photos are shared across color selections, so choosing a color does not change the image. Sizes, colors, and available quantities come from the catalog; your selected variant is saved in your bag.',
      },
      {
        question: 'Are the best-seller labels and reviews based on purchases?',
        answer:
          'Homepage testimonials are fictional samples. Product-page reviews are submitted by account holders after delivery of a purchased item. Best-seller labels remain curated, while the admin dashboard reports actual recorded orders.',
      },
    ],
  },
  {
    title: 'Your Bag & Wishlist',
    questions: [
      {
        question: 'How do I save a product?',
        answer:
          'Select the heart on a product card or details page. A filled heart means the product is saved. Open Wishlist from the header or mobile menu to see your saved pieces.',
      },
      {
        question: 'Will my bag and wishlist remain after refreshing?',
        answer:
          'Guest selections are saved in this browser. Log in to sync your bag and wishlist with your account across devices. Guest selections are merged when you log in.',
      },
      {
        question: 'Why can’t I add more of a product?',
        answer:
          'Available stock comes from the database. You cannot add more than the available quantity, including what is already in your bag. Sold-out selections are marked, and existing bag quantities exceeding stock must be reduced before checkout.',
      },
      {
        question: 'How do I remove something from my bag?',
        answer:
          'Open the shopping bag and select Remove beside the item. You can also adjust its quantity using the plus and minus controls.',
      },
    ],
  },
  {
    title: 'Accounts & Delivery',
    questions: [
      { question: 'How do I manage my account and addresses?', answer: 'Register or log in from Account. You can edit your profile, change your password, verify or change your email, delete your account, and manage saved Philippine delivery addresses. Select a saved address at checkout, or enter a new one for that order.' },
      { question: 'What if I forget my password?', answer: 'Choose Forgot password on the Account page. When reset email delivery is configured, you receive a single-use link valid for 30 minutes. Resetting your password ends existing sessions. If email delivery is unavailable, contact support.' },
      { question: 'How is shipping calculated?', answer: 'The Shipping page shows the current Metro Manila / NCR rate, provincial rate, and free-shipping threshold. Checkout calculates shipping from your province and product subtotal, and shows the final total before payment. This portfolio does not dispatch physical goods.' },
    ],
  },
  {
    title: 'Checkout & Test Payments',
    questions: [
      { question: 'When are prices and stock checked?', answer: 'Review order checks current prices, shipping, and stock on the server. They are checked again when the order is created. Adding items to your bag does not reserve them; creating an unpaid order does.' },
      { question: 'What happens if payment fails or I leave Checkout?', answer: 'Stripe displays card declines and lets you retry. Returning without payment keeps the order pending; use Order history to resume payment or cancel the unpaid order. Confirmed cancellation, expiry, or final payment failure releases reserved stock.' },
      { question: 'How do I know my order is confirmed?', answer: 'The order page shows confirmation only after the server verifies payment with the provider. It updates automatically while you wait. A success redirect alone is not payment confirmation. If the status stays pending, contact support with your order reference.' },
      { question: 'Can I return or cancel an order?', answer: 'Cancel unpaid orders from Order history, or cancel COD orders before dispatch. For paid orders, submit a return or cancellation request from the order page. The administrator reviews the request, records returned goods when applicable, and issues the refund. Follow its status on the order page.' },
    ],
  },
  {
    title: 'Newsletter',
    questions: [
      {
        question: 'Does the newsletter form subscribe me?',
        answer:
          'Yes. With your consent, the form saves your email as a newsletter subscription. Repeating the same signup does not create another subscription. A welcome email is queued and administrators can send campaigns when email delivery is configured. Use the unsubscribe link in a newsletter to stop receiving campaigns.',
      },
    ],
  },
]

export default function FaqPage() {
  return (
    <main className="section-spacing">
      <Container>
        <header className="mx-auto max-w-2xl text-center">
          <p className="eyebrow mb-4">CUSTOMER CARE</p>

          <h1 className="section-heading">
            A Few Helpful Answers.
          </h1>

          <p className="mt-5 text-sm leading-relaxed text-muted md:text-base">
            Find your way around the ATELIER. portfolio demo.
          </p>
        </header>

        <div className="mx-auto mt-12 max-w-3xl space-y-12">
          {faqGroups.map((group) => (
            <section key={group.title}>
              <h2 className="mb-5 font-display text-3xl font-medium">
                {group.title}
              </h2>

              <div className="border-t border-border">
                {group.questions.map((item) => (
                  <details
                    key={item.question}
                    className="group border-b border-border"
                  >
                    <summary
                      className="flex min-h-16 cursor-pointer
                        list-none items-center justify-between
                        gap-5 py-5 text-sm font-medium
                        [&::-webkit-details-marker]:hidden"
                    >
                      {item.question}

                      <Plus
                        size={18}
                        aria-hidden="true"
                        className="shrink-0 transition-transform
                          group-open:rotate-45
                          motion-reduce:transition-none"
                      />
                    </summary>

                    <p className="max-w-2xl pb-6 pr-6 text-sm leading-relaxed text-muted">
                      {item.answer}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mx-auto mt-14 max-w-3xl bg-sand px-6 py-10 text-center">
          <h2 className="font-display text-3xl">
            Ready to explore?
          </h2>

          <Link
            to="/shop"
            className="mt-6 inline-flex min-h-12 items-center
              justify-center gap-3 bg-charcoal px-7 py-3
              text-xs font-semibold uppercase tracking-[0.1em]
              text-white hover:bg-charcoal/90"
          >
            Discover the Collection
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </Container>
    </main>
  )
}
