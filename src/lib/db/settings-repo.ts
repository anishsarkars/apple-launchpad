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
  showTrending: false,
  showPopularMac: true,
  showPopularMobile: true,
  showRecentlyAdded: false,
  showHiddenGems: false,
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

export async function getSetting<T>(key: string): Promise<T | null> {
  const db = await getDb();
  const row = await db.get<{ value: T }>(
    "SELECT value FROM site_settings WHERE key = ?",
    [key]
  );
  return row?.value ?? null;
}

/** Saves a value unless another request saved one first; returns the winner. */
export async function setSettingOnce<T>(key: string, value: T): Promise<T> {
  const db = await getDb();
  await db.run(
    "INSERT INTO site_settings (key, value) VALUES (?, ?::jsonb) ON CONFLICT DO NOTHING",
    [key, JSON.stringify(value)]
  );
  return (await getSetting<T>(key)) ?? value;
}
