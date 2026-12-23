import "server-only";
import type { DatabaseSync } from "node:sqlite";
import { generateOpaqueToken, hashPassword } from "@/lib/auth/crypto";

export const SEEDED_CATEGORIES = [
  { slug: "productivity", name: "Productivity", description: "Task managers, launchers, calendars, and focus tools.", sortOrder: 1 },
  { slug: "developer-tools", name: "Developer Tools", description: "Editors, terminals, API clients, and native Apple dev utilities.", sortOrder: 2 },
  { slug: "design", name: "Design", description: "Vector graphics, UI prototyping, color, and typography tools.", sortOrder: 3 },
  { slug: "utilities", name: "Utilities", description: "Menu bar helpers, window managers, and everyday essentials.", sortOrder: 4 },
  { slug: "ai", name: "AI", description: "On-device ML and thoughtful AI assistants built for Apple Silicon.", sortOrder: 5 },
  { slug: "photography", name: "Photography", description: "Manual cameras, RAW editors, and photo library tools.", sortOrder: 6 },
  { slug: "video-audio", name: "Video & Audio", description: "Media players, podcast tools, and audio recorders.", sortOrder: 7 },
  { slug: "finance", name: "Finance", description: "Personal budgeting, expense tracking, and portfolio apps.", sortOrder: 8 },
  { slug: "education", name: "Education", description: "Flashcards, language learning, and reference apps.", sortOrder: 9 },
  { slug: "lifestyle", name: "Lifestyle", description: "Travel, weather, cooking, and intentional living.", sortOrder: 10 },
  { slug: "health-fitness", name: "Health & Fitness", description: "Workout tracking, sleep, mindfulness, and HealthKit companions.", sortOrder: 11 },
  { slug: "communication", name: "Communication", description: "Social clients, email, and messaging apps.", sortOrder: 12 },
  { slug: "entertainment", name: "Entertainment", description: "Reading, podcasts, music, and indie media.", sortOrder: 13 },
  { slug: "security-privacy", name: "Security & Privacy", description: "Firewalls, password managers, and privacy utilities.", sortOrder: 14 },
  { slug: "writing", name: "Writing", description: "Markdown editors, journals, and distraction-free notebooks.", sortOrder: 15 },
  { slug: "other", name: "Other", description: "Unique applications that defy neat categories.", sortOrder: 16 },
];

