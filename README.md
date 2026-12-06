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

## Google sign-in with Supabase

The account screens support Google signup/login through Supabase Auth project `irgbajayqgsruibmjtbp`. Existing email accounts can explicitly connect Google from Account settings. ATELIER continues to manage its customer/order records and HTTP-only sessions in the existing application database.

1. In Google Cloud / Google Auth Platform, create a Web application OAuth client. Configure the consent screen and the `openid`, email, and profile scopes. Add your local/deployed website origin to its authorized JavaScript origins.
2. Add this authorized Google redirect URI:

   ```text
   https://irgbajayqgsruibmjtbp.supabase.co/auth/v1/callback
   ```

3. In [Supabase Google provider settings](https://supabase.com/dashboard/project/irgbajayqgsruibmjtbp/auth/providers?provider=Google), enable Google and save the Google Client ID and Client Secret there. Google credentials are not placed in the frontend or repository.
4. In Supabase Authentication URL Configuration, allow these exact app callbacks:
   - Local: `http://127.0.0.1:5173/api/accounts/google/callback`
   - Production: `https://YOUR-WEBSITE-DOMAIN/api/accounts/google/callback`
5. Configure the backend environment:

   ```dotenv
   SUPABASE_URL=https://irgbajayqgsruibmjtbp.supabase.co
   SUPABASE_PUBLISHABLE_KEY=your_project_publishable_key
   CLIENT_ORIGIN=http://127.0.0.1:5173
   GOOGLE_AUTH_CALLBACK_URL=http://127.0.0.1:5173/api/accounts/google/callback
   ```

   For Vercel/production, replace both app URLs with the deployed domain. `SUPABASE_ANON_KEY` is supported for older Supabase projects; a service-role key is not needed. Route `/api` to the backend on the same website origin, as the local Vite proxy does.

6. Apply `npm run db:generate` and `npm run db:migrate` from `server` (or use Prisma migrate deploy on a fresh hosted database), restart the API, and reload Account.

The button checks the Google provider's availability. OAuth uses a one-time browser-bound PKCE exchange on the backend; provider tokens are not stored in browser storage. Existing accounts are not merged by email alone. Google-only accounts can set a password or delete their profile after a recent Google sign-in.

Google Cloud provider setup and a real Google consent/login remain required for end-to-end verification. See [Supabase's Google setup guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).

## Vercel deployment

The root `vercel.json` configures two Vercel Services: Vite in `client` and Express in `server`. `/api` requests keep their original path and go to Express; other requests go to the frontend with a React Router fallback. See [Vercel's Services guide](https://vercel.com/kb/guide/vercel-services).

1. Import this repository with Root Directory `./` and the Services application preset. Keep both services together. Refresh the import screen after pulling the latest GitHub commit.
2. Add server environment variables in Vercel before deployment:
   - `DATABASE_URL`: a hosted PostgreSQL connection URL, including the provider's SSL options. For Supabase, use the transaction pooler connection from Connect and its database password. Localhost database credentials cannot work on Vercel.
   - `CLIENT_ORIGIN`: the exact production origin, such as `https://YOUR-PROJECT.vercel.app`, without a trailing slash.
   - `SUPABASE_URL`: `https://irgbajayqgsruibmjtbp.supabase.co`.
   - `SUPABASE_PUBLISHABLE_KEY`: the project's publishable key.
   - `GOOGLE_AUTH_CALLBACK_URL`: `https://YOUR-PROJECT.vercel.app/api/accounts/google/callback`.
   - `PAYMENT_MODE=test`, plus provider credentials from `server/.env.example` for the services you enable.
3. Apply the application schema to the hosted database with `npx prisma migrate deploy --config prisma7.config.ts` from `server`, using that database's connection credentials. Use a direct or session connection for migrations when required by your provider. Existing local products and orders are not automatically copied to the hosted database.
4. Deploy, add the production Google callback to Supabase's redirect allow list, and check `/api/health`, Shop, and Account on the deployed URL.

The Vercel entrypoint exports the Express app without the local server's interval worker. Scheduled payment reconciliation and queued email delivery need a separately scheduled worker before those workflows are production-ready. Admin image uploads currently use local disk and need persistent object storage for Vercel; use externally hosted image URLs in the meantime. Never upload your local `.env` to GitHub.

## Checks

From `client`: `npm run build`, `npm run lint`, and `npm test`.

From `server`: `npm test`. Backend tests require PostgreSQL; the browser test also requires Playwright Chromium (`npx playwright install chromium` from `client`).

See [verification notes](VERIFICATION.md) for coverage and external-provider checks that remain necessary.

Local credentials, installed dependencies, build output, generated Prisma code, uploaded customer files, and local screenshots are excluded from Git.
