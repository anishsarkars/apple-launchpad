import "server-only";
import crypto from "node:crypto";
import { getDb, type Db } from "@/lib/db/client";
import {
  BASE_APP_SELECT,
  hydrateAppDetail,
  hydrateAppSummaries,
  mapCategoryRow,
} from "@/lib/db/mappers";
import { slugify } from "@/lib/utils";
import type { AppSubmissionInput, AppUpdateInput } from "@/lib/validation";
import type {
  AppDetail,
  AppSummary,
  Category,
  Collection,
  Developer,
  DirectoryFilters,
  SubmissionRecord,
  Tag,
  UserProfile,
} from "@/lib/types";

export async function getCategories(): Promise<Category[]> {
  const db = await getDb();
  const rows = await db.all(`SELECT c.*,
        (SELECT COUNT(*) FROM apps a WHERE a.category_id = c.id AND a.status = 'approved') AS app_count
       FROM categories c
       ORDER BY c.sort_order ASC, c.name ASC`) as Array<Record<string, unknown>>;
  return rows.map(mapCategoryRow);
}

export async function getTags(): Promise<Tag[]> {
  const db = await getDb();
  const rows = await db.all("SELECT id, slug, name FROM tags ORDER BY name ASC") as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
  }));
}

export async function getSidebarCounts() {
  const db = await getDb();
  const row = await db.get(`SELECT
        (SELECT COUNT(*) FROM apps WHERE status = 'approved') AS total_apps,
        (SELECT COUNT(*) FROM apps WHERE status = 'approved' AND pricing_model = 'free') AS free_apps,
        (SELECT COUNT(*) FROM featured_apps fa JOIN apps a ON a.id = fa.app_id WHERE a.status = 'approved') AS featured_apps`) as Record<string, number>;

  return {
    totalApps: Number(row.total_apps ?? 0),
    freeApps: Number(row.free_apps ?? 0),
    featuredApps: Number(row.featured_apps ?? 0),
  };
}

