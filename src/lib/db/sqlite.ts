import "server-only";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { getLocalDbPath } from "@/lib/config";
import { seedSqliteDatabase } from "@/lib/db/seed-data";

const globalForDb = globalThis as unknown as {
  __launchpadDb?: DatabaseSync;
  __launchpadDbInitialized?: boolean;
};

function resolveDbPath(): string {
  const configured = getLocalDbPath();
  return path.isAbsolute(configured)
    ? configured
    : path.join(/*turbopackIgnore: true*/ process.cwd(), configured);
}

function runMigrations(db: DatabaseSync) {
  const migrationsDir = path.join(process.cwd(), "db", "migrations");
  if (!fs.existsSync(migrationsDir)) return;

  db.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `);

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  const checkStmt = db.prepare("SELECT 1 FROM _migrations WHERE id = ?");
  const markStmt = db.prepare("INSERT INTO _migrations (id) VALUES (?)");

  for (const file of files) {
    const exists = checkStmt.get(file);
    if (!exists) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
      db.exec(sql);
      markStmt.run(file);
    }
  }
}

export function getSqliteDb(): DatabaseSync {
  if (!globalForDb.__launchpadDb) {
    const dbPath = resolveDbPath();
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    const db = new DatabaseSync(dbPath);
    db.exec("PRAGMA journal_mode = WAL;");
    db.exec("PRAGMA foreign_keys = ON;");
    globalForDb.__launchpadDb = db;
  }

  if (!globalForDb.__launchpadDbInitialized) {
    runMigrations(globalForDb.__launchpadDb);
    seedSqliteDatabase(globalForDb.__launchpadDb);
    globalForDb.__launchpadDbInitialized = true;
  }

  return globalForDb.__launchpadDb;
}
