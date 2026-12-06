# Stripe test payments

The application supports Stripe cards, PayMongo GCash/Maya, and configurable COD. Payments default to test mode. Card/wallet credentials are entered on the hosted provider pages.

## Added store features (2026-12-06)

Run `npm run db:generate`, `npm run db:migrate`, and `npm run db:seed-journal` from server before starting the API. Journal seeding preserves saved edits. See `.env.example` for configuration names; keep existing credentials private.

- `PAYMONGO_SECRET_KEY` and `PAYMONGO_WEBHOOK_SECRET` enable GCash/Maya. Activate both methods in your merchant account and register `/api/payments/paymongo/webhook` for `checkout_session.payment.paid`. The adapter uses PayMongo v2 hosted checkout; Maya's method identifier is `paymaya`.
- `PAYMENT_MODE=test` is the default and rejects live notifications. Live mode requires `PAYMENT_MODE=live`, live merchant keys, and matching webhook secrets. Existing provider sessions do not migrate between modes.
- `ENABLE_COD=true` offers cash on delivery. COD reserves stock immediately and permits customer cancellation before dispatch. Admin marks delivered after collecting payment; this records it as paid.
- `RESEND_API_KEY` and `EMAIL_FROM` enable email through a verified sending domain. The API processes the persistent outbox every minute with retries. Order/payment, tracking, return, support, verification, guest-access, welcome, and campaign emails use this outbox. Admin Reports shows delivery counts and retries failed emails.
- `SHIPPING_METRO`, `SHIPPING_PROVINCIAL`, and `FREE_SHIPPING_THRESHOLD` use centavos. Free shipping uses the subtotal before vouchers; the banner reads the server threshold.

Guest checkout creates a separate session with access only to that guest's orders. Lost sessions can be restored from Account using the checkout email and order reference; the emailed access link is single-use.

Vouchers support percentage/fixed discounts, minimum spend, expiry, and an active switch. Fixed voucher values use centavos. Checkout validates totals and stock on the server.

Paid orders support customer return/cancellation requests. Admin approves/rejects, records receipt of dispatched goods, and submits full original-method refunds. Pending refunds reconcile every minute, restoring stock once after success. Failed refunds can be retried. COD refunds are settled outside the app and recorded afterward.

Account holders can submit/update one review per delivered purchased product. Homepage testimonials remain sample content. Account settings support password changes, verified email changes, and deletion. Password changes end other sessions; verified email changes end all sessions. Deletion requires completed/cancelled orders and anonymizes retained order records.

Newsletter signup queues a welcome email with a reusable unsubscribe link. Campaigns target all subscribers or an explicit subscriber list. Delivery skips campaigns for unsubscribed recipients.

New admin tabs cover Returns, Vouchers, Reports, Campaigns, and Content. Orders support manual courier tracking and HTTPS tracking links; Messages supports email replies and open/resolved status. Content supports journal drafts/publishing and collection membership/order. Reports includes paid revenue (shipping included, refunded orders excluded), discounts, order statuses, top products, low inventory, and email delivery.

Run `npm test` from server for API and Chromium browser checks (requires PostgreSQL and Playwright Chromium). From client, run `npm run build`, `npm run lint`, and `npm test`. Tests use temporary fixtures and simulated provider transports, clean their email jobs, and do not start the email worker. Complete actual sandbox purchases, signed webhooks, refunds, and email delivery with your own accounts before using live mode.

Provider references: [Stripe refunds](https://docs.stripe.com/api/refunds/create), [PayMongo Hosted Checkout](https://docs.paymongo.com/docs/payment-channels-hosted-checkout), [webhook signatures](https://docs.paymongo.com/docs/developer-tools-webhook-setup-management), [PayMongo refunds](https://docs.paymongo.com/docs/payment-acceptance-refunds), [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys).

## Local setup

1. Add these values to `server/.env` using your Stripe sandbox/test account:

   ```dotenv
   STRIPE_SECRET_KEY=sk_test_your_key
   STRIPE_WEBHOOK_SECRET=whsec_your_listener_secret
   CLIENT_ORIGIN=http://127.0.0.1:5173
   ```

2. Authenticate the Stripe CLI, then run:

   ```sh
   stripe listen --events checkout.session.completed,checkout.session.expired,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed --forward-to http://127.0.0.1:5000/api/payments/webhook
   ```

3. Copy the listener's signing secret into `STRIPE_WEBHOOK_SECRET`, restart the API with `npm run dev` from `server`, and start the client from `client` with `npm run dev`.
4. Register or log in, add an in-stock product, enter delivery details, review the server total, and continue to Stripe Checkout.

For a hosted test environment, register the HTTPS `/api/payments/webhook` URL in Stripe Workbench using snapshot events and API version `2025-02-24.acacia`. Use that endpoint's signing secret instead of the local listener secret. Keep keys on the server.

## Exercise the flows

- Success: use test card `4242 4242 4242 4242`, a future expiry and any three-digit CVC. The order is confirmed only after a verified provider response or signed notification matches its session, order ID, amount, and currency.
- Decline: use the decline card from Stripe's testing guide. Hosted Checkout displays the error and permits another attempt. A decline does not automatically cancel the open order or release its reservation.
- Return without paying: use Checkout's back/cancel link. The order remains pending so payment can be resumed. Choose **Cancel unpaid order** to expire the provider session and release stock.
- Expiry or asynchronous failure: the signed event cancels the unpaid order and releases stock once. Duplicate notifications do not repeat inventory or cart changes.
- A success URL alone never marks an order paid. Provider/network failures retain the order for retry through order history.

The API retries pending payment reconciliation every minute. Do not manually release inventory while the provider's payment state is unknown.

## Automated checks

From `server`:

```sh
npm run build
node --test --test-isolation=none tests/checkout.test.mjs
```

These tests use PostgreSQL with temporary records and a simulated Stripe transport. They cover concurrent checkout, totals, stock reservations, signatures, malformed notifications, replay protection, success, failure, expiry, and explicit cancellation. They do not replace an end-to-end Stripe sandbox checkout with your credentials.

References: [Stripe Checkout API](https://docs.stripe.com/api/checkout/sessions/create?api-version=2025-02-24.acacia), [webhook setup](https://docs.stripe.com/webhooks), [test cards](https://docs.stripe.com/testing).
