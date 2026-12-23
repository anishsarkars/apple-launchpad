import "server-only";
import crypto from "node:crypto";
import { getSqliteDb } from "@/lib/db/sqlite";
import {
  BASE_APP_SELECT,
  hydrateAppDetail,
  hydrateAppSummaries,
  mapCategoryRow,
} from "@/lib/db/mappers";
import { slugify } from "@/lib/utils";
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

export function getCategories(): Category[] {
  const db = getSqliteDb();
  const rows = db
    .prepare(
      `SELECT c.*,
        (SELECT COUNT(*) FROM apps a WHERE a.category_id = c.id AND a.status = 'approved') AS app_count
       FROM categories c
       ORDER BY c.sort_order ASC, c.name ASC`
    )
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapCategoryRow);
}

export function getTags(): Tag[] {
  const db = getSqliteDb();
  const rows = db
    .prepare("SELECT id, slug, name FROM tags ORDER BY name ASC")
    .all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
  }));
}

export function getSidebarCounts() {
  const db = getSqliteDb();
  const row = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM apps WHERE status = 'approved') AS total_apps,
        (SELECT COUNT(*) FROM apps WHERE status = 'approved' AND pricing_model = 'free') AS free_apps,
        (SELECT COUNT(*) FROM featured_apps fa JOIN apps a ON a.id = fa.app_id WHERE a.status = 'approved') AS featured_apps`
    )
    .get() as Record<string, number>;

  return {
    totalApps: Number(row.total_apps ?? 0),
    freeApps: Number(row.free_apps ?? 0),
    featuredApps: Number(row.featured_apps ?? 0),
  };
}

export function getHomeDiscoveryData(viewerId?: string | null) {
  const db = getSqliteDb();

  const featuredRows = db
    .prepare(
      `${BASE_APP_SELECT}
       JOIN featured_apps fa ON fa.app_id = a.id
       WHERE a.status = 'approved'
       ORDER BY fa.featured_order ASC, fa.featured_at DESC
       LIMIT 6`
    )
    .all() as Array<Record<string, unknown>>;

  // Rolling 7-day vote count
  const trendingRows = db
    .prepare(
      `SELECT
        a.*,
        c.slug AS category_slug,
        c.name AS category_name,
        c.description AS category_description,
        c.sort_order AS category_sort_order,
        d.slug AS developer_slug,
        d.name AS developer_name,
        d.is_verified AS developer_verified,
        (SELECT COUNT(*) FROM votes v WHERE v.app_id = a.id AND v.created_at >= datetime('now', '-7 days')) AS weekly_votes
       FROM apps a
       JOIN categories c ON c.id = a.category_id
       JOIN developers d ON d.id = a.developer_id
       WHERE a.status = 'approved'
       ORDER BY weekly_votes DESC, a.upvote_count DESC, a.published_at DESC
       LIMIT 6`
    )
    .all() as Array<Record<string, unknown>>;

  const popularMacRows = db
    .prepare(
      `${BASE_APP_SELECT}
       WHERE a.status = 'approved'
         AND EXISTS (SELECT 1 FROM app_platforms ap WHERE ap.app_id = a.id AND ap.platform = 'macos')
       ORDER BY a.upvote_count DESC, a.published_at DESC
       LIMIT 6`
    )
    .all() as Array<Record<string, unknown>>;

  const popularMobileRows = db
    .prepare(
      `${BASE_APP_SELECT}
       WHERE a.status = 'approved'
         AND EXISTS (SELECT 1 FROM app_platforms ap WHERE ap.app_id = a.id AND ap.platform IN ('iphone', 'ipad'))
       ORDER BY a.upvote_count DESC, a.published_at DESC
       LIMIT 6`
    )
    .all() as Array<Record<string, unknown>>;

  const recentRows = db
    .prepare(
      `${BASE_APP_SELECT}
       WHERE a.status = 'approved'
       ORDER BY a.published_at DESC, a.created_at DESC
       LIMIT 6`
    )
    .all() as Array<Record<string, unknown>>;

  const hiddenGemRows = db
    .prepare(
      `${BASE_APP_SELECT}
       WHERE a.status = 'approved' AND a.is_hidden_gem = 1
       ORDER BY a.upvote_count DESC, a.published_at DESC
       LIMIT 6`
    )
    .all() as Array<Record<string, unknown>>;

  const collectionRows = db
    .prepare(
      `SELECT col.*,
        u.username AS owner_username,
        u.full_name AS owner_full_name,
        u.avatar_url AS owner_avatar_url,
        (SELECT COUNT(*) FROM collection_apps ca JOIN apps a ON a.id = ca.app_id WHERE ca.collection_id = col.id AND a.status = 'approved') AS app_count
       FROM collections col
       JOIN users u ON u.id = col.user_id
       WHERE col.is_public = 1 AND col.is_curated = 1
       ORDER BY col.updated_at DESC
       LIMIT 4`
    )
    .all() as Array<Record<string, unknown>>;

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
    featured: hydrateAppSummaries(db, featuredRows, viewerId),
    trendingThisWeek: hydrateAppSummaries(db, trendingRows, viewerId),
    popularMac: hydrateAppSummaries(db, popularMacRows, viewerId),
    popularMobile: hydrateAppSummaries(db, popularMobileRows, viewerId),
    recentlyAdded: hydrateAppSummaries(db, recentRows, viewerId),
    hiddenGems: hydrateAppSummaries(db, hiddenGemRows, viewerId),
    curatedCollections,
  };
}

export function queryDirectory(
  filters: DirectoryFilters & { platformFilter?: string }
): {
  items: AppSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
} {
  const db = getSqliteDb();
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, filters.pageSize ?? 18));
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
        `EXISTS (SELECT 1 FROM app_platforms ap WHERE ap.app_id = a.id AND ap.platform = ?)`
      );
      params.push(platform);
    }
  }

  if (filters.category && filters.category !== "all") {
    where.push(`c.slug = ?`);
    params.push(filters.category);
  }

  if (filters.pricing && filters.pricing !== "all") {
    where.push(`a.pricing_model = ?`);
    params.push(filters.pricing);
  }

  if (filters.tag && filters.tag !== "all") {
    where.push(
      `EXISTS (SELECT 1 FROM app_tags at JOIN tags t ON t.id = at.tag_id WHERE at.app_id = a.id AND t.slug = ?)`
    );
    params.push(filters.tag);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

  const countRow = db
    .prepare(
      `SELECT COUNT(*) AS total
       FROM apps a
       JOIN categories c ON c.id = a.category_id
       JOIN developers d ON d.id = a.developer_id
       ${whereSql}`
    )
    .get(...params) as { total: number };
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

  const rows = db
    .prepare(
      `SELECT
        a.*,
        c.slug AS category_slug,
        c.name AS category_name,
        c.description AS category_description,
        c.sort_order AS category_sort_order,
        d.slug AS developer_slug,
        d.name AS developer_name,
        d.is_verified AS developer_verified,
        (SELECT COUNT(*) FROM votes v WHERE v.app_id = a.id AND v.created_at >= datetime('now', '-7 days')) AS weekly_votes
       FROM apps a
       JOIN categories c ON c.id = a.category_id
       JOIN developers d ON d.id = a.developer_id
       ${whereSql}
       ORDER BY ${orderSql}
       LIMIT ? OFFSET ?`
    )
    .all(...params, pageSize, offset) as Array<Record<string, unknown>>;

  return {
    items: hydrateAppSummaries(db, rows, filters.viewerId),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export function searchAutocomplete(query: string, limit = 6) {
  const db = getSqliteDb();
  const q = query.trim().toLowerCase();
  if (!q) {
    return { apps: [], categories: [], developers: [], tags: [] };
  }
  const pattern = `%${q}%`;

  const apps = db
    .prepare(
      `SELECT a.id, a.slug, a.name, a.tagline, a.icon_url, c.name AS category_name
       FROM apps a
       JOIN categories c ON c.id = a.category_id
       WHERE a.status = 'approved'
         AND (lower(a.name) LIKE ? OR lower(a.tagline) LIKE ? OR lower(c.name) LIKE ?)
       ORDER BY a.upvote_count DESC
       LIMIT ?`
    )
    .all(pattern, pattern, pattern, limit) as Array<{
    id: string;
    slug: string;
    name: string;
    tagline: string;
    icon_url: string;
    category_name: string;
  }>;

  const categories = db
    .prepare(
      `SELECT id, slug, name FROM categories WHERE lower(name) LIKE ? ORDER BY sort_order ASC LIMIT 4`
    )
    .all(pattern) as Array<{ id: string; slug: string; name: string }>;

  const developers = db
    .prepare(
      `SELECT id, slug, name FROM developers WHERE lower(name) LIKE ? ORDER BY name ASC LIMIT 4`
    )
    .all(pattern) as Array<{ id: string; slug: string; name: string }>;

  const tags = db
    .prepare(
      `SELECT id, slug, name FROM tags WHERE lower(name) LIKE ? ORDER BY name ASC LIMIT 4`
    )
    .all(pattern) as Array<{ id: string; slug: string; name: string }>;

  return {
    apps: apps.map((a) => ({ ...a })),
    categories: categories.map((c) => ({ ...c })),
    developers: developers.map((d) => ({ ...d })),
    tags: tags.map((t) => ({ ...t })),
  };
}

export function getAppBySlug(
  slug: string,
  viewer?: UserProfile | null
): AppDetail | null {
  const db = getSqliteDb();
  const row = db
    .prepare(
      `${BASE_APP_SELECT}
       WHERE a.slug = ?`
    )
    .get(slug) as Record<string, unknown> | undefined;

  if (!row) return null;

  const detail = hydrateAppDetail(db, row, viewer?.id);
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

export function getAppById(id: string, viewerId?: string | null): AppDetail | null {
  const db = getSqliteDb();
  const row = db
    .prepare(`${BASE_APP_SELECT} WHERE a.id = ?`)
    .get(id) as Record<string, unknown> | undefined;
  if (!row) return null;
  return hydrateAppDetail(db, row, viewerId);
}

export function getRelatedApps(
  appId: string,
  categoryId: string,
  viewerId?: string | null
): AppSummary[] {
  const db = getSqliteDb();
  const rows = db
    .prepare(
      `${BASE_APP_SELECT}
       WHERE a.status = 'approved' AND a.id != ? AND a.category_id = ?
       ORDER BY a.upvote_count DESC
       LIMIT 4`
    )
    .all(appId, categoryId) as Array<Record<string, unknown>>;
  return hydrateAppSummaries(db, rows, viewerId);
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
    (app.status === "draft" || app.status === "pending")
  ) {
    return true;
  }
  return false;
}

export function createSubmission(
  user: UserProfile,
  input: {
    name: string;
    tagline: string;
    description: string;
    iconUrl: string;
    screenshots: string[];
    videoUrl?: string;
    platforms: string[];
    categoryId: string;
    pricingModel: string;
    priceDisplay?: string;
    websiteUrl: string;
    appStoreUrl?: string;
    macAppStoreUrl?: string;
    developerName: string;
    developerWebsiteUrl?: string;
    version?: string;
    tags: string[];
    submissionNotes?: string;
    submitMode: "draft" | "pending";
  }
): { app: AppDetail } | { error: string } {
  const db = getSqliteDb();
  const baseSlug = slugify(input.name);
  if (!baseSlug) return { error: "App name must contain letters or numbers." };

  const duplicateName = db
    .prepare("SELECT id, name FROM apps WHERE slug = ? OR lower(website_url) = lower(?)")
    .get(baseSlug, input.websiteUrl) as { id: string; name: string } | undefined;

  if (duplicateName) {
    return {
      error: `An application with a matching name or website already exists (${duplicateName.name}).`,
    };
  }

  const categoryExists = db
    .prepare("SELECT id FROM categories WHERE id = ? OR slug = ?")
    .get(input.categoryId, input.categoryId) as { id: string } | undefined;
  if (!categoryExists) {
    return { error: "Selected category does not exist." };
  }

  const now = new Date().toISOString();
  const appId = `app-${crypto.randomUUID()}`;
  const devSlug = slugify(input.developerName) || `dev-${crypto.randomUUID().slice(0, 6)}`;

  db.exec("BEGIN");
  try {
    let devRow = db
      .prepare("SELECT id FROM developers WHERE slug = ? OR lower(name) = lower(?)")
      .get(devSlug, input.developerName) as { id: string } | undefined;

    if (!devRow) {
      const devId = `dev-${crypto.randomUUID()}`;
      db.prepare(
        `INSERT INTO developers (id, owner_user_id, slug, name, description, website_url, is_verified, is_demo, created_at, updated_at)
         VALUES (?, ?, ?, ?, '', ?, 0, 0, ?, ?)`
      ).run(
        devId,
        user.id,
        devSlug,
        input.developerName,
        input.developerWebsiteUrl || input.websiteUrl,
        now,
        now
      );
      devRow = { id: devId };
    }

    db.prepare(
      `INSERT INTO apps (
        id, slug, name, tagline, description, icon_url, screenshots, video_url,
        category_id, developer_id, submitted_by, pricing_model, price_display,
        is_price_verified, website_url, app_store_url, mac_app_store_url,
        version, status, is_hidden_gem, is_demo, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, 0, 0, ?, ?)`
    ).run(
      appId,
      baseSlug,
      input.name,
      input.tagline,
      input.description,
      input.iconUrl,
      JSON.stringify(input.screenshots),
      input.videoUrl || null,
      categoryExists.id,
      devRow.id,
      user.id,
      input.pricingModel,
      input.priceDisplay || null,
      input.websiteUrl,
      input.appStoreUrl || null,
      input.macAppStoreUrl || null,
      input.version || null,
      input.submitMode,
      now,
      now
    );

    const insertPlat = db.prepare(
      "INSERT OR IGNORE INTO app_platforms (app_id, platform) VALUES (?, ?)"
    );
    for (const p of input.platforms) {
      insertPlat.run(appId, p);
    }

    const insertTag = db.prepare(
      "INSERT OR IGNORE INTO tags (id, slug, name) VALUES (?, ?, ?)"
    );
    const insertAppTag = db.prepare(
      "INSERT OR IGNORE INTO app_tags (app_id, tag_id) VALUES (?, ?)"
    );
    for (const rawTag of input.tags) {
      const tagSlug = slugify(rawTag);
      if (!tagSlug) continue;
      const existingTag = db
        .prepare("SELECT id FROM tags WHERE slug = ?")
        .get(tagSlug) as { id: string } | undefined;
      const tagId = existingTag?.id || `tag-${tagSlug}`;
      if (!existingTag) {
        insertTag.run(tagId, tagSlug, rawTag.trim());
      }
      insertAppTag.run(appId, tagId);
    }

    db.prepare(
      `INSERT INTO submissions (id, app_id, submitter_id, status, submission_notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      `sub-${crypto.randomUUID()}`,
      appId,
      user.id,
      input.submitMode,
      input.submissionNotes || "",
      now,
      now
    );

    if (input.submitMode === "pending") {
      const admins = db
        .prepare("SELECT id FROM users WHERE role = 'admin' AND status = 'active'")
        .all() as Array<{ id: string }>;
      const insertNotif = db.prepare(
        `INSERT INTO notifications (id, user_id, type, title, body, link_url, is_read, created_at)
         VALUES (?, ?, 'submission_new', ?, ?, '/admin', 0, ?)`
      );
      for (const admin of admins) {
        insertNotif.run(
          `notif-${crypto.randomUUID()}`,
          admin.id,
          `New app submission: ${input.name}`,
          `${user.fullName} (@${user.username}) submitted ${input.name} for review.`,
          now
        );
      }
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  const created = getAppById(appId, user.id)!;
  return { app: created };
}

