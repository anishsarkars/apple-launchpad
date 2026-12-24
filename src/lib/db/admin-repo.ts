import "server-only";
import crypto from "node:crypto";
import { getDb } from "@/lib/db/client";
import { BASE_APP_SELECT, hydrateAppSummaries } from "@/lib/db/mappers";
import { formatLaunchDay, getPlannedWeek } from "@/lib/launch";
import { slugify } from "@/lib/utils";
import type {
  AccountStatus,
  ReportRecord,
  UserProfile,
  UserRole,
} from "@/lib/types";

export async function getAdminOverview() {
  const db = await getDb();
  const stats = await db.get(`SELECT
        (SELECT COUNT(*) FROM apps WHERE status = 'approved') AS total_published_apps,
        (SELECT COUNT(*) FROM profiles) AS total_users,
        (SELECT COUNT(*) FROM apps WHERE status = 'pending') AS pending_submissions,
        (SELECT COUNT(*) FROM votes) AS total_votes,
        (SELECT COUNT(*) FROM comments WHERE is_deleted = false) AS total_comments,
        (SELECT COUNT(*) FROM reports WHERE status = 'open') AS open_reports,
        (SELECT COUNT(*) FROM orders WHERE status = 'paid') AS listings_sold,
        (SELECT COALESCE(SUM(list_price), 0) FROM orders WHERE status = 'paid') AS listing_revenue`) as Record<string, number>;

  const recentSubmissionRows = await db.all(`${BASE_APP_SELECT}
       WHERE a.status IN ('pending', 'approved', 'rejected', 'unpublished')
       ORDER BY a.created_at DESC
       LIMIT 10`) as Array<Record<string, unknown>>;

  return {
    totalPublishedApps: Number(stats.total_published_apps ?? 0),
    totalUsers: Number(stats.total_users ?? 0),
    pendingSubmissions: Number(stats.pending_submissions ?? 0),
    totalVotes: Number(stats.total_votes ?? 0),
    totalComments: Number(stats.total_comments ?? 0),
    openReports: Number(stats.open_reports ?? 0),
    listingsSold: Number(stats.listings_sold),
    /** US dollars, before taxes, fees and discounts. */
    listingRevenue: Number(stats.listing_revenue),
    recentApps: await hydrateAppSummaries(db, recentSubmissionRows),
  };
}

export async function getAdminAllApps() {
  const db = await getDb();
  const rows = await db.all(`${BASE_APP_SELECT}
       ORDER BY
         CASE a.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 WHEN 'draft' THEN 2 ELSE 3 END,
         a.created_at DESC`) as Array<Record<string, unknown>>;
  return await hydrateAppSummaries(db, rows);
}

export async function reviewAppSubmission(
  adminId: string,
  appId: string,
  decision: "approved" | "rejected" | "unpublished",
  reviewerNotes = ""
): Promise<{ ok: true } | { error: string }> {
  const db = await getDb();
  const app = await db.get("SELECT id, name, slug, submitted_by, developer_id, launch_week, published_at FROM apps WHERE id = ?", [appId]) as
    | {
        id: string;
        name: string;
        slug: string;
        submitted_by: string | null;
        developer_id: string;
        launch_week: string | null;
        published_at: string | null;
      }
    | undefined;

  if (!app) return { error: "Application not found." };

  const now = new Date().toISOString();
  // An app that has not launched yet gets a full week, so a late approval moves
  // it to the next one. One that was live before returns as it was.
  const wasLive = app.published_at !== null && app.published_at <= now;
  const launchWeek =
    decision === "approved" && !wasLive
      ? getPlannedWeek(app.launch_week)
      : app.launch_week;
  const publishedAt =
    decision === "approved" && !wasLive
      ? `${launchWeek}T00:00:00Z`
      : app.published_at;
  await db.tx(async (tx) => {
    await tx.run(`UPDATE apps SET
        status = ?,
        launch_week = ?,
        published_at = ?,
        last_verified_at = CASE WHEN ? = 'approved' THEN ? ELSE last_verified_at END,
        updated_at = ?
       WHERE id = ?`, [decision, launchWeek, publishedAt, decision, now, now, appId]);

    await tx.run(`UPDATE submissions SET
        status = ?,
        reviewer_id = ?,
        reviewer_notes = ?,
        reviewed_at = ?,
        updated_at = ?
       WHERE app_id = ?`, [decision, adminId, reviewerNotes, now, now, appId]);

    // When an admin approves an app, mark its developer record verified if owned by submitter
    if (decision === "approved" && app.submitted_by) {
      await tx.run(`UPDATE developers SET is_verified = true, updated_at = ?
         WHERE id = ? AND owner_user_id = ?`, [now, app.developer_id, app.submitted_by]);
    }

    if (app.submitted_by) {
      const title =
        decision === "approved"
          ? `${app.name} has been approved`
          : decision === "rejected"
            ? `${app.name} submission needs changes`
            : `${app.name} was unpublished`;
      const body =
        reviewerNotes.trim() ||
        (decision === "approved"
          ? (wasLive
              ? "Your app is live again."
              : `It launches on ${formatLaunchDay(launchWeek!)}. You can change the week in My apps.`)
          : "An administrator updated the status of your submission.");

      await tx.run(`INSERT INTO notifications (id, user_id, type, title, body, link_url, is_read, created_at)
         VALUES (?, ?, ?, ?, ?, ?, false, ?)`, [crypto.randomUUID(),
        app.submitted_by,
        `submission_${decision}`,
        title,
        body,
        decision === "approved" ? `/apps/${app.slug}` : "/submissions",
        now]);
    }
  });

  return { ok: true };
}

