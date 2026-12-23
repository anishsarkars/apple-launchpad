import "server-only";
import crypto from "node:crypto";
import { getSqliteDb } from "@/lib/db/sqlite";
import { BASE_APP_SELECT, hydrateAppSummaries } from "@/lib/db/mappers";
import { slugify } from "@/lib/utils";
import type {
  AccountStatus,
  AppStatus,
  ReportRecord,
  UserProfile,
  UserRole,
} from "@/lib/types";

export function getAdminOverview() {
  const db = getSqliteDb();
  const stats = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM apps WHERE status = 'approved') AS total_published_apps,
        (SELECT COUNT(*) FROM users) AS total_users,
        (SELECT COUNT(*) FROM apps WHERE status = 'pending') AS pending_submissions,
        (SELECT COUNT(*) FROM votes) AS total_votes,
        (SELECT COUNT(*) FROM comments WHERE is_deleted = 0) AS total_comments,
        (SELECT COUNT(*) FROM reports WHERE status = 'open') AS open_reports`
    )
    .get() as Record<string, number>;

  const recentSubmissionRows = db
    .prepare(
      `${BASE_APP_SELECT}
       WHERE a.status IN ('pending', 'approved', 'rejected', 'unpublished')
       ORDER BY a.created_at DESC
       LIMIT 10`
    )
    .all() as Array<Record<string, unknown>>;

  return {
    totalPublishedApps: Number(stats.total_published_apps ?? 0),
    totalUsers: Number(stats.total_users ?? 0),
    pendingSubmissions: Number(stats.pending_submissions ?? 0),
    totalVotes: Number(stats.total_votes ?? 0),
    totalComments: Number(stats.total_comments ?? 0),
    openReports: Number(stats.open_reports ?? 0),
    recentApps: hydrateAppSummaries(db, recentSubmissionRows),
  };
}

export function getAdminAllApps() {
  const db = getSqliteDb();
  const rows = db
    .prepare(
      `${BASE_APP_SELECT}
       ORDER BY
         CASE a.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 WHEN 'draft' THEN 2 ELSE 3 END,
         a.created_at DESC`
    )
    .all() as Array<Record<string, unknown>>;
  return hydrateAppSummaries(db, rows);
}

export function reviewAppSubmission(
  adminId: string,
  appId: string,
  decision: "approved" | "rejected" | "unpublished",
  reviewerNotes = ""
): { ok: true } | { error: string } {
  const db = getSqliteDb();
  const app = db
    .prepare("SELECT id, name, slug, submitted_by, developer_id FROM apps WHERE id = ?")
    .get(appId) as
    | {
        id: string;
        name: string;
        slug: string;
        submitted_by: string | null;
        developer_id: string;
      }
    | undefined;

  if (!app) return { error: "Application not found." };

  const now = new Date().toISOString();
  db.exec("BEGIN");
  try {
    db.prepare(
      `UPDATE apps SET
        status = ?,
        published_at = CASE WHEN ? = 'approved' AND published_at IS NULL THEN ? ELSE published_at END,
        last_verified_at = CASE WHEN ? = 'approved' THEN ? ELSE last_verified_at END,
        updated_at = ?
       WHERE id = ?`
    ).run(decision, decision, now, decision, now, now, appId);

    db.prepare(
      `UPDATE submissions SET
        status = ?,
        reviewer_id = ?,
        reviewer_notes = ?,
        reviewed_at = ?,
        updated_at = ?
       WHERE app_id = ?`
    ).run(decision, adminId, reviewerNotes, now, now, appId);

    // When an admin approves an app, mark its developer record verified if owned by submitter
    if (decision === "approved" && app.submitted_by) {
      db.prepare(
        `UPDATE developers SET is_verified = 1, updated_at = ?
         WHERE id = ? AND owner_user_id = ?`
      ).run(now, app.developer_id, app.submitted_by);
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
          ? "Your application is now live in the Launchpad directory."
          : "An administrator updated the status of your submission.");

      db.prepare(
        `INSERT INTO notifications (id, user_id, type, title, body, link_url, is_read, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, ?)`
      ).run(
        `notif-${crypto.randomUUID()}`,
        app.submitted_by,
        `submission_${decision}`,
        title,
        body,
        decision === "approved" ? `/apps/${app.slug}` : "/submissions",
        now
      );
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return { ok: true };
}

export function setAppFeatured(
  adminId: string,
  appId: string,
  featured: boolean,
  editorialNote = ""
) {
  const db = getSqliteDb();
  if (featured) {
    const maxRow = db
      .prepare("SELECT COALESCE(MAX(featured_order), 0) AS m FROM featured_apps")
      .get() as { m: number };
    db.prepare(
      `INSERT INTO featured_apps (id, app_id, featured_order, editorial_note, featured_by, featured_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(app_id) DO UPDATE SET editorial_note = excluded.editorial_note`
    ).run(
      `feat-${crypto.randomUUID()}`,
      appId,
      Number(maxRow.m) + 1,
      editorialNote,
      adminId,
      new Date().toISOString()
    );
  } else {
    db.prepare("DELETE FROM featured_apps WHERE app_id = ?").run(appId);
  }
}

export function setAppHiddenGem(appId: string, isHiddenGem: boolean) {
  const db = getSqliteDb();
  db.prepare(
    "UPDATE apps SET is_hidden_gem = ?, updated_at = ? WHERE id = ?"
  ).run(isHiddenGem ? 1 : 0, new Date().toISOString(), appId);
}

export function verifyAppMetadata(
  appId: string,
  input: {
    priceDisplay?: string;
    isPriceVerified?: boolean;
    version?: string;
    status?: AppStatus;
  }
) {
  const db = getSqliteDb();
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE apps SET
      price_display = COALESCE(?, price_display),
      is_price_verified = COALESCE(?, is_price_verified),
      version = COALESCE(?, version),
      status = COALESCE(?, status),
      last_verified_at = ?,
      updated_at = ?
     WHERE id = ?`
  ).run(
    input.priceDisplay ?? null,
    input.isPriceVerified === undefined ? null : input.isPriceVerified ? 1 : 0,
    input.version ?? null,
    input.status ?? null,
    now,
    now,
    appId
  );
}

