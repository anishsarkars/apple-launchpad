// Applies supabase/migrations to the database in DATABASE_URL. Each file runs
// once, in its own transaction.
//   npm run db:migrate [-- --with-demo]
// `npm run build` also calls it with --on-deploy, which only does something in
// a Vercel production build that has every Supabase value.
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

if (process.argv.includes("--on-deploy")) {
  const ready =
    process.env.VERCEL_ENV === "production" &&
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
    (process.env.DATABASE_URL || process.env.POSTGRES_URL);
  if (!ready) process.exit(0);
}

const connection = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!connection) {
  console.error("Set DATABASE_URL (for example in .env.local) first.");
  process.exit(1);
}

const url = new URL(connection);
const sslMode = url.searchParams.get("sslmode");
url.searchParams.delete("sslmode");
const isLocal = ["localhost", "127.0.0.1"].includes(url.hostname);
const ca = process.env.DATABASE_CA_CERT;
const client = new pg.Client({
  connectionString: url.toString(),
  ssl:
    isLocal || sslMode === "disable"
      ? false
      : ca
        ? { ca }
        : { rejectUnauthorized: false },
});

async function runOnce(id, sql) {
  await client.query("BEGIN");
  try {
    // Two deployments at once take turns.
    await client.query("SELECT pg_advisory_xact_lock(4207311)");
    const done = await client.query(
      "SELECT 1 FROM app_private.migrations WHERE id = $1",
      [id]
    );
    if (!done.rowCount) {
      await client.query(sql);
      await client.query(
        "INSERT INTO app_private.migrations (id) VALUES ($1)",
        [id]
      );
    }
    await client.query("COMMIT");
    console.log(`${done.rowCount ? "skip " : "apply"}  ${id}`);
  } catch (err) {
    await client.query("ROLLBACK");
    throw new Error(`${id}: ${err.message}`);
  }
}

/** Recognises tables that were created by pasting files into the SQL editor. */
async function adoptManualSetup() {
  await client.query(`
    INSERT INTO app_private.migrations (id)
    SELECT file FROM (VALUES
      ('0001_initial_schema.sql', to_regclass('public.profiles')),
      ('0003_billing_and_settings.sql', to_regclass('public.site_settings'))
    ) AS t(file, tbl)
    WHERE tbl IS NOT NULL
    ON CONFLICT DO NOTHING
  `);
}

await client.connect();
try {
  // Kept outside the public schema, which Supabase exposes through its API.
  await client.query(`
    CREATE SCHEMA IF NOT EXISTS app_private;
    CREATE TABLE IF NOT EXISTS app_private.migrations (
      id text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    );
  `);
  await adoptManualSetup();
  const dir = path.join(process.cwd(), "supabase", "migrations");
  for (const file of fs.readdirSync(dir).sort()) {
    await runOnce(file, fs.readFileSync(path.join(dir, file), "utf8"));
  }
  if (process.argv.includes("--with-demo")) {
    await runOnce(
      "seed.sql",
      fs.readFileSync(path.join(process.cwd(), "supabase", "seed.sql"), "utf8")
    );
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
