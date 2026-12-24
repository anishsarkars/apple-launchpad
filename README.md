# Launchpad — Apple App Discovery Platform

**Product Hunt, exclusively for the Apple ecosystem.** Discover, explore, submit, and curate exceptional software for **macOS**, **iPhone**, and **iPad**.

---

## Features

- **Curated Discovery Homepage**: Featured apps, rolling 7-day Trending This Week, Popular on macOS, Popular on iPhone & iPad, Recently Added, Hidden Gems, and Curated Collections.
- **Full Browseable Directory**: Combined filtering by Apple platform (`macOS`, `iPhone`, `iPad`, `Universal`), category, pricing model, and tags, with sorting and pagination.
- **Dedicated App Pages (`/apps/[slug]`)**: Full details, media gallery with keyboard-accessible lightbox, verified vs community-submitted metadata clarity, external store/website notices, threaded comments, bookmarking, upvoting, collection saving, and issue reporting.
- **Global Search (`/search`)**: Live autocomplete across app names, descriptions, developers, categories, and tags, plus recent search history.
- **Multi-Step App Submission (`/submit`) & Tracker (`/submissions`)**: Validated 4-step submission flow with PNG/JPEG/WebP magic-byte image upload validation, draft/pending workflow, admin notifications, and submission status tracking.
- **Collections (`/collections` & `/collections/[slug]`)**: Public and private user collections, shareable URLs, and editorially curated collections.
- **Developer Profiles (`/developers/[slug]`)**: Dedicated pages for indie developers and studios with verified ownership editing.
- **User Accounts & Profiles (`/u/[username]`)**: Email authentication, password recovery, Sign in with Apple (when Supabase Apple OAuth is configured), profile editing, upvoted/saved/submitted tabs.
- **Paid Promotions**: Owners of published apps can buy a labelled spot at the top of Featured through Dodo Payments.
- **Admin Dashboard (`/admin`)**: Submission approval/rejection, featuring & Hidden Gem curation, metadata verification, user role/status management, content moderation for reported apps & comments, category/tag management, homepage section controls, and one-click demo data removal.

---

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
| `npm run build` | Production build |
| `npm run lint` / `npm run typecheck` | Static checks |
| `npm run db:migrate` | Apply `supabase/migrations` to `DATABASE_URL` |
