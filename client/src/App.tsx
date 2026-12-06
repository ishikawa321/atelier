const UnsubscribePage = lazy(() => import('./pages/UnsubscribePage'))
const AccountPage = lazy(() => import('./pages/AccountPage'))
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'))
const OrdersPage = lazy(() => import('./pages/OrdersPage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))
const SupportPage = lazy(() => import('./pages/SupportPage'))
import { lazy, Suspense, useEffect } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router-dom'
import Container from './components/ui/Container'
import AnnouncementBar from './components/layout/AnnouncementBar'
import Header from './components/layout/Header'
import Footer from './components/layout/Footer'
import Journal from './components/home/Journal'
const HomePage = lazy(() => import('./pages/HomePage'))
const WishlistPage = lazy(() => import('./pages/WishlistPage'))
const CartPage = lazy(() => import('./pages/CartPage'))
const JournalArticlePage = lazy(() => import('./pages/JournalArticlePage'))
const ShopPage = lazy(() => import('./pages/ShopPage'))
const ProductDetailsPage = lazy(() => import('./pages/ProductDetailsPage'))
const CollectionsPage = lazy(() => import('./pages/CollectionsPage'))
const AboutPage = lazy(() => import('./pages/AboutPage'))
const FaqPage = lazy(() => import('./pages/FaqPage'))
const SizeGuidePage = lazy(() => import('./pages/SizeGuidePage'))


function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant',
    })
  }, [pathname])

  return null
}

function NotFoundPage() {
  return (
    <main className="section-spacing min-h-[60svh]">
      <Container>
        <p className="eyebrow mb-5">404 / PAGE NOT FOUND</p>

        <h1 className="section-heading">
          A little off the beaten path.
        </h1>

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

export default function App() {
  return (
    <>
      <ScrollToTop />

      <a
        href="#page-content"
        className="sr-only focus:not-sr-only focus:fixed
          focus:left-4 focus:top-4 focus:z-50
          focus:bg-charcoal focus:px-5 focus:py-3 focus:text-white"
      >
        Skip to content
      </a>

      <AnnouncementBar />
      <Header />

      <div id="page-content" tabIndex={-1} className="scroll-mt-24">
        <Suspense fallback={<main className="section-spacing min-h-[60svh]"><Container><p role="status">Loading page...</p></Container></main>}><Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/faqs" element={<FaqPage />} />
          <Route path="/size-guide" element={<SizeGuidePage />} />
          <Route path="/shop" element={<ShopPage />} />

          <Route
            path="/products/:slug"
            element={<ProductDetailsPage />}
          />

          <Route
            path="/new-arrivals"
            element={<ShopPage title="New Arrivals" newArrivalsOnly />}
          />

          <Route
            path="/search"
            element={<ShopPage title="Find Your Next Essential" />}
          />

          <Route
            path="/collections"
            element={<CollectionsPage />}
          />

          <Route
            path="/collections/:slug"
            element={<CollectionsPage />}
          />

          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/cart" element={<CartPage />} />

          <Route
            path="/journal"
            element={
              <main>
                <h1 className="sr-only">The ATELIER. Journal</h1>
                <Journal />
              </main>
            }
          />

          <Route
            path="/journal/:slug"
            element={<JournalArticlePage />}
          />

          <Route path="/unsubscribe" element={<UnsubscribePage />} /><Route path="/account" element={<AccountPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/:id" element={<OrdersPage />} />
          <Route path="/admin" element={<AdminPage />} />
          {['contact','shipping','returns','privacy','terms'].map((path) => <Route key={path} path={`/${path}`} element={<SupportPage />} />)}

          <Route path="*" element={<NotFoundPage />} />
        </Routes></Suspense>
      </div>

      <Footer />
    </>
  )
}
