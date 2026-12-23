import "server-only";
import { getSqliteDb } from "@/lib/db/sqlite";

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

export function getHomepageConfig(): HomepageSectionsConfig {
  const db = getSqliteDb();
  const row = db
    .prepare("SELECT value FROM site_settings WHERE key = 'homepage_sections'")
    .get() as { value: string } | undefined;
  if (!row) return DEFAULT_CONFIG;
  try {
    return { ...DEFAULT_CONFIG, ...JSON.parse(row.value) };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function updateHomepageConfig(config: HomepageSectionsConfig) {
  const db = getSqliteDb();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES ('homepage_sections', ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
  ).run(JSON.stringify(config), now);
}