export async function getHomeDiscoveryData(viewerId?: string | null) {
  const db = await getDb();

  // Paid promotions come first (and are labelled), then the curators' picks.
  const featuredRows = await db.all(`${BASE_APP_SELECT}
       LEFT JOIN featured_apps fa ON fa.app_id = a.id
       LEFT JOIN promotions p ON p.app_id = a.id AND now() BETWEEN p.starts_at AND p.ends_at
       WHERE a.status = 'approved' AND (fa.id IS NOT NULL OR p.id IS NOT NULL)
       ORDER BY (p.id IS NULL) ASC, p.starts_at DESC, fa.featured_order ASC, fa.featured_at DESC
       LIMIT 8`) as Array<Record<string, unknown>>;

  // Rolling 7-day vote count
  const trendingRows = await db.all(`SELECT
        a.*,
        c.slug AS category_slug,
        c.name AS category_name,
        c.description AS category_description,
        c.sort_order AS category_sort_order,
        d.slug AS developer_slug,
        d.name AS developer_name,
        d.is_verified AS developer_verified,
        (SELECT COUNT(*) FROM votes v WHERE v.app_id = a.id AND v.created_at >= now() - interval '7 days') AS weekly_votes
       FROM apps a
       JOIN categories c ON c.id = a.category_id
       JOIN developers d ON d.id = a.developer_id
       WHERE a.status = 'approved'
       ORDER BY weekly_votes DESC, a.upvote_count DESC, a.published_at DESC
       LIMIT 6`) as Array<Record<string, unknown>>;

  const popularMacRows = await db.all(`${BASE_APP_SELECT}
       WHERE a.status = 'approved'
         AND EXISTS (SELECT 1 FROM app_platforms ap WHERE ap.app_id = a.id AND ap.platform = 'macos')
       ORDER BY a.upvote_count DESC, a.published_at DESC
       LIMIT 6`) as Array<Record<string, unknown>>;

  const popularMobileRows = await db.all(`${BASE_APP_SELECT}
       WHERE a.status = 'approved'
         AND EXISTS (SELECT 1 FROM app_platforms ap WHERE ap.app_id = a.id AND ap.platform IN ('iphone', 'ipad'))
       ORDER BY a.upvote_count DESC, a.published_at DESC
       LIMIT 6`) as Array<Record<string, unknown>>;

  const recentRows = await db.all(`${BASE_APP_SELECT}
       WHERE a.status = 'approved'
       ORDER BY a.published_at DESC, a.created_at DESC
       LIMIT 6`) as Array<Record<string, unknown>>;

  const hiddenGemRows = await db.all(`${BASE_APP_SELECT}
       WHERE a.status = 'approved' AND a.is_hidden_gem = true
       ORDER BY a.upvote_count DESC, a.published_at DESC
       LIMIT 6`) as Array<Record<string, unknown>>;

  const collectionRows = await db.all(`SELECT col.*,
        u.username AS owner_username,
        u.full_name AS owner_full_name,
        u.avatar_url AS owner_avatar_url,
        (SELECT COUNT(*) FROM collection_apps ca JOIN apps a ON a.id = ca.app_id WHERE ca.collection_id = col.id AND a.status = 'approved') AS app_count
       FROM collections col
       JOIN profiles u ON u.id = col.user_id
       WHERE col.is_public = true AND col.is_curated = true
       ORDER BY col.updated_at DESC
       LIMIT 4`) as Array<Record<string, unknown>>;

  const curatedCollections: Collection[] = collectionRows.map((c) => ({
    id: String(c.id),
    slug: String(c.slug),
    title: String(c.title),
    description: String(c.description ?? ""),
    userId: String(c.user_id),
    isPublic: Boolean(c.is_public),
    isCurated: Boolean(c.is_curated),
    isDemo: Boolean(c.is_demo),
    createdAt: String(c.created_at),
    updatedAt: String(c.updated_at),
    owner: {
      id: String(c.user_id),
      username: String(c.owner_username),
      fullName: String(c.owner_full_name),
      avatarUrl: c.owner_avatar_url ? String(c.owner_avatar_url) : null,
    },
    appCount: Number(c.app_count ?? 0),
  }));

  return {
    featured: await hydrateAppSummaries(db, featuredRows, viewerId),
    trendingThisWeek: await hydrateAppSummaries(db, trendingRows, viewerId),
    popularMac: await hydrateAppSummaries(db, popularMacRows, viewerId),
    popularMobile: await hydrateAppSummaries(db, popularMobileRows, viewerId),
    recentlyAdded: await hydrateAppSummaries(db, recentRows, viewerId),
    hiddenGems: await hydrateAppSummaries(db, hiddenGemRows, viewerId),
    curatedCollections,
  };
}