export function updateAppDetails(
  actor: UserProfile,
  appId: string,
  input: Partial<{
    name: string;
    tagline: string;
    description: string;
    iconUrl: string;
    screenshots: string[];
    videoUrl: string;
    platforms: string[];
    categoryId: string;
    pricingModel: string;
    priceDisplay: string;
    websiteUrl: string;
    appStoreUrl: string;
    macAppStoreUrl: string;
    version: string;
    tags: string[];
    submitMode: "draft" | "pending";
  }>
): { app: AppDetail } | { error: string } {
  const db = getSqliteDb();
  const existing = getAppById(appId, actor.id);
  if (!existing) return { error: "Application not found." };
  if (!canUserEditApp(actor, existing)) {
    return { error: "You do not have permission to edit this application." };
  }

  const now = new Date().toISOString();
  db.exec("BEGIN");
  try {
    let nextCategoryId = existing.category.id;
    if (input.categoryId) {
      const cat = db
        .prepare("SELECT id FROM categories WHERE id = ? OR slug = ?")
        .get(input.categoryId, input.categoryId) as { id: string } | undefined;
      if (!cat) {
        db.exec("ROLLBACK");
        return { error: "Selected category not found." };
      }
      nextCategoryId = cat.id;
    }

    const nextStatus =
      input.submitMode && existing.status === "draft"
        ? input.submitMode
        : existing.status;

    db.prepare(
      `UPDATE apps SET
        name = ?,
        tagline = ?,
        description = ?,
        icon_url = ?,
        screenshots = ?,
        video_url = ?,
        category_id = ?,
        pricing_model = ?,
        price_display = ?,
        website_url = ?,
        app_store_url = ?,
        mac_app_store_url = ?,
        version = ?,
        status = ?,
        updated_at = ?
       WHERE id = ?`
    ).run(
      input.name ?? existing.name,
      input.tagline ?? existing.tagline,
      input.description ?? existing.description,
      input.iconUrl ?? existing.iconUrl,
      JSON.stringify(input.screenshots ?? existing.screenshots),
      input.videoUrl !== undefined ? input.videoUrl || null : existing.videoUrl,
      nextCategoryId,
      input.pricingModel ?? existing.pricingModel,
      input.priceDisplay !== undefined
        ? input.priceDisplay || null
        : existing.priceDisplay,
      input.websiteUrl ?? existing.websiteUrl,
      input.appStoreUrl !== undefined
        ? input.appStoreUrl || null
        : existing.appStoreUrl,
      input.macAppStoreUrl !== undefined
        ? input.macAppStoreUrl || null
        : existing.macAppStoreUrl,
      input.version !== undefined ? input.version || null : existing.version,
      nextStatus,
      now,
      appId
    );

    if (input.platforms && input.platforms.length > 0) {
      db.prepare("DELETE FROM app_platforms WHERE app_id = ?").run(appId);
      const insertPlat = db.prepare(
        "INSERT OR IGNORE INTO app_platforms (app_id, platform) VALUES (?, ?)"
      );
      for (const p of input.platforms) {
        insertPlat.run(appId, p);
      }
    }

    if (input.tags) {
      db.prepare("DELETE FROM app_tags WHERE app_id = ?").run(appId);
      const insertTag = db.prepare(
        "INSERT OR IGNORE INTO tags (id, slug, name) VALUES (?, ?, ?)"
      );
      const insertAppTag = db.prepare(
        "INSERT OR IGNORE INTO app_tags (app_id, tag_id) VALUES (?, ?)"
      );
      for (const rawTag of input.tags) {
        const tagSlug = slugify(rawTag);
        if (!tagSlug) continue;
        const existingTag = db
          .prepare("SELECT id FROM tags WHERE slug = ?")
          .get(tagSlug) as { id: string } | undefined;
        const tagId = existingTag?.id || `tag-${tagSlug}`;
        if (!existingTag) {
          insertTag.run(tagId, tagSlug, rawTag.trim());
        }
        insertAppTag.run(appId, tagId);
      }
    }

    if (input.submitMode === "pending" && existing.status === "draft") {
      db.prepare(
        "UPDATE submissions SET status = 'pending', updated_at = ? WHERE app_id = ?"
      ).run(now, appId);
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return { app: getAppById(appId, actor.id)! };
}

export function getUserSubmissions(userId: string): SubmissionRecord[] {
  const db = getSqliteDb();
  const rows = db
    .prepare(
      `SELECT s.*, u.username, u.full_name, u.avatar_url, u.bio, u.website_url, u.twitter_handle, u.github_handle, u.role, u.created_at AS user_created_at
       FROM submissions s
       JOIN users u ON u.id = s.submitter_id
       WHERE s.submitter_id = ?
       ORDER BY s.updated_at DESC`
    )
    .all(userId) as Array<Record<string, unknown>>;

  return rows
    .map((r) => {
      const app = getAppById(String(r.app_id), userId);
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
    .filter((item): item is SubmissionRecord => item !== null);
}

export function getDevelopers(): Developer[] {
  const db = getSqliteDb();
  const rows = db
    .prepare(
      `SELECT d.*,
        (SELECT COUNT(*) FROM apps a WHERE a.developer_id = d.id AND a.status = 'approved') AS app_count
       FROM developers d
       ORDER BY app_count DESC, d.name ASC`
    )
    .all() as Array<Record<string, unknown>>;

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

export function getDeveloperBySlug(slug: string, viewerId?: string | null) {
  const db = getSqliteDb();
  const row = db
    .prepare("SELECT * FROM developers WHERE slug = ?")
    .get(slug) as Record<string, unknown> | undefined;
  if (!row) return null;

  const appRows = db
    .prepare(
      `${BASE_APP_SELECT}
       WHERE a.developer_id = ? AND a.status = 'approved'
       ORDER BY a.upvote_count DESC, a.published_at DESC`
    )
    .all(String(row.id)) as Array<Record<string, unknown>>;

  const apps = hydrateAppSummaries(db, appRows, viewerId);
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

export function updateDeveloperProfile(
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
): { developer: Developer } | { error: string } {
  const db = getSqliteDb();
  const row = db
    .prepare("SELECT * FROM developers WHERE id = ?")
    .get(developerId) as Record<string, unknown> | undefined;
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
  db.prepare(
    `UPDATE developers SET
      name = ?,
      description = ?,
      website_url = ?,
      twitter_url = ?,
      github_url = ?,
      avatar_url = ?,
      updated_at = ?
     WHERE id = ?`
  ).run(
    input.name ?? String(row.name),
    input.description !== undefined ? input.description : String(row.description ?? ""),
    input.websiteUrl !== undefined ? input.websiteUrl || null : (row.website_url as string | null),
    input.twitterUrl !== undefined ? input.twitterUrl || null : (row.twitter_url as string | null),
    input.githubUrl !== undefined ? input.githubUrl || null : (row.github_url as string | null),
    input.avatarUrl !== undefined ? input.avatarUrl || null : (row.avatar_url as string | null),
    now,
    developerId
  );

  const updated = getDeveloperBySlug(String(row.slug), actor.id)!;
  return { developer: updated.developer };
}
