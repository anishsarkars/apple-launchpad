import "server-only";
import crypto from "node:crypto";
import type { Db } from "@/lib/db/client";
import { addWeeks, getCurrentWeek } from "@/lib/launch";
import { generateOpaqueToken, hashPassword } from "@/lib/auth/crypto";

/** Turns a readable seed id into a stable UUID. */
function uid(name: string): string {
  const hex = crypto.createHash("md5").update(name).digest("hex");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

export async function seedDemoData(db: Db) {
  if (await db.get("SELECT 1 FROM profiles LIMIT 1")) return;

  const now = new Date().toISOString();
  const daysAgo = (days: number) =>
    new Date(Date.now() - days * 86400 * 1000).toISOString();

  // Demo launches: this week, the two weeks before it, and two still to come.
  const currentWeek = getCurrentWeek();
  const launchOffsets: Record<string, number> = {
    "raycast": -1, "halide-mark-ii": -1, "bear": -1, "craft": -1,
    "nova": -2, "things-3": -2, "iina": -2,
    "linearity-curve": 1, "ivory": 2,
  };

  await db.tx(async (tx) => {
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
        id: uid("usr-admin"),
        email: adminEmail,
        passwordHash: hashPassword(adminPassword),
        username: "curator",
        fullName: "Launchpad Curator",
        bio: "Editorial team curating native Mac, iPhone, and iPad software.",
        role: "admin",
      },
      {
        id: uid("usr-member"),
        email: "alex@launchpad.local",
        passwordHash: hashPassword(starterPassword("MemberLaunchpad2026!")),
        username: "alexrivera",
        fullName: "Alex Rivera",
        bio: "Product designer testing macOS utilities and iOS photography apps.",
        role: "user",
      },
      {
        id: uid("usr-dev"),
        email: "maker@launchpad.local",
        passwordHash: hashPassword(starterPassword("MakerLaunchpad2026!")),
        username: "indiemaker",
        fullName: "Elena Vance",
        bio: "Independent Swift & SwiftUI developer building calm Mac tools.",
        role: "developer",
      },
    ];

    for (const u of users) {
      // A database trigger creates the matching profile.
      await tx.run(
        `INSERT INTO auth.users (id, email, encrypted_password, raw_user_meta_data)
         VALUES (?, ?, ?, ?)`,
        [
          u.id,
          u.email,
          u.passwordHash,
          JSON.stringify({ username: u.username, full_name: u.fullName }),
        ]
      );
      await tx.run(
        "UPDATE profiles SET bio = ?, role = ?, created_at = ? WHERE id = ?",
        [u.bio, u.role, daysAgo(30), u.id]
      );
    }

    // 2. Categories come from the migrations
    const categoryIdBySlug = new Map(
      (
        await tx.all<{ id: string; slug: string }>(
          "SELECT id, slug FROM categories"
        )
      ).map((c) => [c.slug, c.id])
    );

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
    const insertTag = (...params: unknown[]) =>
      tx.run(`INSERT INTO tags (id, slug, name) VALUES (?, ?, ?)`, params);
    const tagIdByName = new Map<string, string>();
    for (const name of tagNames) {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const id = uid(`tag-${slug}`);
      tagIdByName.set(name, id);
      await insertTag(id, slug, name);
    }

    // 4. Seed developers
    const developers = [
      { id: uid("dev-raycast"), slug: "raycast", name: "Raycast", website: "https://raycast.com", desc: "Building the extendable command bar for macOS.", verified: true },
      { id: uid("dev-cultured-code"), slug: "cultured-code", name: "Cultured Code", website: "https://culturedcode.com", desc: "Independent German software studio behind Things.", verified: true },
      { id: uid("dev-craft"), slug: "craft-docs", name: "Craft Docs", website: "https://www.craft.do", desc: "Creating native documents and notes across Apple platforms.", verified: true },
      { id: uid("dev-panic"), slug: "panic", name: "Panic", website: "https://panic.com", desc: "Portland-based maker of Nova, Transmit, and Mac classics.", verified: true },
      { id: uid("dev-lux"), slug: "lux-optics", name: "Lux Optics", website: "https://lux.camera", desc: "Indie camera team crafting Halide, Spectre, and Kino.", verified: true },
      { id: uid("dev-flighty"), slug: "flighty", name: "Flighty", website: "https://flighty.com", desc: "Focused aviation tracking engineered for iPhone, iPad, and Mac.", verified: true },
      { id: uid("dev-tapbots"), slug: "tapbots", name: "Tapbots", website: "https://tapbots.com", desc: "Creators of Ivory, Tweetbot, and Pastebot.", verified: true },
      { id: uid("dev-iina"), slug: "collider-li", name: "IINA Project", website: "https://iina.io", desc: "Open-source contributors building a modern macOS media player.", verified: true },
      { id: uid("dev-ranchero"), slug: "ranchero-software", name: "Ranchero Software", website: "https://netnewswire.com", desc: "Brent Simmons and contributors preserving open RSS on Apple devices.", verified: true },
      { id: uid("dev-linearity"), slug: "linearity", name: "Linearity", website: "https://www.linearity.io", desc: "Vector design and animation software tailored for Mac and iPad.", verified: true },
      { id: uid("dev-shiny-frog"), slug: "shiny-frog", name: "Shiny Frog", website: "https://bear.app", desc: "Small indie studio crafting Bear notes for Apple devices.", verified: true },
      { id: uid("dev-obdev"), slug: "objective-development", name: "Objective Development", website: "https://www.obdev.at", desc: "Vienna-based Mac security and productivity developers.", verified: true },
      { id: uid("dev-copilot"), slug: "copilot-money", name: "Copilot", website: "https://copilot.money", desc: "Personal finance software with native Apple design.", verified: true },
      { id: uid("dev-goodsnooze"), slug: "good-snooze", name: "Good Snooze", website: "https://goodsnooze.gumroad.com/l/macwhisper", desc: "Indie Dutch studio building MacWhisper and Vivid.", verified: true },
    ];

    const insertDev = (...params: unknown[]) =>
      tx.run(`
      INSERT INTO developers (id, owner_user_id, slug, name, description, website_url, is_verified, is_demo, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, true, ?, ?)
    `, params);
    for (const d of developers) {
      await insertDev(
        d.id,
        d.id === uid("dev-goodsnooze") ? uid("usr-dev") : null,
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
        id: uid("app-raycast"),
        slug: "raycast",
        name: "Raycast",
        tagline: "A blazingly fast, totally extendable launcher for macOS.",
        description:
          "Raycast replaces Spotlight with a keyboard-first command palette built for speed. Launch apps, manage windows, search files, run scripts, and connect tools through a rich native extension ecosystem.\n\nDemo catalog entry — verify exact pricing and release details on the official Raycast website.",
        categorySlug: "productivity",
        developerId: uid("dev-raycast"),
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
        initialVotes: 3,
      },
      {
        id: uid("app-things-3"),
        slug: "things-3",
        name: "Things 3",
        tagline: "Award-winning personal task manager built exclusively for Apple platforms.",
        description:
          "Things 3 pairs quiet, tactile Apple design with deep GTD-inspired organization. Plan your day with Today and Upcoming views, structure projects with Headings, and sync quickly via Things Cloud.\n\nDemo catalog entry — verify separate Mac, iPhone, and iPad App Store pricing before purchasing.",
        categorySlug: "productivity",
        developerId: uid("dev-cultured-code"),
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
        initialVotes: 3,
      },
      {
        id: uid("app-craft"),
        slug: "craft",
        name: "Craft",
        tagline: "Structured documents and personal notes with native Apple craft.",
        description:
          "Craft brings block-based writing, nested cards, and clean typography together in a fast native experience across macOS, iPhone, and iPad with Apple Pencil support.\n\nDemo catalog entry — verify plan tiers on the official Craft website.",
        categorySlug: "writing",
        developerId: uid("dev-craft"),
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
        initialVotes: 2,
      },
      {
        id: uid("app-nova"),
        slug: "nova",
        name: "Nova",
        tagline: "Panic's fast, flexible, native code editor built for macOS.",
        description:
          "Nova is a native Mac code editor featuring built-in file transfer, local and remote terminals, task pipelines, smart autocomplete, and a curated extension library.\n\nDemo catalog entry — verify current licensing on Panic's website.",
        categorySlug: "developer-tools",
        developerId: uid("dev-panic"),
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
        initialVotes: 2,
      },
      {
        id: uid("app-halide-mark-ii"),
        slug: "halide-mark-ii",
        name: "Halide Mark II",
        tagline: "A pro-grade camera app for iPhone with manual controls and RAW capture.",
        description:
          "Halide gives photographers tactile manual focus, exposure waveforms, Process Zero natural film-like rendering, and ProRAW workflows designed around iPhone hardware.\n\nDemo catalog entry — check App Store for current membership or one-time options.",
        categorySlug: "photography",
        developerId: uid("dev-lux"),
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
        initialVotes: 3,
      },
      {
        id: uid("app-flighty"),
        slug: "flighty",
        name: "Flighty",
        tagline: "Real-time flight tracker with Live Activities and delay predictions.",
        description:
          "Flighty monitors inbound aircraft, FAA delays, gate changes, and baggage belts with crisp Live Activities on Lock Screen and Dynamic Island across iPhone, iPad, and Mac.\n\nDemo catalog entry — verify Pro tier details on Flighty's site.",
        categorySlug: "utilities",
        developerId: uid("dev-flighty"),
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
        initialVotes: 2,
      },
      {
        id: uid("app-ivory"),
        slug: "ivory",
        name: "Ivory",
        tagline: "Tapbots' crafted Mastodon client for iOS, iPadOS, and Mac.",
        description:
          "Ivory brings Tapbots' signature typography, customizable timelines, smooth scrolling, and synced reading position to Mastodon across iPhone, iPad, and macOS.\n\nDemo catalog entry — verify subscription pricing on the App Store.",
        categorySlug: "communication",
        developerId: uid("dev-tapbots"),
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
        initialVotes: 2,
      },
      {
        id: uid("app-iina"),
        slug: "iina",
        name: "IINA",
        tagline: "The modern, open-source media player built for macOS.",
        description:
          "Built on mpv with a true macOS interface, Picture-in-Picture, Force Touch gestures, and Touch Bar/trackpad support, IINA plays nearly any media format cleanly.\n\nDemo catalog entry — open-source GPLv3 software.",
        categorySlug: "video-audio",
        developerId: uid("dev-iina"),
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
        initialVotes: 2,
      },
      {
        id: uid("app-netnewswire"),
        slug: "netnewswire",
        name: "NetNewsWire",
        tagline: "Fast, open-source RSS reader with native Mac and iOS design.",
        description:
          "NetNewsWire keeps reading calm and private: no tracking, no algorithmic feed, clean keyboard shortcuts, and optional iCloud or Feedbin syncing across Mac, iPhone, and iPad.\n\nDemo catalog entry — open-source MIT software.",
        categorySlug: "entertainment",
        developerId: uid("dev-ranchero"),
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
        initialVotes: 2,
      },
      {
        id: uid("app-linearity-curve"),
        slug: "linearity-curve",
        name: "Linearity Curve",
        tagline: "Precise vector graphic design software tailored for Mac and iPad.",
        description:
          "Linearity Curve combines responsive Apple Pencil vector illustration on iPad with full desktop precision on macOS, supporting Figma/Illustrator imports and hardware-accelerated canvases.\n\nDemo catalog entry — check Linearity's website for free and Pro tiers.",
        categorySlug: "design",
        developerId: uid("dev-linearity"),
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
        initialVotes: 1,
      },
      {
        id: uid("app-bear"),
        slug: "bear",
        name: "Bear",
        tagline: "Markdown notes app with clean typography and iCloud sync.",
        description:
          "Bear offers a quiet writing environment with inline Markdown styling, nested #tags, Apple Pencil sketching, and encrypted individual notes synced through CloudKit.\n\nDemo catalog entry — verify Bear Pro pricing inside the App Store.",
        categorySlug: "writing",
        developerId: uid("dev-shiny-frog"),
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
        initialVotes: 2,
      },
      {
        id: uid("app-little-snitch"),
        slug: "little-snitch",
        name: "Little Snitch",
        tagline: "Host-based application firewall that reveals outgoing Mac connections.",
        description:
          "Little Snitch makes invisible network traffic visible. Inspect which domains and servers Mac apps contact in real time, create granular rules, and view an interactive connection map.\n\nDemo catalog entry — verify macOS compatibility and licensing on obdev.at.",
        categorySlug: "security-privacy",
        developerId: uid("dev-obdev"),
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
        initialVotes: 1,
      },
      {
        id: uid("app-copilot-money"),
        slug: "copilot-money",
        name: "Copilot Money",
        tagline: "Intelligent personal finance tracker designed natively for Apple devices.",
        description:
          "Copilot brings clean categorization, recurring bill tracking, investment monitoring, and Apple Card integration in a crisp native interface for iPhone, iPad, and Mac.\n\nDemo catalog entry — verify current subscription terms on copilot.money.",
        categorySlug: "finance",
        developerId: uid("dev-copilot"),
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
        initialVotes: 1,
      },
      {
        id: uid("app-macwhisper"),
        slug: "macwhisper",
        name: "MacWhisper",
        tagline: "Fast local audio transcription powered by Whisper on Apple Silicon.",
        description:
          "Drag and drop audio or video files—or record directly from your mic or meeting—and transcribe locally on your Mac without sending audio to external servers.\n\nDemo catalog entry — verify free vs Pro capabilities on the developer site.",
        categorySlug: "ai",
        developerId: uid("dev-goodsnooze"),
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
        initialVotes: 2,
      },
    ];

    const insertApp = (...params: unknown[]) =>
      tx.run(`
      INSERT INTO apps (
        id, slug, name, tagline, description, icon_url, screenshots, video_url,
        category_id, developer_id, submitted_by, pricing_model, price_display,
        is_price_verified, website_url, app_store_url, mac_app_store_url,
        version, last_verified_at, status, is_hidden_gem, is_demo,
        upvote_count, bookmark_count, comment_count, published_at, created_at, updated_at, launch_week, launch_announced
      ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, false, ?, ?, ?, ?, NULL, 'approved', ?, true, 0, 0, 0, ?, ?, ?, ?, true)
    `, params);
    const insertPlatform = (...params: unknown[]) =>
      tx.run(`INSERT INTO app_platforms (app_id, platform) VALUES (?, ?)`, params);
    const insertAppTag = (...params: unknown[]) =>
      tx.run(`INSERT INTO app_tags (app_id, tag_id) VALUES (?, ?)`, params);
    const insertFeatured = (...params: unknown[]) =>
      tx.run(`
      INSERT INTO featured_apps (id, app_id, featured_order, editorial_note, featured_by, featured_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `, params);

    const voterIds = [uid("usr-admin"), uid("usr-member"), uid("usr-dev")];
    const insertVote = (...params: unknown[]) =>
      tx.run(`
      INSERT INTO votes (id, user_id, app_id, created_at) VALUES (?, ?, ?, ?)
    `, params);

    for (const a of demoApps) {
      const catId = categoryIdBySlug.get(a.categorySlug)!;
      const launchOffset = launchOffsets[a.slug] ?? 0;
      const week = addWeeks(currentWeek, launchOffset);
      const pubAt = `${week}T00:00:00Z`;
      const iconUrl = `/seed/${a.slug}-icon.svg`;
      const screenshots = JSON.stringify([`/seed/${a.slug}-preview.svg`]);

      await insertApp(
        a.id,
        a.slug,
        a.name,
        a.tagline,
        a.description,
        iconUrl,
        screenshots,
        catId,
        a.developerId,
        a.developerId === uid("dev-goodsnooze") ? uid("usr-dev") : uid("usr-admin"),
        a.pricingModel,
        a.priceDisplay,
        a.websiteUrl,
        a.appStoreUrl,
        a.macAppStoreUrl,
        a.version,
        a.hiddenGem,
        pubAt,
        daysAgo(21),
        now,
        week
      );

      for (const p of a.platforms) {
        await insertPlatform(a.id, p);
      }
      for (const tName of a.tags) {
        const tid = tagIdByName.get(tName);
        if (tid) await insertAppTag(a.id, tid);
      }
      if (a.featured) {
        await insertFeatured(
          uid(`feat-${a.slug}`),
          a.id,
          a.featuredOrder,
          a.editorialNote,
          uid("usr-admin"),
          daysAgo(3)
        );
      }

      // Real votes stored in votes table so counts match database rows 1:1
      const voteCount =
        launchOffset > 0 ? 0 : Math.min(a.initialVotes, voterIds.length);
      for (let i = 0; i < voteCount; i++) {
        await insertVote(
          uid(`vote-${a.slug}-${i}`),
          voterIds[i],
          a.id,
          pubAt
        );
      }
      await tx.run("UPDATE apps SET upvote_count = ? WHERE id = ?", [voteCount,
        a.id]);
    }

    // 6. Seed bookmarks
    await tx.run(`INSERT INTO bookmarks (id, user_id, app_id, created_at) VALUES (?, ?, ?, ?)`, [uid("bm-1"), uid("usr-member"), uid("app-raycast"), daysAgo(2)]);
    await tx.run(`INSERT INTO bookmarks (id, user_id, app_id, created_at) VALUES (?, ?, ?, ?)`, [uid("bm-2"), uid("usr-member"), uid("app-halide-mark-ii"), daysAgo(1)]);
    await tx.run("UPDATE apps SET bookmark_count = 1 WHERE slug IN ('raycast', 'halide-mark-ii')");

    // 7. Seed realistic community comments
    const insertComment = (...params: unknown[]) =>
      tx.run(`
      INSERT INTO comments (id, app_id, user_id, parent_id, body, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, params);
    await insertComment(
      uid("cmt-1"),
      uid("app-raycast"),
      uid("usr-member"),
      null,
      "Window management + clipboard history alone replaced two separate menu bar utilities for me.",
      daysAgo(2),
      daysAgo(2)
    );
    await insertComment(
      uid("cmt-2"),
      uid("app-raycast"),
      uid("usr-dev"),
      uid("cmt-1"),
      "Same here — quicklinks and custom script commands make it feel like a native Unix layer for macOS.",
      daysAgo(1),
      daysAgo(1)
    );
    await insertComment(
      uid("cmt-3"),
      uid("app-things-3"),
      uid("usr-member"),
      null,
      "Still the cleanest keyboard shortcuts of any Apple task manager.",
      daysAgo(3),
      daysAgo(3)
    );
    await tx.run("UPDATE apps SET comment_count = 2 WHERE slug = 'raycast'");
    await tx.run("UPDATE apps SET comment_count = 1 WHERE slug = 'things-3'");

    // 8. Seed curated collections
    const collections = [
      {
        id: uid("col-mac-productivity"),
        slug: "best-mac-productivity-apps",
        title: "Best Mac Productivity Apps",
        description: "Keyboard-first, native utilities that respect your focus and system resources.",
        userId: uid("usr-admin"),
        curated: true,
        apps: [uid("app-raycast"), uid("app-things-3"), uid("app-craft"), uid("app-bear")],
      },
      {
        id: uid("col-dev-essentials"),
        slug: "essential-apps-for-developers",
        title: "Essential Apps for Developers",
        description: "Native editors, network inspectors, and on-device tools for building on Apple Silicon.",
        userId: uid("usr-admin"),
        curated: true,
        apps: [uid("app-nova"), uid("app-raycast"), uid("app-little-snitch"), uid("app-macwhisper")],
      },
      {
        id: uid("col-free-utilities"),
        slug: "best-free-macos-utilities",
        title: "Best Free & Open-Source Mac Apps",
        description: "Exceptional open-source and zero-cost software crafted for macOS.",
        userId: uid("usr-admin"),
        curated: true,
        apps: [uid("app-iina"), uid("app-netnewswire")],
      },
      {
        id: uid("col-alex-iphone"),
        slug: "my-favourite-iphone-apps",
        title: "My Favourite iPhone Apps",
        description: "Daily carry iOS apps with thoughtful Live Activities and tactile design.",
        userId: uid("usr-member"),
        curated: false,
        apps: [uid("app-halide-mark-ii"), uid("app-flighty"), uid("app-ivory"), uid("app-copilot-money")],
      },
    ];

    const insertCol = (...params: unknown[]) =>
      tx.run(`
      INSERT INTO collections (id, slug, title, description, user_id, is_public, is_curated, is_demo, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, true, ?, true, ?, ?)
    `, params);
    const insertColApp = (...params: unknown[]) =>
      tx.run(`
      INSERT INTO collection_apps (collection_id, app_id, sort_order, added_at)
      VALUES (?, ?, ?, ?)
    `, params);
    for (const c of collections) {
      await insertCol(
        c.id,
        c.slug,
        c.title,
        c.description,
        c.userId,
        c.curated,
        daysAgo(10),
        now
      );
      for (const [idx, appId] of c.apps.entries()) {
        await insertColApp(c.id, appId, idx, daysAgo(5));
      }
    }
  });
}
