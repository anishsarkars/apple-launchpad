import "server-only";
import { getDb } from "@/lib/db/client";

export interface HomepageSectionsConfig {
  showFeatured: boolean;
  showTrending: boolean;
  showPopularMac: boolean;
  showPopularMobile: boolean;
  showRecentlyAdded: boolean;
  showHiddenGems: boolean;
  showCollections: boolean;
}

const DEFAULT_CONFIG: HomepageSectionsConfig = {
  showFeatured: true,
  showTrending: true,
  showPopularMac: true,
  showPopularMobile: true,
  showRecentlyAdded: true,
  showHiddenGems: true,
  showCollections: true,
};

export async function getHomepageConfig(): Promise<HomepageSectionsConfig> {
  const db = await getDb();
  const row = await db.get("SELECT value FROM site_settings WHERE key = 'homepage_sections'") as { value: Partial<HomepageSectionsConfig> } | undefined;
  if (!row) return DEFAULT_CONFIG;
  return { ...DEFAULT_CONFIG, ...row.value };
}

export async function updateHomepageConfig(config: HomepageSectionsConfig) {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.run(`INSERT INTO site_settings (key, value, updated_at)
     VALUES ('homepage_sections', ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`, [JSON.stringify(config), now]);
}