export async function setAppFeatured(
  adminId: string,
  appId: string,
  featured: boolean,
  editorialNote = ""
) {
  const db = await getDb();
  if (featured) {
    const maxRow = await db.get("SELECT COALESCE(MAX(featured_order), 0) AS m FROM featured_apps") as { m: number };
    await db.run(`INSERT INTO featured_apps (id, app_id, featured_order, editorial_note, featured_by, featured_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(app_id) DO UPDATE SET editorial_note = excluded.editorial_note`, [crypto.randomUUID(),
      appId,
      Number(maxRow.m) + 1,
      editorialNote,
      adminId,
      new Date().toISOString()]);
  } else {
    await db.run("DELETE FROM featured_apps WHERE app_id = ?", [appId]);
  }
}

export async function setAppHiddenGem(appId: string, isHiddenGem: boolean) {
  const db = await getDb();
  await db.run("UPDATE apps SET is_hidden_gem = ?, updated_at = ? WHERE id = ?", [isHiddenGem, new Date().toISOString(), appId]);
}

export async function verifyAppMetadata(
  appId: string,
  input: {
    priceDisplay?: string;
    isPriceVerified?: boolean;
    version?: string;
  }
) {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.run(`UPDATE apps SET
      price_display = COALESCE(?, price_display),
      is_price_verified = COALESCE(?, is_price_verified),
      version = COALESCE(?, version),
      last_verified_at = ?,
      updated_at = ?
     WHERE id = ?`, [input.priceDisplay ?? null,
    input.isPriceVerified ?? null,
    input.version ?? null,
    now,
    now,
    appId]);
}

export async function deleteAppByAdmin(appId: string) {
  const db = await getDb();
  await db.run("DELETE FROM apps WHERE id = ?", [appId]);
}

export async function getAdminUsers(): Promise<UserProfile[]> {
  const db = await getDb();
  const rows = await db.all("SELECT * FROM profiles ORDER BY created_at DESC") as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    email: String(r.email),
    username: String(r.username),
    fullName: String(r.full_name),
    avatarUrl: r.avatar_url ? String(r.avatar_url) : null,
    bio: String(r.bio ?? ""),
    websiteUrl: r.website_url ? String(r.website_url) : null,
    twitterHandle: r.twitter_handle ? String(r.twitter_handle) : null,
    githubHandle: r.github_handle ? String(r.github_handle) : null,
    role: r.role as UserRole,
    status: r.status as AccountStatus,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

export async function updateUserByAdmin(
  adminId: string,
  targetUserId: string,
  input: { role?: UserRole; status?: AccountStatus }
): Promise<{ ok: true } | { error: string }> {
  if (
    adminId === targetUserId &&
    (input.status === "suspended" || (input.role && input.role !== "admin"))
  ) {
    return { error: "You cannot suspend or demote your own account." };
  }
  const db = await getDb();
  await db.run(`UPDATE profiles SET
      role = COALESCE(?, role),
      status = COALESCE(?, status),
      updated_at = ?
     WHERE id = ?`, [input.role ?? null,
    input.status ?? null,
    new Date().toISOString(),
    targetUserId]);
  return { ok: true };
}

export async function getAdminReports(): Promise<ReportRecord[]> {
  const db = await getDb();
  const rows = await db.all(`SELECT r.*,
        u.username AS reporter_username,
        a.name AS target_app_name,
        a.slug AS target_app_slug,
        c.body AS target_comment_body
       FROM reports r
       LEFT JOIN profiles u ON u.id = r.reporter_id
       LEFT JOIN apps a ON a.id = r.target_app_id
       LEFT JOIN comments c ON c.id = r.target_comment_id
       ORDER BY CASE r.status WHEN 'open' THEN 0 ELSE 1 END, r.created_at DESC`) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    reporterId: r.reporter_id ? String(r.reporter_id) : null,
    targetType: r.target_type as ReportRecord["targetType"],
    targetAppId: r.target_app_id ? String(r.target_app_id) : null,
    targetCommentId: r.target_comment_id ? String(r.target_comment_id) : null,
    reason: String(r.reason),
    details: String(r.details ?? ""),
    status: r.status as ReportRecord["status"],
    resolvedBy: r.resolved_by ? String(r.resolved_by) : null,
    resolutionNote: String(r.resolution_note ?? ""),
    createdAt: String(r.created_at),
    resolvedAt: r.resolved_at ? String(r.resolved_at) : null,
    targetAppName: r.target_app_name ? String(r.target_app_name) : null,
    targetAppSlug: r.target_app_slug ? String(r.target_app_slug) : null,
    targetCommentBody: r.target_comment_body
      ? String(r.target_comment_body)
      : null,
    reporterUsername: r.reporter_username ? String(r.reporter_username) : null,
  }));
}