export function seedSqliteDatabase(db: DatabaseSync) {
  const existingCategory = db
    .prepare("SELECT COUNT(*) as count FROM categories")
    .get() as { count: number };

  if (existingCategory.count > 0) {
    return;
  }

  const now = new Date().toISOString();
  const daysAgo = (days: number) =>
    new Date(Date.now() - days * 86400 * 1000).toISOString();

  db.exec("BEGIN");
  try {
    // 1. Seed initial accounts (Admin + Member + Indie Maker)
    const adminEmail =
      process.env.ADMIN_BOOTSTRAP_EMAIL || "admin@launchpad.local";
    // The documented passwords are for local development only. In production an
    // account without an explicit password gets a random, unguessable one.
    const starterPassword = (devPassword: string) =>
      process.env.NODE_ENV === "production"
        ? generateOpaqueToken()
        : devPassword;
    const adminPassword =
      process.env.ADMIN_BOOTSTRAP_PASSWORD ||
      starterPassword("AdminLaunchpad2026!");

    const users = [
      {
        id: "usr-admin",
        email: adminEmail,
        passwordHash: hashPassword(adminPassword),
        username: "curator",
        fullName: "Launchpad Curator",
        bio: "Editorial team curating native Mac, iPhone, and iPad software.",
        role: "admin",
      },
      {
        id: "usr-member",
        email: "alex@launchpad.local",
        passwordHash: hashPassword(starterPassword("MemberLaunchpad2026!")),
        username: "alexrivera",
        fullName: "Alex Rivera",
        bio: "Product designer testing macOS utilities and iOS photography apps.",
        role: "user",
      },
      {
        id: "usr-dev",
        email: "maker@launchpad.local",
        passwordHash: hashPassword(starterPassword("MakerLaunchpad2026!")),
        username: "indiemaker",
        fullName: "Elena Vance",
        bio: "Independent Swift & SwiftUI developer building calm Mac tools.",
        role: "developer",
      },
    ];

    const insertUser = db.prepare(`
      INSERT INTO users (id, email, password_hash, username, full_name, bio, role, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)
    `);
    for (const u of users) {
      insertUser.run(
        u.id,
        u.email,
        u.passwordHash,
        u.username,
        u.fullName,
        u.bio,
        u.role,
        daysAgo(30),
        now
      );
    }

    // 2. Seed categories
    const insertCat = db.prepare(`
      INSERT INTO categories (id, slug, name, description, sort_order)
      VALUES (?, ?, ?, ?, ?)
    `);
    const categoryIdBySlug = new Map<string, string>();
    for (const c of SEEDED_CATEGORIES) {
      const id = `cat-${c.slug}`;
      categoryIdBySlug.set(c.slug, id);
      insertCat.run(id, c.slug, c.name, c.description, c.sortOrder);
    }

    // 3. Seed tags
    const tagNames = [
      "SwiftUI",
      "Apple Silicon",
      "Menu Bar",
      "Open Source",
      "iCloud Sync",
      "Keyboard-First",
      "Markdown",
      "Live Activities",
      "Indie",
      "Privacy",
      "Offline-First",
      "Shortcuts",
    ];
    const insertTag = db.prepare(
      `INSERT INTO tags (id, slug, name) VALUES (?, ?, ?)`
    );
    const tagIdByName = new Map<string, string>();
    for (const name of tagNames) {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const id = `tag-${slug}`;
      tagIdByName.set(name, id);
      insertTag.run(id, slug, name);
    }

    // 4. Seed developers
    const developers = [
      { id: "dev-raycast", slug: "raycast", name: "Raycast", website: "https://raycast.com", desc: "Building the extendable command bar for macOS.", verified: 1 },
      { id: "dev-cultured-code", slug: "cultured-code", name: "Cultured Code", website: "https://culturedcode.com", desc: "Independent German software studio behind Things.", verified: 1 },
      { id: "dev-craft", slug: "craft-docs", name: "Craft Docs", website: "https://www.craft.do", desc: "Creating native documents and notes across Apple platforms.", verified: 1 },
      { id: "dev-panic", slug: "panic", name: "Panic", website: "https://panic.com", desc: "Portland-based maker of Nova, Transmit, and Mac classics.", verified: 1 },
      { id: "dev-lux", slug: "lux-optics", name: "Lux Optics", website: "https://lux.camera", desc: "Indie camera team crafting Halide, Spectre, and Kino.", verified: 1 },
      { id: "dev-flighty", slug: "flighty", name: "Flighty", website: "https://flighty.com", desc: "Focused aviation tracking engineered for iPhone, iPad, and Mac.", verified: 1 },
      { id: "dev-tapbots", slug: "tapbots", name: "Tapbots", website: "https://tapbots.com", desc: "Creators of Ivory, Tweetbot, and Pastebot.", verified: 1 },
      { id: "dev-iina", slug: "collider-li", name: "IINA Project", website: "https://iina.io", desc: "Open-source contributors building a modern macOS media player.", verified: 1 },
      { id: "dev-ranchero", slug: "ranchero-software", name: "Ranchero Software", website: "https://netnewswire.com", desc: "Brent Simmons and contributors preserving open RSS on Apple devices.", verified: 1 },
      { id: "dev-linearity", slug: "linearity", name: "Linearity", website: "https://www.linearity.io", desc: "Vector design and animation software tailored for Mac and iPad.", verified: 1 },
      { id: "dev-shiny-frog", slug: "shiny-frog", name: "Shiny Frog", website: "https://bear.app", desc: "Small indie studio crafting Bear notes for Apple devices.", verified: 1 },
      { id: "dev-obdev", slug: "objective-development", name: "Objective Development", website: "https://www.obdev.at", desc: "Vienna-based Mac security and productivity developers.", verified: 1 },
      { id: "dev-copilot", slug: "copilot-money", name: "Copilot", website: "https://copilot.money", desc: "Personal finance software with native Apple design.", verified: 1 },
      { id: "dev-goodsnooze", slug: "good-snooze", name: "Good Snooze", website: "https://goodsnooze.gumroad.com/l/macwhisper", desc: "Indie Dutch studio building MacWhisper and Vivid.", verified: 1 },
    ];

    const insertDev = db.prepare(`
      INSERT INTO developers (id, owner_user_id, slug, name, description, website_url, is_verified, is_demo, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `);
    for (const d of developers) {
      insertDev.run(
        d.id,
        d.id === "dev-goodsnooze" ? "usr-dev" : null,
        d.slug,
        d.name,
        d.desc,
        d.website,
        d.verified,
        daysAgo(20),
        now
      );
    }

    // 5. Seed apps
    const demoApps = [
      {
        id: "app-raycast",
        slug: "raycast",
        name: "Raycast",
        tagline: "A blazingly fast, totally extendable launcher for macOS.",
        description:
          "Raycast replaces Spotlight with a keyboard-first command palette built for speed. Launch apps, manage windows, search files, run scripts, and connect tools through a rich native extension ecosystem.\n\nDemo catalog entry — verify exact pricing and release details on the official Raycast website.",
        categorySlug: "productivity",
        developerId: "dev-raycast",
        platforms: ["macos"],
        pricingModel: "freemium",
        priceDisplay: "Free core · Optional Pro",
        websiteUrl: "https://raycast.com",
        appStoreUrl: null,
        macAppStoreUrl: null,
        version: null,
        tags: ["Keyboard-First", "Apple Silicon", "Shortcuts"],
        featured: true,
        featuredOrder: 1,
        editorialNote: "Editorial pick for macOS speed and keyboard ergonomics.",
        hiddenGem: false,
        publishedDaysAgo: 18,
        initialVotes: 3,
      },
      {
        id: "app-things-3",
        slug: "things-3",
        name: "Things 3",
        tagline: "Award-winning personal task manager built exclusively for Apple platforms.",
        description:
          "Things 3 pairs quiet, tactile Apple design with deep GTD-inspired organization. Plan your day with Today and Upcoming views, structure projects with Headings, and sync quickly via Things Cloud.\n\nDemo catalog entry — verify separate Mac, iPhone, and iPad App Store pricing before purchasing.",
        categorySlug: "productivity",
        developerId: "dev-cultured-code",
        platforms: ["macos", "iphone", "ipad", "universal"],
        pricingModel: "paid",
        priceDisplay: "One-time purchase per platform",
        websiteUrl: "https://culturedcode.com/things",
        appStoreUrl: "https://apps.apple.com/app/things-3/id904237743",
        macAppStoreUrl: "https://apps.apple.com/app/things-3/id904280696",
        version: null,
        tags: ["Keyboard-First", "Indie", "Offline-First"],
        featured: true,
        featuredOrder: 2,
        editorialNote: "A benchmark for calm native craft on Mac, iPhone, and iPad.",
        hiddenGem: false,
        publishedDaysAgo: 25,
        initialVotes: 3,
      },
      {
        id: "app-craft",
        slug: "craft",
        name: "Craft",
        tagline: "Structured documents and personal notes with native Apple craft.",
        description:
          "Craft brings block-based writing, nested cards, and clean typography together in a fast native experience across macOS, iPhone, and iPad with Apple Pencil support.\n\nDemo catalog entry — verify plan tiers on the official Craft website.",
        categorySlug: "writing",
        developerId: "dev-craft",
        platforms: ["macos", "iphone", "ipad", "universal"],
        pricingModel: "freemium",
        priceDisplay: "Free tier · Paid plans",
        websiteUrl: "https://www.craft.do",
        appStoreUrl: "https://apps.apple.com/app/craft-docs-and-notes-editor/id1487937127",
        macAppStoreUrl: null,
        version: null,
        tags: ["Markdown", "iCloud Sync", "Apple Silicon"],
        featured: false,
        featuredOrder: 0,
        editorialNote: "",
        hiddenGem: false,
        publishedDaysAgo: 12,
        initialVotes: 2,
      },
      {
        id: "app-nova",
        slug: "nova",
        name: "Nova",
        tagline: "Panic's fast, flexible, native code editor built for macOS.",
        description:
          "Nova is a native Mac code editor featuring built-in file transfer, local and remote terminals, task pipelines, smart autocomplete, and a curated extension library.\n\nDemo catalog entry — verify current licensing on Panic's website.",
        categorySlug: "developer-tools",
        developerId: "dev-panic",
        platforms: ["macos"],
        pricingModel: "paid",
        priceDisplay: "Paid license (trial available)",
        websiteUrl: "https://nova.app",
        appStoreUrl: null,
        macAppStoreUrl: null,
        version: null,
        tags: ["Apple Silicon", "Indie", "Keyboard-First"],
        featured: true,
        featuredOrder: 3,
        editorialNote: "Native AppKit performance for web and systems developers.",
        hiddenGem: false,
        publishedDaysAgo: 14,
        initialVotes: 2,
      },
      {
        id: "app-halide-mark-ii",
        slug: "halide-mark-ii",
        name: "Halide Mark II",
        tagline: "A pro-grade camera app for iPhone with manual controls and RAW capture.",
        description:
          "Halide gives photographers tactile manual focus, exposure waveforms, Process Zero natural film-like rendering, and ProRAW workflows designed around iPhone hardware.\n\nDemo catalog entry — check App Store for current membership or one-time options.",
        categorySlug: "photography",
        developerId: "dev-lux",
        platforms: ["iphone", "ipad"],
        pricingModel: "subscription",
        priceDisplay: "Membership or lifetime option",
        websiteUrl: "https://halide.cam",
        appStoreUrl: "https://apps.apple.com/app/halide-mark-ii-pro-camera/id885697368",
        macAppStoreUrl: null,
        version: null,
        tags: ["Indie", "SwiftUI"],
        featured: true,
        featuredOrder: 4,
        editorialNote: "Exemplary gesture-driven photography design for iPhone.",
        hiddenGem: false,
        publishedDaysAgo: 10,
        initialVotes: 3,
      },
      {
        id: "app-flighty",
        slug: "flighty",
        name: "Flighty",
        tagline: "Real-time flight tracker with Live Activities and delay predictions.",
        description:
          "Flighty monitors inbound aircraft, FAA delays, gate changes, and baggage belts with crisp Live Activities on Lock Screen and Dynamic Island across iPhone, iPad, and Mac.\n\nDemo catalog entry — verify Pro tier details on Flighty's site.",
        categorySlug: "utilities",
        developerId: "dev-flighty",
        platforms: ["iphone", "ipad", "macos", "universal"],
        pricingModel: "freemium",
        priceDisplay: "Free · Flighty Pro subscription",
        websiteUrl: "https://flighty.com",
        appStoreUrl: "https://apps.apple.com/app/flighty-live-flight-tracker/id1358823008",
        macAppStoreUrl: null,
        version: null,
        tags: ["Live Activities", "iCloud Sync", "Indie"],
        featured: false,
        featuredOrder: 0,
        editorialNote: "",
        hiddenGem: false,
        publishedDaysAgo: 6,
        initialVotes: 2,
      },
      {
        id: "app-ivory",
        slug: "ivory",
        name: "Ivory",
        tagline: "Tapbots' crafted Mastodon client for iOS, iPadOS, and Mac.",
        description:
          "Ivory brings Tapbots' signature typography, customizable timelines, smooth scrolling, and synced reading position to Mastodon across iPhone, iPad, and macOS.\n\nDemo catalog entry — verify subscription pricing on the App Store.",
        categorySlug: "communication",
        developerId: "dev-tapbots",
        platforms: ["iphone", "ipad", "macos", "universal"],
        pricingModel: "subscription",
        priceDisplay: "Subscription",
        websiteUrl: "https://tapbots.com/ivory",
        appStoreUrl: "https://apps.apple.com/app/ivory-for-mastodon-by-tapbots/id6444602274",
        macAppStoreUrl: "https://apps.apple.com/app/ivory-for-mastodon-by-tapbots/id6444602274",
        version: null,
        tags: ["Indie", "iCloud Sync", "Keyboard-First"],
        featured: false,
        featuredOrder: 0,
        editorialNote: "",
        hiddenGem: false,
        publishedDaysAgo: 8,
        initialVotes: 2,
      },
      {
        id: "app-iina",
        slug: "iina",
        name: "IINA",
        tagline: "The modern, open-source media player built for macOS.",
        description:
          "Built on mpv with a true macOS interface, Picture-in-Picture, Force Touch gestures, and Touch Bar/trackpad support, IINA plays nearly any media format cleanly.\n\nDemo catalog entry — open-source GPLv3 software.",
        categorySlug: "video-audio",
        developerId: "dev-iina",
        platforms: ["macos"],
        pricingModel: "free",
        priceDisplay: "Free & Open Source",
        websiteUrl: "https://iina.io",
        appStoreUrl: null,
        macAppStoreUrl: null,
        version: null,
        tags: ["Open Source", "Apple Silicon", "Offline-First"],
        featured: false,
        featuredOrder: 0,
        editorialNote: "",
        hiddenGem: true,
        publishedDaysAgo: 5,
        initialVotes: 2,
      },
      {
        id: "app-netnewswire",
        slug: "netnewswire",
        name: "NetNewsWire",
        tagline: "Fast, open-source RSS reader with native Mac and iOS design.",
        description:
          "NetNewsWire keeps reading calm and private: no tracking, no algorithmic feed, clean keyboard shortcuts, and optional iCloud or Feedbin syncing across Mac, iPhone, and iPad.\n\nDemo catalog entry — open-source MIT software.",
        categorySlug: "entertainment",
        developerId: "dev-ranchero",
        platforms: ["macos", "iphone", "ipad", "universal"],
        pricingModel: "free",
        priceDisplay: "Free & Open Source",
        websiteUrl: "https://netnewswire.com",
        appStoreUrl: "https://apps.apple.com/app/netnewswire-rss-reader/id1480640210",
        macAppStoreUrl: null,
        version: null,
        tags: ["Open Source", "Privacy", "iCloud Sync"],
        featured: false,
        featuredOrder: 0,
        editorialNote: "",
        hiddenGem: true,
        publishedDaysAgo: 3,
        initialVotes: 2,
      },
      {
        id: "app-linearity-curve",
        slug: "linearity-curve",
        name: "Linearity Curve",
        tagline: "Precise vector graphic design software tailored for Mac and iPad.",
        description:
          "Linearity Curve combines responsive Apple Pencil vector illustration on iPad with full desktop precision on macOS, supporting Figma/Illustrator imports and hardware-accelerated canvases.\n\nDemo catalog entry — check Linearity's website for free and Pro tiers.",
        categorySlug: "design",
        developerId: "dev-linearity",
        platforms: ["macos", "ipad", "iphone"],
        pricingModel: "freemium",
        priceDisplay: "Free starter · Pro plan",
        websiteUrl: "https://www.linearity.io/curve",
        appStoreUrl: "https://apps.apple.com/app/linearity-curve-vector-design/id1219074514",
        macAppStoreUrl: null,
        version: null,
        tags: ["Apple Silicon", "iCloud Sync"],
        featured: false,
        featuredOrder: 0,
        editorialNote: "",
        hiddenGem: false,
        publishedDaysAgo: 7,
        initialVotes: 1,
      },
      {
        id: "app-bear",
        slug: "bear",
        name: "Bear",
        tagline: "Markdown notes app with clean typography and iCloud sync.",
        description:
          "Bear offers a quiet writing environment with inline Markdown styling, nested #tags, Apple Pencil sketching, and encrypted individual notes synced through CloudKit.\n\nDemo catalog entry — verify Bear Pro pricing inside the App Store.",
        categorySlug: "writing",
        developerId: "dev-shiny-frog",
        platforms: ["macos", "iphone", "ipad", "universal"],
        pricingModel: "freemium",
        priceDisplay: "Free · Optional Bear Pro",
        websiteUrl: "https://bear.app",
        appStoreUrl: "https://apps.apple.com/app/bear-markdown-notes/id1016366447",
        macAppStoreUrl: "https://apps.apple.com/app/bear-markdown-notes/id1091189122",
        version: null,
        tags: ["Markdown", "iCloud Sync", "Privacy", "Indie"],
        featured: false,
        featuredOrder: 0,
        editorialNote: "",
        hiddenGem: false,
        publishedDaysAgo: 4,
        initialVotes: 2,
      },
      {
        id: "app-little-snitch",
        slug: "little-snitch",
        name: "Little Snitch",
        tagline: "Host-based application firewall that reveals outgoing Mac connections.",
        description:
          "Little Snitch makes invisible network traffic visible. Inspect which domains and servers Mac apps contact in real time, create granular rules, and view an interactive connection map.\n\nDemo catalog entry — verify macOS compatibility and licensing on obdev.at.",
        categorySlug: "security-privacy",
        developerId: "dev-obdev",
        platforms: ["macos"],
        pricingModel: "free_trial",
        priceDisplay: "Free trial · Paid license",
        websiteUrl: "https://www.obdev.at/products/littlesnitch",
        appStoreUrl: null,
        macAppStoreUrl: null,
        version: null,
        tags: ["Privacy", "Menu Bar", "Offline-First"],
        featured: false,
        featuredOrder: 0,
        editorialNote: "",
        hiddenGem: true,
        publishedDaysAgo: 2,
        initialVotes: 1,
      },
      {
        id: "app-copilot-money",
        slug: "copilot-money",
        name: "Copilot Money",
        tagline: "Intelligent personal finance tracker designed natively for Apple devices.",
        description:
          "Copilot brings clean categorization, recurring bill tracking, investment monitoring, and Apple Card integration in a crisp native interface for iPhone, iPad, and Mac.\n\nDemo catalog entry — verify current subscription terms on copilot.money.",
        categorySlug: "finance",
        developerId: "dev-copilot",
        platforms: ["iphone", "ipad", "macos", "universal"],
        pricingModel: "subscription",
        priceDisplay: "Subscription (trial available)",
        websiteUrl: "https://copilot.money",
        appStoreUrl: "https://apps.apple.com/app/copilot-track-your-money/id1447330651",
        macAppStoreUrl: null,
        version: null,
        tags: ["SwiftUI", "iCloud Sync"],
        featured: false,
        featuredOrder: 0,
        editorialNote: "",
        hiddenGem: false,
        publishedDaysAgo: 1,
        initialVotes: 1,
      },
      {
        id: "app-macwhisper",
        slug: "macwhisper",
        name: "MacWhisper",
        tagline: "Fast local audio transcription powered by Whisper on Apple Silicon.",
        description:
          "Drag and drop audio or video files—or record directly from your mic or meeting—and transcribe locally on your Mac without sending audio to external servers.\n\nDemo catalog entry — verify free vs Pro capabilities on the developer site.",
        categorySlug: "ai",
        developerId: "dev-goodsnooze",
        platforms: ["macos"],
        pricingModel: "freemium",
        priceDisplay: "Free tier · Pro license",
        websiteUrl: "https://goodsnooze.gumroad.com/l/macwhisper",
        appStoreUrl: null,
        macAppStoreUrl: null,
        version: null,
        tags: ["Apple Silicon", "Offline-First", "Privacy", "Indie"],
        featured: false,
        featuredOrder: 0,
        editorialNote: "",
        hiddenGem: true,
        publishedDaysAgo: 1,
        initialVotes: 2,
      },
    ];

    const insertApp = db.prepare(`
      INSERT INTO apps (
        id, slug, name, tagline, description, icon_url, screenshots, video_url,
        category_id, developer_id, submitted_by, pricing_model, price_display,
        is_price_verified, website_url, app_store_url, mac_app_store_url,
        version, last_verified_at, status, is_hidden_gem, is_demo,
        upvote_count, bookmark_count, comment_count, published_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, NULL, 'approved', ?, 1, 0, 0, 0, ?, ?, ?)
    `);
    const insertPlatform = db.prepare(
      `INSERT INTO app_platforms (app_id, platform) VALUES (?, ?)`
    );
    const insertAppTag = db.prepare(
      `INSERT INTO app_tags (app_id, tag_id) VALUES (?, ?)`
    );
    const insertFeatured = db.prepare(`
      INSERT INTO featured_apps (id, app_id, featured_order, editorial_note, featured_by, featured_at)
      VALUES (?, ?, ?, ?, 'usr-admin', ?)
    `);

    const voterIds = ["usr-admin", "usr-member", "usr-dev"];
    const insertVote = db.prepare(`
      INSERT INTO votes (id, user_id, app_id, created_at) VALUES (?, ?, ?, ?)
    `);

    for (const a of demoApps) {
      const catId = categoryIdBySlug.get(a.categorySlug)!;
      const pubAt = daysAgo(a.publishedDaysAgo);
      const iconUrl = `/seed/${a.slug}-icon.svg`;
      const screenshots = JSON.stringify([`/seed/${a.slug}-preview.svg`]);

      insertApp.run(
        a.id,
        a.slug,
        a.name,
        a.tagline,
        a.description,
        iconUrl,
        screenshots,
        catId,
        a.developerId,
        a.developerId === "dev-goodsnooze" ? "usr-dev" : "usr-admin",
        a.pricingModel,
        a.priceDisplay,
        a.websiteUrl,
        a.appStoreUrl,
        a.macAppStoreUrl,
        a.version,
        a.hiddenGem ? 1 : 0,
        pubAt,
        pubAt,
        now
      );

      for (const p of a.platforms) {
        insertPlatform.run(a.id, p);
      }
      for (const tName of a.tags) {
        const tid = tagIdByName.get(tName);
        if (tid) insertAppTag.run(a.id, tid);
      }
      if (a.featured) {
        insertFeatured.run(
          `feat-${a.slug}`,
          a.id,
          a.featuredOrder,
          a.editorialNote,
          daysAgo(3)
        );
      }

      // Real votes stored in votes table so counts match database rows 1:1
      const voteCount = Math.min(a.initialVotes, voterIds.length);
      for (let i = 0; i < voteCount; i++) {
        insertVote.run(
          `vote-${a.slug}-${i}`,
          voterIds[i],
          a.id,
          daysAgo(Math.max(0, Math.min(5, a.publishedDaysAgo)))
        );
      }
      db.prepare("UPDATE apps SET upvote_count = ? WHERE id = ?").run(
        voteCount,
        a.id
      );
    }

    // 6. Seed bookmarks
    db.prepare(
      `INSERT INTO bookmarks (id, user_id, app_id, created_at) VALUES (?, ?, ?, ?)`
    ).run("bm-1", "usr-member", "app-raycast", daysAgo(2));
    db.prepare(
      `INSERT INTO bookmarks (id, user_id, app_id, created_at) VALUES (?, ?, ?, ?)`
    ).run("bm-2", "usr-member", "app-halide-mark-ii", daysAgo(1));
    db.prepare("UPDATE apps SET bookmark_count = 1 WHERE id IN ('app-raycast', 'app-halide-mark-ii')").run();

    // 7. Seed realistic community comments
    const insertComment = db.prepare(`
      INSERT INTO comments (id, app_id, user_id, parent_id, body, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insertComment.run(
      "cmt-1",
      "app-raycast",
      "usr-member",
      null,
      "Window management + clipboard history alone replaced two separate menu bar utilities for me.",
      daysAgo(2),
      daysAgo(2)
    );
    insertComment.run(
      "cmt-2",
      "app-raycast",
      "usr-dev",
      "cmt-1",
      "Same here — quicklinks and custom script commands make it feel like a native Unix layer for macOS.",
      daysAgo(1),
      daysAgo(1)
    );
    insertComment.run(
      "cmt-3",
      "app-things-3",
      "usr-member",
      null,
      "Still the cleanest keyboard shortcuts of any Apple task manager.",
      daysAgo(3),
      daysAgo(3)
    );
    db.prepare("UPDATE apps SET comment_count = 2 WHERE id = 'app-raycast'").run();
    db.prepare("UPDATE apps SET comment_count = 1 WHERE id = 'app-things-3'").run();

    // 8. Seed curated collections
    const collections = [
      {
        id: "col-mac-productivity",
        slug: "best-mac-productivity-apps",
        title: "Best Mac Productivity Apps",
        description: "Keyboard-first, native utilities that respect your focus and system resources.",
        userId: "usr-admin",
        curated: 1,
        apps: ["app-raycast", "app-things-3", "app-craft", "app-bear"],
      },
      {
        id: "col-dev-essentials",
        slug: "essential-apps-for-developers",
        title: "Essential Apps for Developers",
        description: "Native editors, network inspectors, and on-device tools for building on Apple Silicon.",
        userId: "usr-admin",
        curated: 1,
        apps: ["app-nova", "app-raycast", "app-little-snitch", "app-macwhisper"],
      },
      {
        id: "col-free-utilities",
        slug: "best-free-macos-utilities",
        title: "Best Free & Open-Source Mac Apps",
        description: "Exceptional open-source and zero-cost software crafted for macOS.",
        userId: "usr-admin",
        curated: 1,
        apps: ["app-iina", "app-netnewswire"],
      },
      {
        id: "col-alex-iphone",
        slug: "my-favourite-iphone-apps",
        title: "My Favourite iPhone Apps",
        description: "Daily carry iOS apps with thoughtful Live Activities and tactile design.",
        userId: "usr-member",
        curated: 0,
        apps: ["app-halide-mark-ii", "app-flighty", "app-ivory", "app-copilot-money"],
      },
    ];

    const insertCol = db.prepare(`
      INSERT INTO collections (id, slug, title, description, user_id, is_public, is_curated, is_demo, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 1, ?, 1, ?, ?)
    `);
    const insertColApp = db.prepare(`
      INSERT INTO collection_apps (collection_id, app_id, sort_order, added_at)
      VALUES (?, ?, ?, ?)
    `);
    for (const c of collections) {
      insertCol.run(
        c.id,
        c.slug,
        c.title,
        c.description,
        c.userId,
        c.curated,
        daysAgo(10),
        now
      );
      c.apps.forEach((appId, idx) => {
        insertColApp.run(c.id, appId, idx, daysAgo(5));
      });
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