export async function queryDirectory(
  filters: DirectoryFilters & { platformFilter?: string }
): Promise<{
  items: AppSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  const db = await getDb();
  const page = Math.min(10_000, Math.max(1, Math.trunc(filters.page || 1)));
  const pageSize = Math.min(48, Math.max(1, Math.trunc(filters.pageSize || 18)));
  const offset = (page - 1) * pageSize;

  const where: string[] = ["a.status = 'approved'"];
  const params: Array<string | number> = [];

  if (filters.q && filters.q.trim()) {
    const pattern = `%${filters.q.trim().toLowerCase()}%`;
    where.push(`(
      lower(a.name) LIKE ?
      OR lower(a.tagline) LIKE ?
      OR lower(a.description) LIKE ?
      OR lower(d.name) LIKE ?
      OR lower(c.name) LIKE ?
      OR EXISTS (
        SELECT 1 FROM app_tags at
        JOIN tags t ON t.id = at.tag_id
        WHERE at.app_id = a.id AND lower(t.name) LIKE ?
      )
    )`);
    params.push(pattern, pattern, pattern, pattern, pattern, pattern);
  }

  const platform = filters.platformFilter || filters.platform;
  if (platform && platform !== "all") {
    if (platform === "mobile") {
      where.push(
        `EXISTS (SELECT 1 FROM app_platforms ap WHERE ap.app_id = a.id AND ap.platform IN ('iphone', 'ipad'))`
      );
    } else {
      where.push(
        `EXISTS (SELECT 1 FROM app_platforms ap WHERE ap.app_id = a.id AND ap.platform::text = ?)`
      );
      params.push(platform);
    }
  }

  if (filters.category && filters.category !== "all") {
    where.push(`c.slug = ?`);
    params.push(filters.category);
  }

  if (filters.pricing && filters.pricing !== "all") {
    where.push(`a.pricing_model::text = ?`);
    params.push(filters.pricing);
  }

  if (filters.tag && filters.tag !== "all") {
    where.push(
      `EXISTS (SELECT 1 FROM app_tags at JOIN tags t ON t.id = at.tag_id WHERE at.app_id = a.id AND t.slug = ?)`
    );
    params.push(filters.tag);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

  const countRow = await db.get(`SELECT COUNT(*) AS total
       FROM apps a
       JOIN categories c ON c.id = a.category_id
       JOIN developers d ON d.id = a.developer_id
       ${whereSql}`, [...params]) as { total: number };
  const total = Number(countRow.total ?? 0);

  let orderSql = "weekly_votes DESC, a.upvote_count DESC, a.published_at DESC";
  switch (filters.sort) {
    case "popular":
      orderSql = "(a.upvote_count * 2 + a.bookmark_count + a.comment_count) DESC, a.published_at DESC";
      break;
    case "recent":
      orderSql = "a.published_at DESC, a.created_at DESC";
      break;
    case "most_voted":
      orderSql = "a.upvote_count DESC, a.published_at DESC";
      break;
    case "alphabetical":
      orderSql = "lower(a.name) ASC";
      break;
    case "trending":
    default:
      orderSql = "weekly_votes DESC, a.upvote_count DESC, a.published_at DESC";
      break;
  }

  const rows = await db.all(`SELECT
        a.*,
        c.slug AS category_slug,
        c.name AS category_name,
        c.description AS category_description,
        c.sort_order AS category_sort_order,
        d.slug AS developer_slug,
        d.name AS developer_name,
        d.is_verified AS developer_verified,
        (SELECT COUNT(*) FROM votes v WHERE v.app_id = a.id AND v.created_at >= now() - interval '7 days') AS weekly_votes
       FROM apps a
       JOIN categories c ON c.id = a.category_id
       JOIN developers d ON d.id = a.developer_id
       ${whereSql}
       ORDER BY ${orderSql}
       LIMIT ? OFFSET ?`, [...params, pageSize, offset]) as Array<Record<string, unknown>>;

  return {
    items: await hydrateAppSummaries(db, rows, filters.viewerId),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function searchAutocomplete(query: string, limit = 6) {
  const db = await getDb();
  const q = query.trim().toLowerCase();
  if (!q) {
    return { apps: [], categories: [], developers: [], tags: [] };
  }
  const pattern = `%${q}%`;

  const apps = await db.all(`SELECT a.id, a.slug, a.name, a.tagline, a.icon_url, c.name AS category_name
       FROM apps a
       JOIN categories c ON c.id = a.category_id
       WHERE a.status = 'approved'
         AND (lower(a.name) LIKE ? OR lower(a.tagline) LIKE ? OR lower(c.name) LIKE ?)
       ORDER BY a.upvote_count DESC
       LIMIT ?`, [pattern, pattern, pattern, limit]) as Array<{
    id: string;
    slug: string;
    name: string;
    tagline: string;
    icon_url: string;
    category_name: string;
  }>;

  const categories = await db.all(`SELECT id, slug, name FROM categories WHERE lower(name) LIKE ? ORDER BY sort_order ASC LIMIT 4`, [pattern]) as Array<{ id: string; slug: string; name: string }>;

  const developers = await db.all(`SELECT id, slug, name FROM developers WHERE lower(name) LIKE ? ORDER BY name ASC LIMIT 4`, [pattern]) as Array<{ id: string; slug: string; name: string }>;

  const tags = await db.all(`SELECT id, slug, name FROM tags WHERE lower(name) LIKE ? ORDER BY name ASC LIMIT 4`, [pattern]) as Array<{ id: string; slug: string; name: string }>;

  return {
    apps: apps.map((a) => ({ ...a })),
    categories: categories.map((c) => ({ ...c })),
    developers: developers.map((d) => ({ ...d })),
    tags: tags.map((t) => ({ ...t })),
  };
}

export async function getAppBySlug(
  slug: string,
  viewer?: UserProfile | null
): Promise<AppDetail | null> {
  const db = await getDb();
  const row = await db.get(`${BASE_APP_SELECT}
       WHERE a.slug = ?`, [slug]) as Record<string, unknown> | undefined;

  if (!row) return null;

  const detail = await hydrateAppDetail(db, row, viewer?.id);
  if (detail.status === "approved") {
    return detail;
  }

  const isOwner =
    viewer &&
    (viewer.role === "admin" ||
      detail.submittedBy === viewer.id ||
      (detail.developerFull.ownerUserId === viewer.id &&
        detail.developerFull.isVerified));

  return isOwner ? detail : null;
}

export async function getAppById(id: string, viewerId?: string | null): Promise<AppDetail | null> {
  const db = await getDb();
  const row = await db.get(`${BASE_APP_SELECT} WHERE a.id = ?`, [id]) as Record<string, unknown> | undefined;
  if (!row) return null;
  return await hydrateAppDetail(db, row, viewerId);
}

export async function getRelatedApps(
  appId: string,
  categoryId: string,
  viewerId?: string | null
): Promise<AppSummary[]> {
  const db = await getDb();
  const rows = await db.all(`${BASE_APP_SELECT}
       WHERE a.status = 'approved' AND a.id != ? AND a.category_id = ?
       ORDER BY a.upvote_count DESC
       LIMIT 4`, [appId, categoryId]) as Array<Record<string, unknown>>;
  return await hydrateAppSummaries(db, rows, viewerId);
}

export function canUserEditApp(user: UserProfile, app: AppDetail): boolean {
  if (user.role === "admin") return true;
  if (
    app.developerFull.ownerUserId === user.id &&
    app.developerFull.isVerified
  ) {
    return true;
  }
  if (
    app.submittedBy === user.id &&
    (app.status === "draft" ||
      app.status === "pending" ||
      app.status === "rejected")
  ) {
    return true;
  }
  return false;
}

/** The submitter or the verified developer can promote a published app. */
export function canPromoteApp(user: UserProfile, app: AppDetail): boolean {
  return (
    app.status === "approved" &&
    (app.submittedBy === user.id ||
      (app.developerFull.ownerUserId === user.id &&
        app.developerFull.isVerified))
  );
}

async function findCategoryId(db: Db, idOrSlug: string) {
  const row = await db.get<{ id: string }>(
    "SELECT id FROM categories WHERE id::text = ? OR slug = ?",
    [idOrSlug, idOrSlug]
  );
  return row?.id;
}

/** Two apps may share a name, so a taken slug gets a short suffix. */
async function availableSlug(db: Db, name: string): Promise<string> {
  const base = slugify(name) || "app";
  const taken = await db.get("SELECT 1 FROM apps WHERE slug = ?", [base]);
  return taken ? `${base}-${crypto.randomUUID().slice(0, 6)}` : base;
}

async function replacePlatforms(db: Db, appId: string, platforms: string[]) {
  await db.run("DELETE FROM app_platforms WHERE app_id = ?", [appId]);
  for (const platform of new Set(platforms)) {
    await db.run("INSERT INTO app_platforms (app_id, platform) VALUES (?, ?)", [
      appId,
      platform,
    ]);
  }
}

async function replaceTags(db: Db, appId: string, tags: string[]) {
  await db.run("DELETE FROM app_tags WHERE app_id = ?", [appId]);
  for (const tag of tags) {
    const slug = slugify(tag);
    if (!slug) continue;
    await db.run(
      "INSERT INTO tags (slug, name) VALUES (?, ?) ON CONFLICT DO NOTHING",
      [slug, tag.trim()]
    );
    await db.run(
      `INSERT INTO app_tags (app_id, tag_id)
       SELECT ?, id FROM tags WHERE slug = ?
       ON CONFLICT DO NOTHING`,
      [appId, slug]
    );
  }
}

async function notifyAdminsOfSubmission(
  db: Db,
  user: UserProfile,
  appName: string
) {
  await db.run(
    `INSERT INTO notifications (user_id, type, title, body, link_url)
     SELECT id, 'submission_new', ?, ?, '/admin'
     FROM profiles WHERE role = 'admin' AND status = 'active'`,
    [
      `New app submission: ${appName}`,
      `${user.fullName} (@${user.username}) submitted ${appName} for review.`,
    ]
  );
}

export async function createSubmission(
  user: UserProfile,
  input: AppSubmissionInput
): Promise<{ app: AppDetail } | { error: string }> {
  const db = await getDb();

  const duplicate = await db.get<{ name: string }>(
    `SELECT name FROM apps
     WHERE lower(rtrim(website_url, '/')) = lower(rtrim(?, '/'))
       AND (status IN ('pending', 'approved') OR submitted_by = ?)`,
    [input.websiteUrl, user.id]
  );
  if (duplicate) {
    return {
      error: `An app with this website is already listed or in review (${duplicate.name}).`,
    };
  }

  const categoryId = await findCategoryId(db, input.categoryId);
  if (!categoryId) return { error: "Selected category does not exist." };

  const appId = crypto.randomUUID();
  await db.tx(async (tx) => {
    const devSlug =
      slugify(input.developerName) || `dev-${appId.slice(0, 6)}`;
    let developer = await tx.get<{ id: string }>(
      "SELECT id FROM developers WHERE slug = ? OR lower(name) = lower(?)",
      [devSlug, input.developerName]
    );
    developer ??= await tx.get<{ id: string }>(
      `INSERT INTO developers (owner_user_id, slug, name, website_url)
       VALUES (?, ?, ?, ?) RETURNING id`,
      [
        user.id,
        devSlug,
        input.developerName,
        input.developerWebsiteUrl || input.websiteUrl,
      ]
    );

    await tx.run(
      `INSERT INTO apps (
        id, slug, name, tagline, description, icon_url, screenshots, video_url,
        category_id, developer_id, submitted_by, pricing_model, price_display,
        website_url, app_store_url, mac_app_store_url, version, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        appId,
        await availableSlug(tx, input.name),
        input.name,
        input.tagline,
        input.description,
        input.iconUrl,
        JSON.stringify(input.screenshots),
        input.videoUrl || null,
        categoryId,
        developer!.id,
        user.id,
        input.pricingModel,
        input.priceDisplay || null,
        input.websiteUrl,
        input.appStoreUrl || null,
        input.macAppStoreUrl || null,
        input.version || null,
        input.submitMode,
      ]
    );
    await replacePlatforms(tx, appId, input.platforms);
    await replaceTags(tx, appId, input.tags);
    await tx.run(
      `INSERT INTO submissions (app_id, submitter_id, status, submission_notes)
       VALUES (?, ?, ?, ?)`,
      [appId, user.id, input.submitMode, input.submissionNotes]
    );
    if (input.submitMode === "pending") {
      await notifyAdminsOfSubmission(tx, user, input.name);
    }
  });

  return { app: (await getAppById(appId, user.id))! };
}

export async function updateAppDetails(
  actor: UserProfile,
  appId: string,
  input: AppUpdateInput
): Promise<{ app: AppDetail; resubmitted: boolean } | { error: string }> {
  const db = await getDb();
  const existing = await getAppById(appId, actor.id);
  if (!existing) return { error: "Application not found." };
  if (!canUserEditApp(actor, existing)) {
    return { error: "You do not have permission to edit this application." };
  }

  const categoryId = input.categoryId
    ? await findCategoryId(db, input.categoryId)
    : existing.category.id;
  if (!categoryId) return { error: "Selected category not found." };

  // Saving a draft or a rejected app can send it (back) to review. Every other
  // status only changes through an administrator.
  const canResubmit =
    existing.status === "draft" || existing.status === "rejected";
  const nextStatus =
    canResubmit && input.submitMode ? input.submitMode : existing.status;
  const resubmitted = canResubmit && nextStatus === "pending";
  const optional = (next: string | undefined, current: string | null) =>
    next === undefined ? current : next || null;

  await db.tx(async (tx) => {
    await tx.run(
      `UPDATE apps SET
        name = ?, tagline = ?, description = ?, icon_url = ?, screenshots = ?,
        video_url = ?, category_id = ?, pricing_model = ?, price_display = ?,
        website_url = ?, app_store_url = ?, mac_app_store_url = ?, version = ?,
        status = ?
       WHERE id = ?`,
      [
        input.name ?? existing.name,
        input.tagline ?? existing.tagline,
        input.description ?? existing.description,
        input.iconUrl ?? existing.iconUrl,
        JSON.stringify(input.screenshots ?? existing.screenshots),
        optional(input.videoUrl, existing.videoUrl),
        categoryId,
        input.pricingModel ?? existing.pricingModel,
        optional(input.priceDisplay, existing.priceDisplay),
        input.websiteUrl ?? existing.websiteUrl,
        optional(input.appStoreUrl, existing.appStoreUrl),
        optional(input.macAppStoreUrl, existing.macAppStoreUrl),
        optional(input.version, existing.version),
        nextStatus,
        appId,
      ]
    );
    if (input.platforms) await replacePlatforms(tx, appId, input.platforms);
    if (input.tags) await replaceTags(tx, appId, input.tags);
    if (nextStatus !== existing.status) {
      await tx.run("UPDATE submissions SET status = ? WHERE app_id = ?", [
        nextStatus,
        appId,
      ]);
    }
    if (resubmitted) {
      await notifyAdminsOfSubmission(tx, actor, input.name ?? existing.name);
    }
  });

  return { app: (await getAppById(appId, actor.id))!, resubmitted };
}


export async function getUserSubmissions(userId: string): Promise<SubmissionRecord[]> {
  const db = await getDb();
  const rows = await db.all(`SELECT s.*, u.username, u.full_name, u.avatar_url, u.bio, u.website_url, u.twitter_handle, u.github_handle, u.role, u.created_at AS user_created_at
       FROM submissions s
       JOIN profiles u ON u.id = s.submitter_id
       WHERE s.submitter_id = ?
       ORDER BY s.updated_at DESC`, [userId]) as Array<Record<string, unknown>>;

  const records = await Promise.all(
    rows.map(async (r) => {
      const app = await getAppById(String(r.app_id), userId);
      if (!app) return null;
      return {
        id: String(r.id),
        appId: String(r.app_id),
        submitterId: String(r.submitter_id),
        status: r.status as SubmissionRecord["status"],
        submissionNotes: String(r.submission_notes ?? ""),
        reviewerId: r.reviewer_id ? String(r.reviewer_id) : null,
        reviewerNotes: String(r.reviewer_notes ?? ""),
        reviewedAt: r.reviewed_at ? String(r.reviewed_at) : null,
        createdAt: String(r.created_at),
        updatedAt: String(r.updated_at),
        app,
        submitter: {
          id: String(r.submitter_id),
          username: String(r.username),
          fullName: String(r.full_name),
          avatarUrl: r.avatar_url ? String(r.avatar_url) : null,
          bio: String(r.bio ?? ""),
          websiteUrl: r.website_url ? String(r.website_url) : null,
          twitterHandle: r.twitter_handle ? String(r.twitter_handle) : null,
          githubHandle: r.github_handle ? String(r.github_handle) : null,
          role: r.role as UserProfile["role"],
          createdAt: String(r.user_created_at),
        },
      };
    })
  );
  return records.filter((item): item is SubmissionRecord => item !== null);
}

export async function getDevelopers(): Promise<Developer[]> {
  const db = await getDb();
  const rows = await db.all(`SELECT d.*,
        (SELECT COUNT(*) FROM apps a WHERE a.developer_id = d.id AND a.status = 'approved') AS app_count
       FROM developers d
       WHERE EXISTS (SELECT 1 FROM apps a WHERE a.developer_id = d.id AND a.status = 'approved')
       ORDER BY app_count DESC, d.name ASC`) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    ownerUserId: r.owner_user_id ? String(r.owner_user_id) : null,
    slug: String(r.slug),
    name: String(r.name),
    avatarUrl: r.avatar_url ? String(r.avatar_url) : null,
    description: String(r.description ?? ""),
    websiteUrl: r.website_url ? String(r.website_url) : null,
    twitterUrl: r.twitter_url ? String(r.twitter_url) : null,
    githubUrl: r.github_url ? String(r.github_url) : null,
    isVerified: Boolean(r.is_verified),
    isDemo: Boolean(r.is_demo),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
    appCount: Number(r.app_count ?? 0),
  }));
}

export async function getDeveloperBySlug(slug: string, viewerId?: string | null) {
  const db = await getDb();
  const row = await db.get("SELECT * FROM developers WHERE slug = ?", [slug]) as Record<string, unknown> | undefined;
  if (!row) return null;

  const appRows = await db.all(`${BASE_APP_SELECT}
       WHERE a.developer_id = ? AND a.status = 'approved'
       ORDER BY a.upvote_count DESC, a.published_at DESC`, [String(row.id)]) as Array<Record<string, unknown>>;

  const apps = await hydrateAppSummaries(db, appRows, viewerId);
  const platformSet = new Set<AppSummary["platforms"][number]>();
  for (const app of apps) {
    for (const p of app.platforms) platformSet.add(p);
  }

  const developer: Developer = {
    id: String(row.id),
    ownerUserId: row.owner_user_id ? String(row.owner_user_id) : null,
    slug: String(row.slug),
    name: String(row.name),
    avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
    description: String(row.description ?? ""),
    websiteUrl: row.website_url ? String(row.website_url) : null,
    twitterUrl: row.twitter_url ? String(row.twitter_url) : null,
    githubUrl: row.github_url ? String(row.github_url) : null,
    isVerified: Boolean(row.is_verified),
    isDemo: Boolean(row.is_demo),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    appCount: apps.length,
    platforms: Array.from(platformSet),
  };

  return { developer, apps };
}

export async function updateDeveloperProfile(
  actor: UserProfile,
  developerId: string,
  input: {
    name?: string;
    description?: string;
    websiteUrl?: string;
    twitterUrl?: string;
    githubUrl?: string;
    avatarUrl?: string;
  }
): Promise<{ developer: Developer } | { error: string }> {
  const db = await getDb();
  const row = await db.get("SELECT * FROM developers WHERE id = ?", [developerId]) as Record<string, unknown> | undefined;
  if (!row) return { error: "Developer profile not found." };

  const isAuthorized =
    actor.role === "admin" ||
    (row.owner_user_id === actor.id && Boolean(row.is_verified));
  if (!isAuthorized) {
    return {
      error: "Only verified developer owners or administrators can update this profile.",
    };
  }

  const now = new Date().toISOString();
  await db.run(`UPDATE developers SET
      name = ?,
      description = ?,
      website_url = ?,
      twitter_url = ?,
      github_url = ?,
      avatar_url = ?,
      updated_at = ?
     WHERE id = ?`, [input.name ?? String(row.name),
    input.description !== undefined ? input.description : String(row.description ?? ""),
    input.websiteUrl !== undefined ? input.websiteUrl || null : (row.website_url as string | null),
    input.twitterUrl !== undefined ? input.twitterUrl || null : (row.twitter_url as string | null),
    input.githubUrl !== undefined ? input.githubUrl || null : (row.github_url as string | null),
    input.avatarUrl !== undefined ? input.avatarUrl || null : (row.avatar_url as string | null),
    now,
    developerId]);

  const updated = (await getDeveloperBySlug(String(row.slug), actor.id))!;
  return { developer: updated.developer };
}

export async function getSitemapApps() {
  const db = await getDb();
  return db.all<{ slug: string; updated_at: string }>(
    "SELECT slug, updated_at FROM apps WHERE status = 'approved' ORDER BY published_at DESC LIMIT 40000"
  );
}