export async function resolveReportByAdmin(
  adminId: string,
  reportId: string,
  input: {
    status: "resolved" | "dismissed";
    resolutionNote?: string;
    removeTarget?: boolean;
  }
): Promise<{ ok: true } | { error: string }> {
  const db = await getDb();
  const report = await db.get("SELECT * FROM reports WHERE id = ?", [reportId]) as Record<string, unknown> | undefined;
  if (!report) return { error: "Report not found." };

  const now = new Date().toISOString();
  await db.tx(async (tx) => {
    if (input.removeTarget) {
      if (report.target_type === "comment" && report.target_comment_id) {
        const cmt = await tx.get("SELECT app_id FROM comments WHERE id = ?", [String(report.target_comment_id)]) as { app_id: string } | undefined;
        await tx.run("DELETE FROM comments WHERE id = ?", [String(report.target_comment_id)]);
        if (cmt) {
          const countRow = await tx.get("SELECT COUNT(*) AS count FROM comments WHERE app_id = ? AND is_deleted = false", [cmt.app_id]) as { count: number };
          await tx.run("UPDATE apps SET comment_count = ? WHERE id = ?", [Number(countRow.count ?? 0),
            cmt.app_id]);
        }
      } else if (report.target_type === "app" && report.target_app_id) {
        await tx.run("UPDATE apps SET status = 'unpublished', updated_at = ? WHERE id = ?", [now,
          String(report.target_app_id)]);
      }
    }

    await tx.run(`UPDATE reports SET status = ?, resolved_by = ?, resolution_note = ?, resolved_at = ? WHERE id = ?`, [input.status,
      adminId,
      input.resolutionNote || "",
      now,
      reportId]);
  });

  return { ok: true };
}

export async function createCategoryByAdmin(input: {
  name: string;
  description?: string;
}): Promise<{ id: string; slug: string } | { error: string }> {
  const slug = slugify(input.name);
  if (!slug) return { error: "Use at least one letter or number." };
  const db = await getDb();
  const row = await db.get<{ id: string }>(
    `INSERT INTO categories (slug, name, description, sort_order)
     SELECT ?, ?, ?, coalesce(max(sort_order), 0) + 1 FROM categories
     ON CONFLICT DO NOTHING RETURNING id`,
    [slug, input.name, input.description ?? ""]
  );
  return row
    ? { id: row.id, slug }
    : { error: "That category already exists." };
}

export async function updateCategoryByAdmin(
  id: string,
  input: { name: string; description?: string }
) {
  const db = await getDb();
  await db.run("UPDATE categories SET name = ?, description = ? WHERE id = ?", [input.name.trim(),
    input.description?.trim() || "",
    id]);
}

export async function deleteCategoryByAdmin(id: string): Promise<{ ok: true } | { error: string }> {
  const db = await getDb();
  const count = await db.get("SELECT COUNT(*) AS c FROM apps WHERE category_id = ?", [id]) as { c: number };
  if (Number(count.c) > 0) {
    return {
      error: "Cannot delete a category that still contains applications.",
    };
  }
  await db.run("DELETE FROM categories WHERE id = ?", [id]);
  return { ok: true };
}

export async function createTagByAdmin(
  name: string
): Promise<{ id: string; slug: string } | { error: string }> {
  const slug = slugify(name);
  if (!slug) return { error: "Use at least one letter or number." };
  const db = await getDb();
  const row = await db.get<{ id: string }>(
    "INSERT INTO tags (slug, name) VALUES (?, ?) ON CONFLICT DO NOTHING RETURNING id",
    [slug, name]
  );
  return row ? { id: row.id, slug } : { error: "That tag already exists." };
}

export async function deleteTagByAdmin(id: string) {
  const db = await getDb();
  await db.run("DELETE FROM tags WHERE id = ?", [id]);
}

export async function removeAllDemoDataByAdmin() {
  const db = await getDb();
  await db.tx(async (tx) => {
    await tx.run("DELETE FROM featured_apps WHERE app_id IN (SELECT id FROM apps WHERE is_demo = true)");
    await tx.run("DELETE FROM collections WHERE is_demo = true");
    await tx.run("DELETE FROM apps WHERE is_demo = true");
    await tx.run(`DELETE FROM developers d WHERE d.is_demo = true
         AND NOT EXISTS (SELECT 1 FROM apps a WHERE a.developer_id = d.id)`);
  });
}