export function deleteAppByAdmin(appId: string) {
  const db = getSqliteDb();
  db.prepare("DELETE FROM apps WHERE id = ?").run(appId);
}

export function getAdminUsers(): UserProfile[] {
  const db = getSqliteDb();
  const rows = db
    .prepare("SELECT * FROM users ORDER BY created_at DESC")
    .all() as Array<Record<string, unknown>>;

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

export function updateUserByAdmin(
  adminId: string,
  targetUserId: string,
  input: { role?: UserRole; status?: AccountStatus }
): { ok: true } | { error: string } {
  if (adminId === targetUserId && input.status === "suspended") {
    return { error: "You cannot suspend your own administrator account." };
  }
  const db = getSqliteDb();
  db.prepare(
    `UPDATE users SET
      role = COALESCE(?, role),
      status = COALESCE(?, status),
      updated_at = ?
     WHERE id = ?`
  ).run(
    input.role ?? null,
    input.status ?? null,
    new Date().toISOString(),
    targetUserId
  );
  return { ok: true };
}

export function getAdminReports(): ReportRecord[] {
  const db = getSqliteDb();
  const rows = db
    .prepare(
      `SELECT r.*,
        u.username AS reporter_username,
        a.name AS target_app_name,
        a.slug AS target_app_slug,
        c.body AS target_comment_body
       FROM reports r
       LEFT JOIN users u ON u.id = r.reporter_id
       LEFT JOIN apps a ON a.id = r.target_app_id
       LEFT JOIN comments c ON c.id = r.target_comment_id
       ORDER BY CASE r.status WHEN 'open' THEN 0 ELSE 1 END, r.created_at DESC`
    )
    .all() as Array<Record<string, unknown>>;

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

export function resolveReportByAdmin(
  adminId: string,
  reportId: string,
  input: {
    status: "resolved" | "dismissed";
    resolutionNote?: string;
    removeTarget?: boolean;
  }
): { ok: true } | { error: string } {
  const db = getSqliteDb();
  const report = db
    .prepare("SELECT * FROM reports WHERE id = ?")
    .get(reportId) as Record<string, unknown> | undefined;
  if (!report) return { error: "Report not found." };

  const now = new Date().toISOString();
  db.exec("BEGIN");
  try {
    if (input.removeTarget) {
      if (report.target_type === "comment" && report.target_comment_id) {
        const cmt = db
          .prepare("SELECT app_id FROM comments WHERE id = ?")
          .get(String(report.target_comment_id)) as { app_id: string } | undefined;
        db.prepare("DELETE FROM comments WHERE id = ?").run(
          String(report.target_comment_id)
        );
        if (cmt) {
          const countRow = db
            .prepare(
              "SELECT COUNT(*) AS count FROM comments WHERE app_id = ? AND is_deleted = 0"
            )
            .get(cmt.app_id) as { count: number };
          db.prepare("UPDATE apps SET comment_count = ? WHERE id = ?").run(
            Number(countRow.count ?? 0),
            cmt.app_id
          );
        }
      } else if (report.target_type === "app" && report.target_app_id) {
        db.prepare("UPDATE apps SET status = 'unpublished', updated_at = ? WHERE id = ?").run(
          now,
          String(report.target_app_id)
        );
      }
    }

    db.prepare(
      `UPDATE reports SET status = ?, resolved_by = ?, resolution_note = ?, resolved_at = ? WHERE id = ?`
    ).run(
      input.status,
      adminId,
      input.resolutionNote || "",
      now,
      reportId
    );
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return { ok: true };
}

export function createCategoryByAdmin(input: {
  name: string;
  description?: string;
}) {
  const db = getSqliteDb();
  const slug = slugify(input.name);
  const id = `cat-${slug}`;
  const maxOrder = db
    .prepare("SELECT COALESCE(MAX(sort_order), 0) AS m FROM categories")
    .get() as { m: number };
  db.prepare(
    "INSERT INTO categories (id, slug, name, description, sort_order) VALUES (?, ?, ?, ?, ?)"
  ).run(id, slug, input.name.trim(), input.description?.trim() || "", Number(maxOrder.m) + 1);
  return { id, slug };
}

export function updateCategoryByAdmin(
  id: string,
  input: { name: string; description?: string }
) {
  const db = getSqliteDb();
  db.prepare("UPDATE categories SET name = ?, description = ? WHERE id = ?").run(
    input.name.trim(),
    input.description?.trim() || "",
    id
  );
}

export function deleteCategoryByAdmin(id: string): { ok: true } | { error: string } {
  const db = getSqliteDb();
  const count = db
    .prepare("SELECT COUNT(*) AS c FROM apps WHERE category_id = ?")
    .get(id) as { c: number };
  if (Number(count.c) > 0) {
    return {
      error: "Cannot delete a category that still contains applications.",
    };
  }
  db.prepare("DELETE FROM categories WHERE id = ?").run(id);
  return { ok: true };
}

export function createTagByAdmin(name: string) {
  const db = getSqliteDb();
  const slug = slugify(name);
  const id = `tag-${slug}`;
  db.prepare(
    "INSERT OR IGNORE INTO tags (id, slug, name) VALUES (?, ?, ?)"
  ).run(id, slug, name.trim());
}

export function deleteTagByAdmin(id: string) {
  const db = getSqliteDb();
  db.prepare("DELETE FROM tags WHERE id = ?").run(id);
}

export function removeAllDemoDataByAdmin() {
  const db = getSqliteDb();
  db.exec("BEGIN");
  try {
    db.prepare(
      "DELETE FROM featured_apps WHERE app_id IN (SELECT id FROM apps WHERE is_demo = 1)"
    ).run();
    db.prepare("DELETE FROM collections WHERE is_demo = 1").run();
    db.prepare("DELETE FROM apps WHERE is_demo = 1").run();
    db.prepare("DELETE FROM developers WHERE is_demo = 1").run();
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
