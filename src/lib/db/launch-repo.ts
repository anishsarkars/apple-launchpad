import "server-only";
import { getDb, type Db } from "@/lib/db/client";
import { BASE_APP_SELECT, hydrateAppSummaries, LISTED } from "@/lib/db/mappers";
import {
  addWeeks,
  formatWeek,
  getBookableWeeks,
  getCurrentWeek,
} from "@/lib/launch";
import type { AppSummary, UserProfile } from "@/lib/types";

export interface LaunchEntry {
  app: AppSummary;
  rank: number;
  /** Upvotes received during the launch week, which decide the rank. */
  votes: number;
}

export interface UpcomingLaunch {
  app: AppSummary;
  week: string;
  followers: number;
  isFollowing: boolean;
}

export interface PastWeek {
  week: string;
  total: number;
  winners: LaunchEntry[];
}

/**
 * Votes count until the week closes; they cannot be cast before the launch.
 * Ties go to the app with more comments, then to the one submitted first.
 */
const RANKED_LAUNCHES = `
  SELECT r.id, r.launch_week, r.submitted_by, r.name, r.slug, r.votes,
    COUNT(*) OVER (PARTITION BY r.launch_week) AS total,
    ROW_NUMBER() OVER (
      PARTITION BY r.launch_week
      ORDER BY r.launch_rank ASC NULLS LAST, r.votes DESC, r.comment_count DESC, r.created_at ASC, r.id
    ) AS position
  FROM (
    SELECT a.*, COALESCE(a.launch_votes, (
      SELECT COUNT(*) FROM votes v
      WHERE v.app_id = a.id
        AND v.created_at < (a.launch_week + 7)::timestamp AT TIME ZONE 'utc'
    )) AS votes
    FROM apps a
    WHERE a.launch_week IS NOT NULL AND ${LISTED}
  ) r`;

interface RankedRow {
  id: string;
  launch_week: string;
  submitted_by: string | null;
  name: string;
  slug: string;
  votes: number;
  total: number;
  position: number;
}

async function toEntries(
  db: Db,
  ranked: RankedRow[],
  viewerId?: string | null
): Promise<LaunchEntry[]> {
  if (ranked.length === 0) return [];
  const rows = await db.all(
    `${BASE_APP_SELECT} WHERE a.id IN (${ranked.map(() => "?").join(",")})`,
    ranked.map((r) => r.id)
  );
  const apps = new Map(
    (await hydrateAppSummaries(db, rows, viewerId)).map((app) => [app.id, app])
  );
  return ranked.flatMap((r) => {
    const app = apps.get(r.id);
    return app
      ? [{ app, rank: Number(r.position), votes: Number(r.votes) }]
      : [];
  });
}

export async function getLaunches(
  week: string,
  viewerId?: string | null,
  limit = 200
): Promise<LaunchEntry[]> {
  const db = await getDb();
  const ranked = await db.all<RankedRow>(
    `SELECT * FROM (${RANKED_LAUNCHES}) l
     WHERE l.launch_week = ? ORDER BY l.position LIMIT ?`,
    [week, limit]
  );
  return toEntries(db, ranked, viewerId);
}

/** Closed weeks, newest first, each with its top three. */
export async function getPastWeeks(limit = 12): Promise<PastWeek[]> {
  const db = await getDb();
  const ranked = await db.all<RankedRow>(
    `SELECT * FROM (${RANKED_LAUNCHES}) l
     WHERE l.launch_week < ? AND l.position <= 3
     ORDER BY l.launch_week DESC, l.position LIMIT ?`,
    [getCurrentWeek(), limit * 3]
  );
  const entries = new Map(
    (await toEntries(db, ranked)).map((entry) => [entry.app.id, entry])
  );
  const weeks = new Map<string, PastWeek>();
  for (const row of ranked) {
    const past = weeks.get(row.launch_week) ?? {
      week: row.launch_week,
      total: Number(row.total),
      winners: [],
    };
    const entry = entries.get(row.id);
    if (entry) past.winners.push(entry);
    weeks.set(row.launch_week, past);
  }
  return [...weeks.values()].slice(0, limit);
}

