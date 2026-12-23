import "server-only";
import crypto from "node:crypto";
import { getSqliteDb } from "@/lib/db/sqlite";
import { BASE_APP_SELECT, hydrateAppSummaries } from "@/lib/db/mappers";
import { slugify } from "@/lib/utils";
import type {
  Collection,
  CommentItem,
  NotificationItem,
  PublicUser,
  UserProfile,
} from "@/lib/types";

export function toggleVote(
  userId: string,
  appId: string
): { upvoted: boolean; upvoteCount: number } | { error: string } {
  const db = getSqliteDb();
  const app = db
    .prepare("SELECT id, status FROM apps WHERE id = ?")
    .get(appId) as { id: string; status: string } | undefined;

  if (!app || app.status !== "approved") {
    return { error: "Application is not available for voting." };
  }

  db.exec("BEGIN");
  let upvoted = false;
  try {
    const existing = db
      .prepare("SELECT id FROM votes WHERE user_id = ? AND app_id = ?")
      .get(userId, appId) as { id: string } | undefined;

    if (existing) {
      db.prepare("DELETE FROM votes WHERE id = ?").run(existing.id);
      upvoted = false;
    } else {
      db.prepare(
        "INSERT INTO votes (id, user_id, app_id, created_at) VALUES (?, ?, ?, ?)"
      ).run(`vote-${crypto.randomUUID()}`, userId, appId, new Date().toISOString());
      upvoted = true;
    }

    const countRow = db
      .prepare("SELECT COUNT(*) AS count FROM votes WHERE app_id = ?")
      .get(appId) as { count: number };
    const upvoteCount = Number(countRow.count ?? 0);
    db.prepare("UPDATE apps SET upvote_count = ? WHERE id = ?").run(
      upvoteCount,
      appId
    );
    db.exec("COMMIT");
    return { upvoted, upvoteCount };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function toggleBookmark(
  userId: string,
  appId: string
): { bookmarked: boolean; bookmarkCount: number } | { error: string } {
  const db = getSqliteDb();
  const app = db
    .prepare("SELECT id, status FROM apps WHERE id = ?")
    .get(appId) as { id: string; status: string } | undefined;

  if (!app || app.status !== "approved") {
    return { error: "Application is not available for bookmarking." };
  }

  db.exec("BEGIN");
  let bookmarked = false;
  try {
    const existing = db
      .prepare("SELECT id FROM bookmarks WHERE user_id = ? AND app_id = ?")
      .get(userId, appId) as { id: string } | undefined;

    if (existing) {
      db.prepare("DELETE FROM bookmarks WHERE id = ?").run(existing.id);
      bookmarked = false;
    } else {
      db.prepare(
        "INSERT INTO bookmarks (id, user_id, app_id, created_at) VALUES (?, ?, ?, ?)"
      ).run(`bm-${crypto.randomUUID()}`, userId, appId, new Date().toISOString());
      bookmarked = true;
    }

    const countRow = db
      .prepare("SELECT COUNT(*) AS count FROM bookmarks WHERE app_id = ?")
      .get(appId) as { count: number };
    const bookmarkCount = Number(countRow.count ?? 0);
    db.prepare("UPDATE apps SET bookmark_count = ? WHERE id = ?").run(
      bookmarkCount,
      appId
    );
    db.exec("COMMIT");
    return { bookmarked, bookmarkCount };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function getCommentsForApp(appId: string): CommentItem[] {
  const db = getSqliteDb();
  const rows = db
    .prepare(
      `SELECT c.*, u.username, u.full_name, u.avatar_url, u.role
       FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.app_id = ? AND c.is_deleted = 0
       ORDER BY c.created_at ASC`
    )
    .all(appId) as Array<Record<string, unknown>>;

  const map = new Map<string, CommentItem>();
  const roots: CommentItem[] = [];

  for (const r of rows) {
    const item: CommentItem = {
      id: String(r.id),
      appId: String(r.app_id),
      userId: String(r.user_id),
      parentId: r.parent_id ? String(r.parent_id) : null,
      body: String(r.body),
      isDeleted: Boolean(r.is_deleted),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
      author: {
        id: String(r.user_id),
        username: String(r.username),
        fullName: String(r.full_name),
        avatarUrl: r.avatar_url ? String(r.avatar_url) : null,
        role: r.role as UserProfile["role"],
      },
      replies: [],
    };
    map.set(item.id, item);
  }

  for (const item of map.values()) {
    if (item.parentId && map.has(item.parentId)) {
      map.get(item.parentId)!.replies.push(item);
    } else {
      roots.push(item);
    }
  }

  return roots;
}

export function createComment(
  userId: string,
  appId: string,
  body: string,
  parentId?: string | null
): { comment: CommentItem } | { error: string } {
  const db = getSqliteDb();
  const app = db
    .prepare("SELECT id, status FROM apps WHERE id = ?")
    .get(appId) as { id: string; status: string } | undefined;
  if (!app || app.status !== "approved") {
    return { error: "Cannot comment on this application." };
  }

  if (parentId) {
    const parent = db
      .prepare("SELECT id FROM comments WHERE id = ? AND app_id = ? AND is_deleted = 0")
      .get(parentId, appId);
    if (!parent) return { error: "Parent comment not found." };
  }

  const id = `cmt-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  db.exec("BEGIN");
  try {
    db.prepare(
      `INSERT INTO comments (id, app_id, user_id, parent_id, body, is_deleted, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?)`
    ).run(id, appId, userId, parentId || null, body, now, now);

    const countRow = db
      .prepare("SELECT COUNT(*) AS count FROM comments WHERE app_id = ? AND is_deleted = 0")
      .get(appId) as { count: number };
    db.prepare("UPDATE apps SET comment_count = ? WHERE id = ?").run(
      Number(countRow.count ?? 0),
      appId
    );
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  const row = db
    .prepare(
      `SELECT c.*, u.username, u.full_name, u.avatar_url, u.role
       FROM comments c JOIN users u ON u.id = c.user_id WHERE c.id = ?`
    )
    .get(id) as Record<string, unknown>;

  return {
    comment: {
      id: String(row.id),
      appId: String(row.app_id),
      userId: String(row.user_id),
      parentId: row.parent_id ? String(row.parent_id) : null,
      body: String(row.body),
      isDeleted: false,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
      author: {
        id: String(row.user_id),
        username: String(row.username),
        fullName: String(row.full_name),
        avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
        role: row.role as UserProfile["role"],
      },
      replies: [],
    },
  };
}

export function deleteComment(
  actor: UserProfile,
  commentId: string
): { ok: true } | { error: string } {
  const db = getSqliteDb();
  const row = db
    .prepare("SELECT id, app_id, user_id FROM comments WHERE id = ?")
    .get(commentId) as { id: string; app_id: string; user_id: string } | undefined;
  if (!row) return { error: "Comment not found." };
  if (actor.role !== "admin" && row.user_id !== actor.id) {
    return { error: "You cannot delete this comment." };
  }

  db.exec("BEGIN");
  try {
    db.prepare("DELETE FROM comments WHERE id = ?").run(commentId);
    const countRow = db
      .prepare("SELECT COUNT(*) AS count FROM comments WHERE app_id = ? AND is_deleted = 0")
      .get(row.app_id) as { count: number };
    db.prepare("UPDATE apps SET comment_count = ? WHERE id = ?").run(
      Number(countRow.count ?? 0),
      row.app_id
    );
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return { ok: true };
}

export function getCollections(
  viewerId?: string | null,
  options?: { onlyMine?: boolean }
): Collection[] {
  const db = getSqliteDb();
  let where = "col.is_public = 1";
  const params: string[] = [];

  if (options?.onlyMine && viewerId) {
    where = "col.user_id = ?";
    params.push(viewerId);
  } else if (viewerId) {
    where = "(col.is_public = 1 OR col.user_id = ?)";
    params.push(viewerId);
  }

  const rows = db
    .prepare(
      `SELECT col.*,
        u.username AS owner_username,
        u.full_name AS owner_full_name,
        u.avatar_url AS owner_avatar_url,
        (SELECT COUNT(*) FROM collection_apps ca JOIN apps a ON a.id = ca.app_id WHERE ca.collection_id = col.id AND a.status = 'approved') AS app_count
       FROM collections col
       JOIN users u ON u.id = col.user_id
       WHERE ${where}
       ORDER BY col.is_curated DESC, col.updated_at DESC`
    )
    .all(...params) as Array<Record<string, unknown>>;

  return rows.map((c) => ({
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
}

export function getCollectionBySlug(
  slug: string,
  viewer?: UserProfile | null
): Collection | null {
  const db = getSqliteDb();
  const row = db
    .prepare(
      `SELECT col.*,
        u.username AS owner_username,
        u.full_name AS owner_full_name,
        u.avatar_url AS owner_avatar_url
       FROM collections col
       JOIN users u ON u.id = col.user_id
       WHERE col.slug = ?`
    )
    .get(slug) as Record<string, unknown> | undefined;

  if (!row) return null;
  const isPublic = Boolean(row.is_public);
  const ownerId = String(row.user_id);
  if (!isPublic && viewer?.id !== ownerId && viewer?.role !== "admin") {
    return null;
  }

  const appRows = db
    .prepare(
      `${BASE_APP_SELECT}
       JOIN collection_apps ca ON ca.app_id = a.id
       WHERE ca.collection_id = ? AND a.status = 'approved'
       ORDER BY ca.sort_order ASC, ca.added_at DESC`
    )
    .all(String(row.id)) as Array<Record<string, unknown>>;

  const apps = hydrateAppSummaries(db, appRows, viewer?.id);

  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    description: String(row.description ?? ""),
    userId: ownerId,
    isPublic,
    isCurated: Boolean(row.is_curated),
    isDemo: Boolean(row.is_demo),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    owner: {
      id: ownerId,
      username: String(row.owner_username),
      fullName: String(row.owner_full_name),
      avatarUrl: row.owner_avatar_url ? String(row.owner_avatar_url) : null,
    },
    appCount: apps.length,
    apps,
  };
}

export function createCollection(
  user: UserProfile,
  input: { title: string; description?: string; isPublic: boolean }
): Collection {
  const db = getSqliteDb();
  const baseSlug = slugify(input.title) || "collection";
  const existing = db
    .prepare("SELECT id FROM collections WHERE slug = ?")
    .get(baseSlug);
  const slug = existing
    ? `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`
    : baseSlug;
  const id = `col-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO collections (id, slug, title, description, user_id, is_public, is_curated, is_demo, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?, ?)`
  ).run(
    id,
    slug,
    input.title,
    input.description || "",
    user.id,
    input.isPublic ? 1 : 0,
    now,
    now
  );

  return getCollectionBySlug(slug, user)!;
}

export function updateCollection(
  actor: UserProfile,
  collectionId: string,
  input: {
    title?: string;
    description?: string;
    isPublic?: boolean;
    isCurated?: boolean;
  }
): { collection: Collection } | { error: string } {
  const db = getSqliteDb();
  const row = db
    .prepare("SELECT * FROM collections WHERE id = ?")
    .get(collectionId) as Record<string, unknown> | undefined;
  if (!row) return { error: "Collection not found." };
  if (actor.role !== "admin" && row.user_id !== actor.id) {
    return { error: "You do not own this collection." };
  }

  const now = new Date().toISOString();
  const nextCurated =
    actor.role === "admin" && input.isCurated !== undefined
      ? input.isCurated
        ? 1
        : 0
      : Number(row.is_curated);

  db.prepare(
    `UPDATE collections SET title = ?, description = ?, is_public = ?, is_curated = ?, updated_at = ? WHERE id = ?`
  ).run(
    input.title ?? String(row.title),
    input.description !== undefined ? input.description : String(row.description ?? ""),
    input.isPublic !== undefined ? (input.isPublic ? 1 : 0) : Number(row.is_public),
    nextCurated,
    now,
    collectionId
  );

  return { collection: getCollectionBySlug(String(row.slug), actor)! };
}

export function deleteCollection(
  actor: UserProfile,
  collectionId: string
): { ok: true } | { error: string } {
  const db = getSqliteDb();
  const row = db
    .prepare("SELECT id, user_id FROM collections WHERE id = ?")
    .get(collectionId) as { id: string; user_id: string } | undefined;
  if (!row) return { error: "Collection not found." };
  if (actor.role !== "admin" && row.user_id !== actor.id) {
    return { error: "You do not own this collection." };
  }
  db.prepare("DELETE FROM collections WHERE id = ?").run(collectionId);
  return { ok: true };
}

export function addAppToCollection(
  actor: UserProfile,
  collectionId: string,
  appId: string
): { ok: true } | { error: string } {
  const db = getSqliteDb();
  const col = db
    .prepare("SELECT id, user_id FROM collections WHERE id = ?")
    .get(collectionId) as { id: string; user_id: string } | undefined;
  if (!col) return { error: "Collection not found." };
  if (actor.role !== "admin" && col.user_id !== actor.id) {
    return { error: "You do not own this collection." };
  }
  const app = db
    .prepare("SELECT id FROM apps WHERE id = ? AND status = 'approved'")
    .get(appId);
  if (!app) return { error: "Application not found." };

  const now = new Date().toISOString();
  db.prepare(
    `INSERT OR IGNORE INTO collection_apps (collection_id, app_id, sort_order, added_at)
     VALUES (?, ?, 0, ?)`
  ).run(collectionId, appId, now);
  db.prepare("UPDATE collections SET updated_at = ? WHERE id = ?").run(
    now,
    collectionId
  );
  return { ok: true };
}

export function removeAppFromCollection(
  actor: UserProfile,
  collectionId: string,
  appId: string
): { ok: true } | { error: string } {
  const db = getSqliteDb();
  const col = db
    .prepare("SELECT id, user_id FROM collections WHERE id = ?")
    .get(collectionId) as { id: string; user_id: string } | undefined;
  if (!col) return { error: "Collection not found." };
  if (actor.role !== "admin" && col.user_id !== actor.id) {
    return { error: "You do not own this collection." };
  }
  db.prepare(
    "DELETE FROM collection_apps WHERE collection_id = ? AND app_id = ?"
  ).run(collectionId, appId);
  db.prepare("UPDATE collections SET updated_at = ? WHERE id = ?").run(
    new Date().toISOString(),
    collectionId
  );
  return { ok: true };
}

export function getPublicProfile(
  username: string,
  viewer?: UserProfile | null
) {
  const db = getSqliteDb();
  const row = db
    .prepare("SELECT * FROM users WHERE lower(username) = lower(?) AND status = 'active'")
    .get(username) as Record<string, unknown> | undefined;
  if (!row) return null;

  const profileId = String(row.id);
  const isOwn = viewer?.id === profileId;

  const user: PublicUser = {
    id: profileId,
    username: String(row.username),
    fullName: String(row.full_name),
    avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
    bio: String(row.bio ?? ""),
    websiteUrl: row.website_url ? String(row.website_url) : null,
    twitterHandle: row.twitter_handle ? String(row.twitter_handle) : null,
    githubHandle: row.github_handle ? String(row.github_handle) : null,
    role: row.role as UserProfile["role"],
    createdAt: String(row.created_at),
  };

  const submittedRows = db
    .prepare(
      `${BASE_APP_SELECT}
       WHERE a.submitted_by = ? AND a.status = 'approved'
       ORDER BY a.published_at DESC`
    )
    .all(profileId) as Array<Record<string, unknown>>;

  const upvotedRows = db
    .prepare(
      `${BASE_APP_SELECT}
       JOIN votes v ON v.app_id = a.id
       WHERE v.user_id = ? AND a.status = 'approved'
       ORDER BY v.created_at DESC`
    )
    .all(profileId) as Array<Record<string, unknown>>;

  const savedRows = isOwn
    ? (db
        .prepare(
          `${BASE_APP_SELECT}
           JOIN bookmarks b ON b.app_id = a.id
           WHERE b.user_id = ? AND a.status = 'approved'
           ORDER BY b.created_at DESC`
        )
        .all(profileId) as Array<Record<string, unknown>>)
    : [];

  const colRows = db
    .prepare(
      `SELECT col.*,
        u.username AS owner_username,
        u.full_name AS owner_full_name,
        u.avatar_url AS owner_avatar_url,
        (SELECT COUNT(*) FROM collection_apps ca JOIN apps a ON a.id = ca.app_id WHERE ca.collection_id = col.id AND a.status = 'approved') AS app_count
       FROM collections col
       JOIN users u ON u.id = col.user_id
       WHERE col.user_id = ? AND (${isOwn ? "1=1" : "col.is_public = 1"})
       ORDER BY col.updated_at DESC`
    )
    .all(profileId) as Array<Record<string, unknown>>;

  const collections: Collection[] = colRows.map((c) => ({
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
      id: profileId,
      username: user.username,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl,
    },
    appCount: Number(c.app_count ?? 0),
  }));

  return {
    user,
    isOwn,
    submittedApps: hydrateAppSummaries(db, submittedRows, viewer?.id),
    upvotedApps: hydrateAppSummaries(db, upvotedRows, viewer?.id),
    savedApps: hydrateAppSummaries(db, savedRows, viewer?.id),
    collections,
  };
}

export function updateOwnProfile(
  userId: string,
  input: {
    fullName: string;
    username: string;
    bio?: string;
    websiteUrl?: string;
    twitterHandle?: string;
    githubHandle?: string;
    avatarUrl?: string;
  }
): { ok: true; username: string } | { error: string } {
  const db = getSqliteDb();
  const taken = db
    .prepare("SELECT id FROM users WHERE lower(username) = lower(?) AND id != ?")
    .get(input.username, userId);
  if (taken) {
    return { error: "That username is already taken." };
  }

  db.prepare(
    `UPDATE users SET
      full_name = ?,
      username = ?,
      bio = ?,
      website_url = ?,
      twitter_handle = ?,
      github_handle = ?,
      avatar_url = COALESCE(NULLIF(?, ''), avatar_url),
      updated_at = ?
     WHERE id = ?`
  ).run(
    input.fullName,
    input.username.toLowerCase(),
    input.bio ?? "",
    input.websiteUrl || null,
    input.twitterHandle || null,
    input.githubHandle || null,
    input.avatarUrl || "",
    new Date().toISOString(),
    userId
  );

  return { ok: true, username: input.username.toLowerCase() };
}

export function createReport(
  reporterId: string,
  input: {
    targetType: "app" | "comment";
    targetAppId?: string | null;
    targetCommentId?: string | null;
    reason: string;
    details?: string;
  }
): { id: string } | { error: string } {
  const db = getSqliteDb();
  if (input.targetType === "app" && !input.targetAppId) {
    return { error: "Target application ID is required." };
  }
  if (input.targetType === "comment" && !input.targetCommentId) {
    return { error: "Target comment ID is required." };
  }

  const id = `rep-${crypto.randomUUID()}`;
  db.prepare(
    `INSERT INTO reports (id, reporter_id, target_type, target_app_id, target_comment_id, reason, details, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?)`
  ).run(
    id,
    reporterId,
    input.targetType,
    input.targetAppId || null,
    input.targetCommentId || null,
    input.reason,
    input.details || "",
    new Date().toISOString()
  );

  return { id };
}

export function getNotifications(userId: string): NotificationItem[] {
  const db = getSqliteDb();
  const rows = db
    .prepare(
      `SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`
    )
    .all(userId) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    userId: String(r.user_id),
    type: String(r.type),
    title: String(r.title),
    body: String(r.body),
    linkUrl: r.link_url ? String(r.link_url) : null,
    isRead: Boolean(r.is_read),
    createdAt: String(r.created_at),
  }));
}

export function markNotificationsRead(userId: string) {
  const db = getSqliteDb();
  db.prepare("UPDATE notifications SET is_read = 1 WHERE user_id = ?").run(
    userId
  );
}

export function getRightSidebarData() {
  const db = getSqliteDb();

  const latestLaunches = db
    .prepare(
      `SELECT a.id, a.slug, a.name, a.tagline, a.icon_url, a.published_at, a.created_at, c.name AS category_name
       FROM apps a
       JOIN categories c ON c.id = a.category_id
       WHERE a.status = 'approved'
       ORDER BY COALESCE(a.published_at, a.created_at) DESC
       LIMIT 3`
    )
    .all() as Array<{
    id: string;
    slug: string;
    name: string;
    tagline: string;
    icon_url: string;
    published_at: string | null;
    created_at: string;
    category_name: string;
  }>;

  const discussions = db
    .prepare(
      `SELECT
        cm.id,
        cm.body,
        cm.created_at,
        a.slug AS app_slug,
        a.name AS app_name,
        a.icon_url AS app_icon_url,
        a.upvote_count AS app_upvotes,
        a.comment_count AS app_comments,
        u.username AS author_username
       FROM comments cm
       JOIN apps a ON a.id = cm.app_id
       JOIN users u ON u.id = cm.user_id
       WHERE cm.is_deleted = 0 AND a.status = 'approved'
       ORDER BY cm.created_at DESC
       LIMIT 5`
    )
    .all() as Array<{
    id: string;
    body: string;
    created_at: string;
    app_slug: string;
    app_name: string;
    app_icon_url: string;
    app_upvotes: number;
    app_comments: number;
    author_username: string;
  }>;

  const collections = db
    .prepare(
      `SELECT col.id, col.slug, col.title,
        (SELECT COUNT(*) FROM collection_apps ca JOIN apps a ON a.id = ca.app_id WHERE ca.collection_id = col.id AND a.status = 'approved') AS app_count
       FROM collections col
       WHERE col.is_public = 1 AND col.is_curated = 1
       ORDER BY col.updated_at DESC
       LIMIT 3`
    )
    .all() as Array<{
    id: string;
    slug: string;
    title: string;
    app_count: number;
  }>;

  return {
    latestLaunches: latestLaunches.map((r) => ({
      id: String(r.id),
      slug: String(r.slug),
      name: String(r.name),
      tagline: String(r.tagline),
      icon_url: String(r.icon_url),
      published_at: r.published_at ? String(r.published_at) : null,
      created_at: String(r.created_at),
      category_name: String(r.category_name),
    })),
    discussions: discussions.map((d) => ({
      id: String(d.id),
      body: String(d.body),
      created_at: String(d.created_at),
      app_slug: String(d.app_slug),
      app_name: String(d.app_name),
      app_icon_url: String(d.app_icon_url),
      app_upvotes: Number(d.app_upvotes ?? 0),
      app_comments: Number(d.app_comments ?? 0),
      author_username: String(d.author_username),
    })),
    collections: collections.map((c) => ({
      id: String(c.id),
      slug: String(c.slug),
      title: String(c.title),
      app_count: Number(c.app_count ?? 0),
    })),
  };
}
