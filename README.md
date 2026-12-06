# ATELIER.

A fashion storefront built with React, TypeScript, Vite, Express, Prisma, and PostgreSQL.

Features include product search and filters, cart and wishlist, customer accounts, guest checkout, vouchers, Stripe card payments, PayMongo GCash/Maya integration, configurable COD, manual courier tracking, returns/refunds, reviews, email notifications, newsletter campaigns, and administration tools.

## Run locally

Requirements: Node.js, npm, and PostgreSQL.

1. Install dependencies with `npm install` in both `client` and `server`.
2. Copy `server/.env.example` to `server/.env` and enter your local database settings. Create the PostgreSQL database named in those settings.
3. From `server`, run:

   ```sh
   npm run db:generate
   npx prisma migrate deploy --config prisma7.config.ts
   npx tsx prisma/seed.ts
   npx tsx prisma/seed-storefront.ts
   npm run db:seed-journal
   npm run dev
   ```

4. In a second terminal, run `npm run dev` from `client`.
5. Open http://127.0.0.1:5173. The API runs at http://127.0.0.1:5000.

Payments default to test mode. Configure your own provider keys and webhook secrets to use hosted payments. Set `ENABLE_COD=true` to offer cash on delivery. Email requires Resend credentials and a verified sending address. See [provider setup and workflows](server/PAYMENTS.md).

## Checks

From `client`: `npm run build`, `npm run lint`, and `npm test`.

From `server`: `npm test`. Backend tests require PostgreSQL; the browser test also requires Playwright Chromium (`npx playwright install chromium` from `client`).

See [verification notes](VERIFICATION.md) for coverage and external-provider checks that remain necessary.

Local credentials, installed dependencies, build output, generated Prisma code, uploaded customer files, and local screenshots are excluded from Git.
