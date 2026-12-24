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

3. Authentication → URL Configuration: set the Site URL to your address and add
   `https://your-domain/**` to the redirect URLs.
4. Authentication → SMTP: connect your own mail server (Resend works). The
   built-in one only sends a few emails per hour and is meant for testing.
5. Set `NEXT_PUBLIC_SITE_URL`, and `ADMIN_EMAILS` to your own email address.
6. Redeploy. The production build creates and updates the tables itself.
7. Sign up with your admin email, open the verification link, and visit `/admin`.

To run the migrations by hand, or to load the sample apps, put `DATABASE_URL` in
`.env.local` and run `npm run db:migrate` (add `-- --with-demo` for the samples).

Optional: verification links only work in the browser that requested them. To
make them work anywhere, use this link in the "Confirm signup" email template:
`{{ .SiteURL }}/api/auth/callback?token_hash={{ .TokenHash }}&type=email`, and in
"Reset password":
`{{ .SiteURL }}/api/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/auth/reset-password`.

Browsers never query the database. Every table has row level security on with no
policies, and the server checks permissions before it reads or writes.

## 2. Dodo Payments (required to take listings)

Every app costs a one-time fee. The first 10 listings cost $9, the next 10 $19,
the next 10 $29, and every one after that $39. The numbers are in
`src/lib/pricing.ts`. Until both keys are set, people can only save drafts.

1. In Dodo **test mode**, create an API key with write access →
   `DODO_PAYMENTS_API_KEY`.
2. Add a webhook to `https://your-domain/api/webhooks/dodo` with the events
   `payment.succeeded`, `payment.failed` and `refund.succeeded`. Its signing
   secret → `DODO_PAYMENTS_WEBHOOK_KEY`.
3. Redeploy and list an app with a test card.
4. After Dodo verifies your business, repeat steps 1 and 2 in live mode and set
   `DODO_PAYMENTS_ENVIRONMENT=live_mode`. Refund your test purchases first:
   paid test orders count as sold listings.

The site creates the product for each price in Dodo by itself. Do not archive
those products or change their prices.

What happens to an order:

- The price is fixed when the payment page opens. People who are paying at the
  same moment can each get the last slots at the lower price.
- Payment sends the app to review. A rejected app can be resubmitted for free;
  refund it in Dodo if you turn it down for good.
- A full refund takes the app off the site and frees its slot. A partial refund
  changes nothing.
- If someone pays twice for one app, admins get a notification to refund it.
- Administrators list apps without paying.
- Launch weeks run from Monday to Sunday, UTC. Makers pick one of the next eight
  weeks. If you approve an app after its week has begun, it moves to the next one.
- In the admin panel you can move an approved app into the running week, for
  example to fill your first launch week.
- `vercel.json` calls `/api/cron/launches` once a day. It stores final results and
  tells makers, winners and followers. Launches start on time without it. Set
  `CRON_SECRET` in Vercel if you want only Vercel to be able to call it.

## 3. Email with Resend

Verify your domain in Resend, then set `RESEND_API_KEY` and
`NOTIFICATION_FROM_EMAIL`. Admins get an email for each submission; submitters
get one when their app is approved, rejected or unpublished.

## 4. Terms, privacy and refunds

Set `LEGAL_BUSINESS_NAME` and `SUPPORT_EMAIL` to show `/terms`, `/privacy` and
`/refunds`. **Read them first**: they are drafts that commit you to things, such
as refunding the fee when you turn an app down. The text is in `src/app/terms`, `privacy` and
`refunds`.

## 5. Sign in with Apple (optional)

Needs a paid Apple Developer account.

1. Register an App ID and a Services ID with Sign in with Apple, and the return
   URL `https://<project>.supabase.co/auth/v1/callback`.
2. Create a Sign in with Apple key (`.p8`).
3. Enter them in Supabase → Authentication → Providers → Apple.
4. Set `NEXT_PUBLIC_APPLE_AUTH_ENABLED=true`.

## Checking a deployment

`/api/health` shows whether the database answers, which services are set up, and
the names of the settings that are still missing.

## Removing the sample apps

`/admin` → Homepage & Demo → Remove all demo data. Or run
`supabase/remove_demo_data.sql`.
