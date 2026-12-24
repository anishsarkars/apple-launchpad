import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { PGlite } from "@electric-sql/pglite";
import { Pool, types as pgTypes, type PoolClient } from "pg";
import {
  getDatabaseUrl,
  getLocalDataDir,
  isSupabaseConfigured,
} from "@/lib/config";

export type Row = Record<string, unknown>;

/** Queries use `?` placeholders, which become `$1`, `$2`… for Postgres. */
export interface Db {
  all<T = Row>(sql: string, params?: unknown[]): Promise<T[]>;
  get<T = Row>(sql: string, params?: unknown[]): Promise<T | undefined>;
  /** Runs a statement and returns the number of rows it changed. */
  run(sql: string, params?: unknown[]): Promise<number>;
  /** Commits when `fn` resolves and rolls back when it throws. */
  tx<T>(fn: (db: Db) => Promise<T>): Promise<T>;
}

const TIMESTAMPTZ = 1184;
const INT8 = 20;
const DATE = 1082;
const keepText = (value: string) => value;
const toIso = (value: string) => new Date(value).toISOString();

function numberPlaceholders(sql: string): string {
  let n = 0;
  return sql.replace(/\?/g, () => `$${++n}`);
}

type QueryFn = (
  sql: string,
  params: unknown[]
) => Promise<{ rows: unknown[]; changes: number }>;

function createDb(query: QueryFn, tx: Db["tx"]): Db {
  const exec = (sql: string, params: unknown[] = []) =>
    query(numberPlaceholders(sql), params);
  return {
    all: async <T>(sql: string, params?: unknown[]) =>
      (await exec(sql, params)).rows as T[],
    get: async <T>(sql: string, params?: unknown[]) =>
      (await exec(sql, params)).rows[0] as T | undefined,
    run: async (sql, params) => (await exec(sql, params)).changes,
    tx,
  };
}

// ---------------------------------------------------------------------------
// Supabase / any hosted Postgres
// ---------------------------------------------------------------------------

function createPool(): Pool {
  const url = new URL(getDatabaseUrl()!);
  // The driver would let sslmode override the ssl option below.
  const sslMode = url.searchParams.get("sslmode");
  url.searchParams.delete("sslmode");
  const isLocal = ["localhost", "127.0.0.1"].includes(url.hostname);
  const ca = process.env.DATABASE_CA_CERT;

  const pool = new Pool({
    connectionString: url.toString(),
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
    // Supabase signs its database certificate with its own CA. The connection is
    // always encrypted; set DATABASE_CA_CERT to verify the server as well.
    ssl:
      isLocal || sslMode === "disable"
        ? false
        : ca
          ? { ca }
          : { rejectUnauthorized: false },
    types: {
      getTypeParser: ((oid: number, format?: "text" | "binary") => {
        if (oid === TIMESTAMPTZ) return toIso;
        if (oid === INT8) return Number;
        if (oid === DATE) return keepText;
        return pgTypes.getTypeParser(oid, format as "text");
      }) as typeof pgTypes.getTypeParser,
    },
  });
  pool.on("error", (err) => console.error("[db] idle connection failed", err));
  return pool;
}

function poolQuery(client: Pool | PoolClient): QueryFn {
  return async (sql, params) => {
    const result = await client.query(sql, params);
    return { rows: result.rows, changes: result.rowCount ?? 0 };
  };
}

function connectPool(): Db {
  const pool = createPool();
  return createDb(poolQuery(pool), async (fn) => {
    const client = await pool.connect();
    const query = poolQuery(client);
    try {
      await query("BEGIN", []);
      const db = createDb(query, (inner) => inner(db));
      const result = await fn(db);
      await query("COMMIT", []);
      return result;
    } catch (err) {
      await query("ROLLBACK", []).catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  });
}

// ---------------------------------------------------------------------------
// Embedded Postgres for local development and the no-setup demo
// ---------------------------------------------------------------------------

function embeddedQuery(client: Pick<PGlite, "query">): QueryFn {
  return async (sql, params) => {
    const result = await client.query(sql, params, {
      parsers: { [TIMESTAMPTZ]: toIso, [INT8]: Number, [DATE]: keepText },
    });
    return { rows: result.rows, changes: result.affectedRows ?? 0 };
  };
}

async function connectEmbedded(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const dataDir = getLocalDataDir();
  if (dataDir) fs.mkdirSync(path.dirname(dataDir), { recursive: true });
  const lite = dataDir ? new PGlite(dataDir) : new PGlite();

  const { rows } = await lite.query(
    "SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = '_migrations'"
  );
  const root = process.cwd();
  if (rows.length === 0) {
    await lite.transaction(async (tx) => {
      await tx.exec(
        fs.readFileSync(path.join(root, "db", "local-supabase.sql"), "utf8")
      );
      await tx.exec("CREATE TABLE public._migrations (id text PRIMARY KEY)");
    });
  }

  const dir = path.join(root, "supabase", "migrations");
  for (const file of fs.readdirSync(dir).sort()) {
    const done = await lite.query("SELECT 1 FROM _migrations WHERE id = $1", [
      file,
    ]);
    if (done.rows.length > 0) continue;
    await lite.transaction(async (tx) => {
      await tx.exec(fs.readFileSync(path.join(dir, file), "utf8"));
      await tx.query("INSERT INTO _migrations (id) VALUES ($1)", [file]);
    });
  }

  const db = createDb(embeddedQuery(lite), (fn) =>
    lite.transaction((tx) => {
      const inner = createDb(embeddedQuery(tx as unknown as PGlite), (f) =>
        f(inner)
      );
      return fn(inner);
    }) as ReturnType<typeof fn>
  );
  const { seedDemoData } = await import("@/lib/db/seed-data");
  await seedDemoData(db);
  return db;
}

const globalForDb = globalThis as unknown as {
  __launchpadDb?: Promise<Db>;
};

export function getDb(): Promise<Db> {
  if (!globalForDb.__launchpadDb) {
    const connecting = isSupabaseConfigured()
      ? Promise.resolve(connectPool())
      : connectEmbedded();
    globalForDb.__launchpadDb = connecting;
    // Let the next request retry instead of caching a failed start.
    connecting.catch(() => {
      globalForDb.__launchpadDb = undefined;
    });
  }
  return globalForDb.__launchpadDb;
}
