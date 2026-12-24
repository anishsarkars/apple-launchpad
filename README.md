# Launchpad

A weekly launch board and paid directory of Mac and iOS apps. Developers pay once to list an app, an
administrator reviews it, and visitors browse, vote, save and comment.

- **Weekly launches**: apps launch on Mondays, votes run until Sunday, the top three win a badge, and past weeks stay online.
- **Listing fee**: $9 for the first 10 apps, then $19, $29 and $39, through Dodo Payments.
- **Review**: approve, reject with a note, feature, or unpublish apps in `/admin`.
- **Discovery**: Mac and iOS lists, categories, search, collections and developer pages.
- **Accounts**: email sign-up, password reset, profiles, saved apps and notifications.
- Light and dark mode.

## Quick Start

```bash
cp .env.example .env.local
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000). No accounts are needed: the site runs the Supabase migrations on an embedded Postgres stored in `.data/`, with sample apps and three accounts. Only one server can use that folder at a time.

| Role | Email | Default Password |
| :--- | :--- | :--- |
| Administrator | `admin@launchpad.local` | `AdminLaunchpad2026!` |
| Developer | `maker@launchpad.local` | `MakerLaunchpad2026!` |
| Member | `alex@launchpad.local` | `MemberLaunchpad2026!` |

These passwords only work in development.

## Going live

[docs/SETUP_AND_DEPLOYMENT.md](docs/SETUP_AND_DEPLOYMENT.md) lists every service and value the live site needs: Supabase, Dodo Payments, Resend, legal pages and Sign in with Apple.

## Commands

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build. On Vercel production it also applies new migrations |
| `npm run lint` / `npm run typecheck` | Static checks |
| `npm run db:migrate` | Apply `supabase/migrations` to `DATABASE_URL` |
