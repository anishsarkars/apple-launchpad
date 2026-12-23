# Setup, Supabase Migration & Deployment Guide

## 1. Environment Variables (`.env.local`)

Copy `.env.example` to `.env.local` and configure:

### Required in All Environments
- `NEXT_PUBLIC_SITE_URL`: Canonical origin (e.g. `https://launchpad.example.com`).
- `SESSION_SECRET`: 64-character hex secret (`openssl rand -hex 32`).

### Required for Supabase PostgreSQL + Auth + Storage
- `DATABASE_PROVIDER=supabase`
- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Public anon key.
- `SUPABASE_SERVICE_ROLE_KEY`: Server-only service role key (never expose to client).

### Required for Sign in with Apple
- `NEXT_PUBLIC_APPLE_AUTH_ENABLED=true`
- In Apple Developer Portal:
  1. Register an **App ID** and a **Services ID** (e.g. `com.yourdomain.launchpad.web`).
  2. Enable **Sign in with Apple** on the Services ID and add `https://<your-supabase-ref>.supabase.co/auth/v1/callback` as the Return URL.
  3. Create a **Sign in with Apple Key** (`.p8`) and note your **Team ID** and **Key ID**.
- In Supabase Dashboard → **Authentication → Providers → Apple**, enter your Services ID, Team ID, Key ID, and private key.

### Required for Outbound Password Recovery Email
- `RESEND_API_KEY`: Resend API key (or rely on Supabase Auth built-in SMTP).
- `NOTIFICATION_FROM_EMAIL`: Verified sender email address.

---

## 2. Database Migrations

### Local SQLite
- Migrations live in `db/migrations/0001_init.sql` and run automatically on server boot.

### Supabase PostgreSQL
Run the SQL files in order inside the Supabase SQL Editor (or via `supabase db push`):
1. `supabase/migrations/0001_initial_schema.sql` (16 tables, foreign keys, indexes, unique constraints, triggers, `handle_new_auth_user`)
2. `supabase/migrations/0002_rls_and_storage.sql` (Row Level Security policies + `app-assets` storage bucket)
3. *(Optional)* `supabase/seed.sql` (16 categories, tags, and demo Apple ecosystem entries)

---

## 3. Removing Demo Content Before Production Launch

Every seeded demo app, developer, and collection is flagged with `is_demo = true` (or `1`).

- **Via Admin Dashboard**: Sign in as an admin, open `/admin` → **Homepage & Demo** → **Remove all demo data**.
- **Via SQL (Supabase)**: Run `supabase/remove_demo_data.sql`.

Real user accounts, custom categories, and non-demo app submissions remain untouched.

---

## 4. Verification & Build Commands

```bash
npm run lint
npm run build
npm run start
```
