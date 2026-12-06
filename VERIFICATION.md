# ATELIER verification — 2026-11-16

## Update — 2026-12-06

- Frontend production build and ESLint passed; 12 frontend tests passed.
- Backend build and all 7 tests passed against local PostgreSQL, including Chromium browser coverage.
- Applied commerce-feature/newsletter-link migrations and regenerated Prisma. Seeded the three original journal articles without overwriting edits.
- New integration coverage includes voucher validation/totals; duplicate COD checkout; COD delivery/returns/refunds; guest ownership and one-use access links; safe tracking URLs; verified-purchase reviews; concurrent PayMongo sessions; invalid wallet signatures/amounts; pending-refund reconciliation and stock restoration once; Stripe discounted totals/refund replay; campaign authorization/deduplication; stable unsubscribe links; support replies; journal draft/publish; collection membership; report authorization; password session invalidation; one-use email changes; and account anonymization.
- Chromium exercised product add-to-bag, guest COD checkout, order details, admin reports, tracking submission, content, account settings, and product reviews. Account/product pages passed 390px overflow checks; no page errors were observed.
- Inspected `artifacts/account-mobile.png` and `artifacts/admin-content.png`.
- Actual Stripe/PayMongo sandbox purchases, provider-delivered notifications/refunds, and Resend delivery remain unverified. API tests simulate provider HTTP transports. No live payment, production deployment, real shipment, or real campaign was performed. Courier tracking is manual, as requested.
- Configuration and workflows are documented in `server/PAYMENTS.md` and `server/.env.example`.

## Account and catalog UI redesign

- Signed-in Account now uses a responsive sidebar with Personal details, Addresses, and Sign-in & security views. Profile details, order/wishlist links, address cards, empty states, and inline address editing replace the long form page. Google/password/email settings expand on demand; account removal is separate.
- Shop and New Arrivals now use department tabs, a compact search/sort toolbar, collapsible category/size/color/price filters, removable selection chips, and product-first spacing.
- Frontend build, lint, and all 12 tests pass. Backend/browser suite: all 10 tests pass.
- Browser checks cover profile saving, address create/edit/remove, connected-Google security rendering, catalog department/size filtering, sort order, search/empty/reset states, filters after reload, and desktop/390px layouts. Screenshots inspected for account profile/security and catalog default/expanded-filter states. No browser page errors or mobile horizontal overflow were observed.
- Local screenshots are saved under `artifacts/account-*-desktop.png`, `artifacts/account-*-mobile.png`, `artifacts/shop-*.png`, `artifacts/new-arrivals-*.png`, and `artifacts/catalog-filters-*.png`.

## Google auth and account design update

- Added Google signup/login through Supabase Auth and an explicit linking flow for existing customers. Applied the local Google-auth migration and regenerated Prisma.
- Security integration tests simulate Supabase Auth and cover server-side identity checks, one-time PKCE/callback consumption, missing/expired browser flow, invalid origin, cancellation, provider errors, verified-email requirements, returning accounts, email collision protection, explicit linking, recent Google authentication for security changes, and adding a password to a Google account.
- Chromium covers the new sign-in/signup/recovery screens, Google redirect/cancellation handling, password visibility, confirmation mismatch, successful email registration/login, and 390px overflow checks. Screenshots: `artifacts/signin-desktop.png`, `artifacts/signup-desktop.png`, `artifacts/signin-mobile.png`, and `artifacts/signup-mobile.png`.
- Initial Google verification used simulated provider responses. The active project was subsequently corrected to `irgbajayqgsruibmjtbp`; Google is enabled, the exact local callback is saved in Supabase, and the publishable key is configured locally. The real application start endpoint returns HTTP 200 and Supabase redirects HTTP 302 to `accounts.google.com` with the matching Supabase callback. User consent and the final Google sign-in remain unverified. Production callback setup requires the deployed website URL.
- Full checks pass: 9 backend/browser tests and 12 frontend tests; both production builds and frontend lint pass.
- Setup steps, exact callback URLs, and required environment names are in the root README.

The notes below preserve the earlier verification record from 2026-11-16; the browser limitation in that record is resolved by the checks above.

## Passed

- Frontend: `npm run build` and `npm run lint` (exit 0).
- Backend: `npm run build` (exit 0).
- Frontend: `node --test --test-isolation=none tests/*.test.mjs` — 11 passed, 0 failed.
- Backend: same test command — 5 passed, 0 failed against local PostgreSQL.
- Local storefront, API health and shipping endpoints returned HTTP 200; shipping reports `test: true` and `paymentsReady: true`. This is configuration readiness, not provider verification.
- Tests cover product loading, empty/error/stale states, cart quantity limits and stock changes, account sessions and password reset, admin authorization, image uploads, checkout totals and concurrent duplicate prevention, signed payment notifications, replay handling, cancellation and stock release, contact validation and subscription deduplication.
- All 42 responsive image variants exist. The 14 images at 960px total 1,663,644 bytes versus 26,234,617 bytes for originals (93.7% smaller); this is an asset-size comparison, not measured page transfer.
- Build emits separate route chunks. Entry JS: 357.17 kB (109.51 kB gzip); homepage chunk: 202.47 kB (67.82 kB gzip). Other shared chunks also load as needed.

## Fixed and rerun

Newsletter form failed `react-hooks/refs` lint because its submit callback was passed through a function during render. Deferred creation of that handler to the submit event. Frontend lint, build, and all frontend tests then passed. Added two regression tests for catalog states and responsive assets.

## Blocked / not established

- Playwright, @playwright/test, and playwright-core were unavailable in the project; no installation was found in the inspected local plugin/npm locations. Installation failed with ENOTCACHED in offline mode and ECONNREFUSED through the environment proxy on an online attempt. No dependency was added.
- Mobile viewport layout, touch navigation, real keyboard focus/trapping, rendered image quality, and full browser interactions remain untested. Static rendering checks do not establish these behaviors.
- Real Stripe sandbox Checkout and Stripe-delivered webhooks were not exercised. Automated payment tests use a simulated Stripe transport with PostgreSQL. No live payment was attempted.
- Default/offline `npm audit --json` returned zero vulnerabilities in both projects. Fresh online audits for both projects failed with ECONNREFUSED 127.0.0.1:9; current dependency security is not verified by those offline results.

When package-registry access is available, install Playwright, run viewport/keyboard/cart browser checks, complete a Stripe sandbox test transaction with the listener running, and rerun online audits before considering verification complete.
