import { connection, NextResponse } from "next/server";
import { isBillingConfigured } from "@/lib/billing/dodo";
import { getMissingSettings, isSupabaseConfigured } from "@/lib/config";
import { getDb } from "@/lib/db/client";
import { isEmailConfigured } from "@/lib/email";

export async function GET() {
  await connection();
  const services = {
    storage: isSupabaseConfigured() ? "supabase" : "temporary demo",
    payments: isBillingConfigured(),
    email: isEmailConfigured(),
    missing: getMissingSettings(),
  };
  try {
    await (await getDb()).get("SELECT 1 FROM categories LIMIT 1");
    return NextResponse.json({ ok: true, ...services });
  } catch (err) {
    console.error("[health]", err);
    return NextResponse.json({ ok: false, ...services }, { status: 503 });
  }
}
