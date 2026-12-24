/** The Supabase integration on Vercel sets POSTGRES_URL. */
export function getDatabaseUrl(): string | undefined {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || undefined;
}

/** Supabase provides the database, sign-in and file storage together. */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      getDatabaseUrl()
  );
}

/** Folder of the embedded database, or null to keep it in memory. */
export function getLocalDataDir(): string | null {
  if (isVercel()) return null;
  return process.env.LOCAL_DB_PATH || ".data/postgres";
}

export function isVercel(): boolean {
  return process.env.VERCEL === "1";
}

/**
 * Who runs the site. The terms, privacy and refund pages stay hidden until both
 * values are set, because they are commitments made in that name.
 */
export function getLegalDetails(): { name: string; email: string } | null {
  const name = process.env.LEGAL_BUSINESS_NAME;
  const email = process.env.SUPPORT_EMAIL;
  return name && email ? { name, email } : null;
}

/** Accounts with these verified emails become administrators when they sign in. */
export function getAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

/** Names of the settings a live site still needs, for /api/health. */
export function getMissingSettings(): string[] {
  const names = [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "ADMIN_EMAILS",
    "DODO_PAYMENTS_API_KEY",
    "DODO_PAYMENTS_WEBHOOK_KEY",
    "RESEND_API_KEY",
    "NOTIFICATION_FROM_EMAIL",
    "LEGAL_BUSINESS_NAME",
    "SUPPORT_EMAIL",
  ].filter((name) => !process.env[name]);
  return getDatabaseUrl() ? names : ["DATABASE_URL", ...names];
}