export async function getUpcomingLaunches(
  viewerId?: string | null,
  options: { limit?: number; appId?: string; week?: string } = {}
): Promise<UpcomingLaunch[]> {
  const db = await getDb();
  const where = ["a.status = 'approved'", "a.launch_week > ?"];
  const params: unknown[] = [getCurrentWeek()];
  if (options.appId) {
    where.push("a.id = ?");
    params.push(options.appId);
  }
  if (options.week) {
    where.push("a.launch_week = ?");
    params.push(options.week);
  }
  const rows = await db.all(
    `${BASE_APP_SELECT} WHERE ${where.join(" AND ")}
     ORDER BY a.launch_week ASC, a.created_at ASC LIMIT ?`,
    [...params, options.limit ?? 200]
  );
  if (rows.length === 0) return [];
  const apps = await hydrateAppSummaries(db, rows, viewerId);
  const counts = await db.all<{
    app_id: string;
    followers: number;
    following: boolean | null;
  }>(
    `SELECT app_id, COUNT(*) AS followers, BOOL_OR(user_id = ?::uuid) AS following
     FROM launch_reminders
     WHERE app_id IN (${apps.map(() => "?").join(",")}) GROUP BY app_id`,
    [viewerId ?? null, ...apps.map((app) => app.id)]
  );
  const byApp = new Map(counts.map((c) => [c.app_id, c]));
  return apps.map((app) => ({
    app,
    week: app.launchWeek!,
    followers: Number(byApp.get(app.id)?.followers ?? 0),
    isFollowing: Boolean(byApp.get(app.id)?.following),
  }));
}

/** Rank of one launched app within its week. */
export async function getLaunchResult(
  appId: string
): Promise<{ rank: number; votes: number; total: number } | null> {
  const db = await getDb();
  const row = await db.get<RankedRow>(
    `SELECT * FROM (${RANKED_LAUNCHES}) l WHERE l.id = ?`,
    [appId]
  );
  return row
    ? {
        rank: Number(row.position),
        votes: Number(row.votes),
        total: Number(row.total),
      }
    : null;
}

export async function toggleLaunchReminder(
  userId: string,
  appId: string
): Promise<{ isFollowing: boolean } | { error: string }> {
  const db = await getDb();
  const app = await db.get(
    "SELECT 1 FROM apps WHERE id = ? AND status = 'approved' AND launch_week > ?",
    [appId, getCurrentWeek()]
  );
  if (!app) return { error: "This app has already launched." };
  const removed = await db.run(
    "DELETE FROM launch_reminders WHERE user_id = ? AND app_id = ?",
    [userId, appId]
  );
  if (removed > 0) return { isFollowing: false };
  await db.run(
    "INSERT INTO launch_reminders (user_id, app_id) VALUES (?, ?) ON CONFLICT DO NOTHING",
    [userId, appId]
  );
  return { isFollowing: true };
}

/**
 * Moves a launch that has not begun. Administrators can also start an approved
 * app in the running week.
 */
export async function setLaunchWeek(
  actor: UserProfile,
  appId: string,
  week: string
): Promise<{ ok: true } | { error: string }> {
  const db = await getDb();
  const isAdmin = actor.role === "admin";
  return db.tx(async (tx): Promise<{ ok: true } | { error: string }> => {
    const app = await tx.get<{
      status: string;
      submitted_by: string | null;
      published_at: string | null;
    }>(
      "SELECT status, submitted_by, published_at FROM apps WHERE id = ? FOR UPDATE",
      [appId]
    );
    if (!app || (!isAdmin && app.submitted_by !== actor.id)) {
      return { error: "App not found." };
    }
    if (app.published_at && new Date(app.published_at) <= new Date()) {
      return { error: "This app has already launched." };
    }
    const isApproved = app.status === "approved";
    const allowed =
      getBookableWeeks().includes(week) ||
      (isAdmin && isApproved && week === getCurrentWeek());
    if (!allowed) return { error: "Choose one of the weeks in the list." };
    await tx.run(
      "UPDATE apps SET launch_week = ?, published_at = ? WHERE id = ?",
      [week, isApproved ? `${week}T00:00:00Z` : null, appId]
    );
    return { ok: true };
  });
}

