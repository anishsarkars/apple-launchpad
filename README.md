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
- **Admin Dashboard (`/admin`)**: Submission approval/rejection, featuring & Hidden Gem curation, metadata verification, user role/status management, content moderation for reported apps & comments, category/tag management, homepage section controls, and one-click demo data removal.

---

## Quick Start (Local Mode — Zero External Services Required)

Launchpad runs out of the box using Node's built-in relational SQLite driver (`node:sqlite`), signed HTTP-only session cookies, and validated local file uploads:

```bash
cp .env.example .env.local
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

On first startup, `db/migrations/0001_init.sql` is applied automatically and `.data/launchpad.db` is seeded with 16 categories, 14 demo Apple ecosystem apps, curated collections, and 3 starter accounts (credentials in `.env.example`):

| Role | Email | Default Password |
| :--- | :--- | :--- |
| Administrator | `admin@launchpad.local` | `AdminLaunchpad2026!` |
| Developer | `maker@launchpad.local` | `MakerLaunchpad2026!` |
| Member | `alex@launchpad.local` | `MemberLaunchpad2026!` |

> **Note:** These passwords only work in local development. In production, `SESSION_SECRET` is required, and starter accounts get random passwords unless `ADMIN_BOOTSTRAP_PASSWORD` is set.
>
> On Vercel without Supabase, the database lives in `/tmp`: it resets regularly and image uploads are disabled, so treat that setup as a demo.

---

## Production Setup with Supabase & Sign in with Apple

See [docs/SETUP_AND_DEPLOYMENT.md](docs/SETUP_AND_DEPLOYMENT.md) for:
- Applying `supabase/migrations/0001_initial_schema.sql` & `0002_rls_and_storage.sql`
- Seeding & safely removing demo entries (`supabase/remove_demo_data.sql`)
- Configuring **Sign in with Apple** (Apple Developer Services ID, Key ID, Team ID, and Supabase OAuth callback)
- Configuring transactional email (`RESEND_API_KEY`) for password recovery
- Vercel / Node deployment checklist
