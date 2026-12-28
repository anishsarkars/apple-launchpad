import "server-only";
import type { Db } from "@/lib/db/client";
import type {
  AppDetail,
  AppSummary,
  ApplePlatform,
  Category,
  Developer,
  PricingModel,
  AppStatus,
  Tag,
} from "@/lib/types";

export function parseUrls(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((s): s is string => typeof s === "string")
    : [];
}

export async function hydrateAppSummaries(
  db: Db,
  rows: Array<Record<string, unknown>>,
  viewerId?: string | null
): Promise<AppSummary[]> {
  if (rows.length === 0) return [];

  const appIds = rows.map((r) => String(r.id));
  const placeholders = appIds.map(() => "?").join(",");

  const platformRows = await db.all(`SELECT app_id, platform FROM app_platforms WHERE app_id IN (${placeholders})`, appIds) as Array<{ app_id: string; platform: ApplePlatform }>;

  const platformsMap = new Map<string, ApplePlatform[]>();
  for (const p of platformRows) {
    const list = platformsMap.get(p.app_id) ?? [];
    list.push(p.platform);
    platformsMap.set(p.app_id, list);
  }

  const featuredRows = await db.all(`SELECT app_id FROM featured_apps WHERE app_id IN (${placeholders})`, appIds) as Array<{ app_id: string }>;
  const featuredSet = new Set(featuredRows.map((f) => f.app_id));

  const votedSet = new Set<string>();
  const bookmarkedSet = new Set<string>();
  if (viewerId) {
    const voteRows = await db.all(`SELECT app_id FROM votes WHERE user_id = ? AND app_id IN (${placeholders})`, [viewerId, ...appIds]) as Array<{ app_id: string }>;
    voteRows.forEach((v) => votedSet.add(v.app_id));

    const bmRows = await db.all(`SELECT app_id FROM bookmarks WHERE user_id = ? AND app_id IN (${placeholders})`, [viewerId, ...appIds]) as Array<{ app_id: string }>;
    bmRows.forEach((b) => bookmarkedSet.add(b.app_id));
  }

  return rows.map((r) => {
    const id = String(r.id);

    return {
      id,
      slug: String(r.slug),
      name: String(r.name),
      tagline: String(r.tagline),
      iconUrl: String(r.icon_url),
      previews: parseUrls(r.screenshots).slice(0, 3),
      platforms: platformsMap.get(id) ?? [],
      category: {
        id: String(r.category_id),
        slug: String(r.category_slug),
        name: String(r.category_name),
        description: String(r.category_description ?? ""),
        sortOrder: Number(r.category_sort_order ?? 0),
      },
      developer: {
        id: String(r.developer_id),
        slug: String(r.developer_slug),
        name: String(r.developer_name),
        isVerified: Boolean(r.developer_verified),
      },
      pricingModel: r.pricing_model as PricingModel,
      priceDisplay: r.price_display ? String(r.price_display) : null,
      isPriceVerified: Boolean(r.is_price_verified),
      status: r.status as AppStatus,
      isFeatured: featuredSet.has(id),
      isHiddenGem: Boolean(r.is_hidden_gem),
      isDemo: Boolean(r.is_demo),
      upvoteCount: Number(r.upvote_count ?? 0),
      bookmarkCount: Number(r.bookmark_count ?? 0),
      commentCount: Number(r.comment_count ?? 0),
      weeklyVotes:
        r.weekly_votes !== undefined ? Number(r.weekly_votes) : undefined,
      hasUpvoted: votedSet.has(id),
      hasBookmarked: bookmarkedSet.has(id),
      publishedAt: r.published_at ? String(r.published_at) : null,
      createdAt: String(r.created_at),
      launchWeek: r.launch_week ? String(r.launch_week) : null,
    };
  });
}

/**
 * Approved, and launched if it has a launch week. Upcoming apps have a page and
 * a place on the launch schedule, but are not in the directory yet.
 */
export const LISTED =
  "(a.status = 'approved' AND (a.launch_week IS NULL OR a.launch_week <= (now() AT TIME ZONE 'utc')::date))";

export const COLLECTION_COVERS = `(SELECT json_agg(x.icon_url) FROM (
          SELECT a.icon_url FROM collection_apps ca JOIN apps a ON a.id = ca.app_id
          WHERE ca.collection_id = col.id AND ${LISTED}
          ORDER BY a.upvote_count DESC, a.id LIMIT 4) x) AS covers`;

export const BASE_APP_SELECT = `
  SELECT
    a.*,
    c.slug AS category_slug,
    c.name AS category_name,
    c.description AS category_description,
    c.sort_order AS category_sort_order,
    d.slug AS developer_slug,
    d.name AS developer_name,
    d.is_verified AS developer_verified
  FROM apps a
  JOIN categories c ON c.id = a.category_id
  JOIN developers d ON d.id = a.developer_id
`;

export async function hydrateAppDetail(
  db: Db,
  row: Record<string, unknown>,
  viewerId?: string | null
): Promise<AppDetail> {
  const [summary] = await hydrateAppSummaries(db, [row], viewerId);

  const tagRowsRaw = await db.all(`SELECT t.id, t.slug, t.name
       FROM tags t
       JOIN app_tags at ON at.tag_id = t.id
       WHERE at.app_id = ?
       ORDER BY t.name ASC`, [summary.id]) as Array<Record<string, unknown>>;

  const tagRows: Tag[] = tagRowsRaw.map((t) => ({
    id: String(t.id),
    slug: String(t.slug),
    name: String(t.name),
  }));

  const devRow = await db.get("SELECT * FROM developers WHERE id = ?", [summary.developer.id]) as Record<string, unknown>;

  const featRow = await db.get("SELECT editorial_note FROM featured_apps WHERE app_id = ?", [summary.id]) as { editorial_note?: string } | undefined;

  const screenshots = parseUrls(row.screenshots);

  const developerFull: Developer = {
    id: String(devRow.id),
    ownerUserId: devRow.owner_user_id ? String(devRow.owner_user_id) : null,
    slug: String(devRow.slug),
    name: String(devRow.name),
    avatarUrl: devRow.avatar_url ? String(devRow.avatar_url) : null,
    description: String(devRow.description ?? ""),
    websiteUrl: devRow.website_url ? String(devRow.website_url) : null,
    twitterUrl: devRow.twitter_url ? String(devRow.twitter_url) : null,
    githubUrl: devRow.github_url ? String(devRow.github_url) : null,
    isVerified: Boolean(devRow.is_verified),
    isDemo: Boolean(devRow.is_demo),
    createdAt: String(devRow.created_at),
    updatedAt: String(devRow.updated_at),
  };

  return {
    ...summary,
    description: String(row.description),
    screenshots,
    videoUrl: row.video_url ? String(row.video_url) : null,
    websiteUrl: String(row.website_url),
    appStoreUrl: row.app_store_url ? String(row.app_store_url) : null,
    macAppStoreUrl: row.mac_app_store_url
      ? String(row.mac_app_store_url)
      : null,
    version: row.version ? String(row.version) : null,
    lastVerifiedAt: row.last_verified_at ? String(row.last_verified_at) : null,
    submittedBy: row.submitted_by ? String(row.submitted_by) : null,
    tags: tagRows,
    developerFull,
    editorialNote: featRow?.editorial_note || undefined,
  };
}

export function mapCategoryRow(row: Record<string, unknown>): Category {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    description: String(row.description ?? ""),
    sortOrder: Number(row.sort_order ?? 0),
    appCount: row.app_count !== undefined ? Number(row.app_count) : undefined,
    covers: parseUrls(row.covers),
  };
}
