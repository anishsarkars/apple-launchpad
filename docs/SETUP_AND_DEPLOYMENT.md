# Going live

Until Supabase is connected, a Vercel deployment runs as a demo: the database is
in memory, so accounts and listings disappear, and image uploads are off.

Add every value below in Vercel → Project → Settings → Environment Variables,
then redeploy. Values starting with `NEXT_PUBLIC_` are built into the site, so
they only change with a new deployment.

## 1. Supabase (required)

Holds the database, accounts and images.

1. Create a project at supabase.com and keep the database password.
2. Copy these values:

   | Variable | Where in Supabase |
   | :--- | :--- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → API |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | API Keys: the publishable (or legacy anon) key |
   | `SUPABASE_SERVICE_ROLE_KEY` | API Keys: the secret (or legacy service_role) key |
   | `DATABASE_URL` | Connect → Transaction pooler, with your password filled in |

3. Create the tables. Either put `DATABASE_URL` in `.env.local` and run

   ```bash
   npm run db:migrate
   ```

   or paste each file of `supabase/migrations/` into the SQL Editor, in order.
   Pick one way and stay with it: the command only knows about files it applied.
   Add `-- --with-demo` to the command to load the sample apps too.
4. Authentication → URL Configuration: set the Site URL to your address and add
   `https://your-domain/**` to the redirect URLs.
5. Authentication → SMTP: connect your own mail server (Resend works). The
   built-in one only sends a few emails per hour and is meant for testing.
6. Set `NEXT_PUBLIC_SITE_URL`, and `ADMIN_EMAILS` to your own email address.
7. Delete `DATABASE_PROVIDER` in Vercel. While it is `local`, Supabase is ignored.
8. Redeploy, sign up with your admin email, open the verification link, and visit
   `/admin`.

Optional: verification links only work in the browser that requested them. To
make them work anywhere, use this link in the "Confirm signup" email template:
`{{ .SiteURL }}/api/auth/callback?token_hash={{ .TokenHash }}&type=email`, and in
"Reset password":
`{{ .SiteURL }}/api/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/auth/reset-password`.

Browsers never query the database. Every table has row level security on with no
policies, and the server checks permissions before it reads or writes.

## 2. Dodo Payments (for paid promotions)

Listing is free. Owners of a published app can pay to appear first in Featured,
labelled "Promoted". The feature is hidden until it is configured.

1. In Dodo **test mode**, create two one-time products: a 7-day and a 30-day
   promotion. You choose the prices; the site shows whatever Dodo has.
2. Set `DODO_PRODUCT_PROMOTE_7_DAYS` and `DODO_PRODUCT_PROMOTE_30_DAYS` to the
   product ids. One is enough if you only want one option.
3. Create an API key → `DODO_PAYMENTS_API_KEY`.
4. Add a webhook to `https://your-domain/api/webhooks/dodo` with the events
   `payment.succeeded`, `payment.failed` and `refund.succeeded`. Its signing
   secret → `DODO_PAYMENTS_WEBHOOK_KEY`.
5. Buy a promotion with a test card.
6. After Dodo verifies your business, repeat steps 1–4 in live mode and set
   `DODO_PAYMENTS_ENVIRONMENT=live_mode`.

A full refund in Dodo ends the promotion. A partial refund does not.

## 3. Email with Resend

Verify your domain in Resend, then set `RESEND_API_KEY` and
`NOTIFICATION_FROM_EMAIL`. Admins get an email for each submission; submitters
get one when their app is approved, rejected or unpublished.

## 4. Terms, privacy and refunds

Set `LEGAL_BUSINESS_NAME` and `SUPPORT_EMAIL` to show `/terms`, `/privacy` and
`/refunds`. **Read them first**: they are drafts that commit you to things, such
as refunds within 24 hours. The text is in `src/app/terms`, `privacy` and
`refunds`.

## 5. Sign in with Apple (optional)

Needs a paid Apple Developer account.

1. Register an App ID and a Services ID with Sign in with Apple, and the return
   URL `https://<project>.supabase.co/auth/v1/callback`.
2. Create a Sign in with Apple key (`.p8`).
3. Enter them in Supabase → Authentication → Providers → Apple.
4. Set `NEXT_PUBLIC_APPLE_AUTH_ENABLED=true`.

## Checking a deployment

`/api/health` shows whether the database answers and which services are set up.

## Removing the sample apps

`/admin` → Homepage & Demo → Remove all demo data. Or run
`supabase/remove_demo_data.sql`.