export interface LaunchEmail {
  to: string;
  kind: "maker" | "follower" | "winner";
  appName: string;
  appSlug: string;
  rank?: number;
}

/**
 * Closes finished weeks and announces apps whose week has begun. Safe to run at
 * any time and more than once: each result and message happens only once.
 */
export async function runLaunchJobs(): Promise<LaunchEmail[]> {
  const db = await getDb();
  const current = getCurrentWeek();
  const emails: LaunchEmail[] = [];

  await db.tx(async (tx) => {
    // Two runs at once would both see the same unfinished work.
    await tx.get("SELECT pg_advisory_xact_lock(5005001)");

    const closed = await tx.all<RankedRow & { email: string | null }>(
      `WITH ranked AS (${RANKED_LAUNCHES})
       UPDATE apps SET launch_rank = ranked.position, launch_votes = ranked.votes
       FROM ranked
       WHERE apps.id = ranked.id AND ranked.launch_week < ?
         AND NOT EXISTS (
           SELECT 1 FROM apps done
           WHERE done.launch_week = ranked.launch_week AND done.launch_rank IS NOT NULL
         )
       RETURNING ranked.*,
         (SELECT email FROM profiles WHERE id = ranked.submitted_by) AS email`,
      [current]
    );
    for (const app of closed) {
      // Nobody wins a week with no votes, and old results are not news.
      const isRecent = app.launch_week >= addWeeks(current, -2);
      if (app.position > 3 || Number(app.votes) === 0 || !isRecent) continue;
      if (!app.submitted_by) continue;
      await tx.run(
        `INSERT INTO notifications (user_id, type, title, body, link_url)
         VALUES (?, 'launch_won', ?, ?, '/submissions')`,
        [
          app.submitted_by,
          `${app.name} finished #${app.position}`,
          `Your app was one of the top three in the week of ${formatWeek(app.launch_week)}. Your winner badge is in My apps.`,
        ]
      );
      if (app.email) {
        emails.push({
          to: app.email,
          kind: "winner",
          appName: app.name,
          appSlug: app.slug,
          rank: Number(app.position),
        });
      }
    }

    const started = await tx.all<{
      id: string;
      name: string;
      slug: string;
      submitted_by: string | null;
      email: string | null;
    }>(
      `UPDATE apps SET launch_announced = true
       WHERE status = 'approved' AND launch_week <= ? AND NOT launch_announced
       RETURNING id, name, slug, submitted_by,
         (SELECT email FROM profiles WHERE profiles.id = apps.submitted_by) AS email`,
      [current]
    );
    for (const app of started) {
      if (app.submitted_by) {
        await tx.run(
          `INSERT INTO notifications (user_id, type, title, body, link_url)
           VALUES (?, 'launch_started', ?, 'Voting is open until Sunday. Share your page and answer the comments.', ?)`,
          [app.submitted_by, `${app.name} has launched`, `/apps/${app.slug}`]
        );
        if (app.email) {
          emails.push({
            to: app.email,
            kind: "maker",
            appName: app.name,
            appSlug: app.slug,
          });
        }
      }
      const followers = await tx.all<{ user_id: string; email: string }>(
        `DELETE FROM launch_reminders r USING profiles p
         WHERE r.app_id = ? AND p.id = r.user_id
         RETURNING r.user_id, p.email`,
        [app.id]
      );
      for (const follower of followers) {
        if (follower.user_id === app.submitted_by) continue;
        await tx.run(
          `INSERT INTO notifications (user_id, type, title, body, link_url)
           VALUES (?, 'launch_reminder', ?, 'You asked us to tell you when it launched.', ?)`,
          [follower.user_id, `${app.name} has launched`, `/apps/${app.slug}`]
        );
        emails.push({
          to: follower.email,
          kind: "follower",
          appName: app.name,
          appSlug: app.slug,
        });
      }
    }
  });
  return emails;
}
