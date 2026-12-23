export function isSupabaseConfigured(): boolean {
  const provider = process.env.DATABASE_PROVIDER;
  if (provider === "local") return false;
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function isAppleAuthEnabled(): boolean {
  return (
    isSupabaseConfigured() &&
    process.env.NEXT_PUBLIC_APPLE_AUTH_ENABLED === "true"
  );
}

export function getLocalDbPath(): string {
  if (process.env.LOCAL_DB_PATH) return process.env.LOCAL_DB_PATH;
  // Vercel functions can only write to /tmp, which is temporary and per-instance.
  return isVercel() ? "/tmp/launchpad.db" : ".data/launchpad.db";
}

export function isVercel(): boolean {
  return process.env.VERCEL === "1";
}
