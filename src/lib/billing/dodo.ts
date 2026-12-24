import "server-only";
import DodoPayments from "dodopayments";
import { isSupabaseConfigured } from "@/lib/config";
import { getSetting, setSettingOnce } from "@/lib/db/settings-repo";
import type { UserProfile } from "@/lib/types";

export function isBillingConfigured(): boolean {
  return Boolean(
    process.env.DODO_PAYMENTS_API_KEY && process.env.DODO_PAYMENTS_WEBHOOK_KEY
  );
}

/** Only the demo (no Supabase and no Dodo) and administrators list for free. */
export function mustPayToList(user: UserProfile): boolean {
  return (
    user.role !== "admin" && (isBillingConfigured() || isSupabaseConfigured())
  );
}

// Real charges need an explicit opt-in.
function getEnvironment(): "live_mode" | "test_mode" {
  return process.env.DODO_PAYMENTS_ENVIRONMENT === "live_mode"
    ? "live_mode"
    : "test_mode";
}

export function getDodo(): DodoPayments {
  return new DodoPayments({
    bearerToken: process.env.DODO_PAYMENTS_API_KEY,
    webhookKey: process.env.DODO_PAYMENTS_WEBHOOK_KEY,
    environment: getEnvironment(),
    timeout: 15_000,
  });
}

/**
 * Each price needs its own Dodo product. It is created the first time someone
 * buys at that price, and its id is remembered in the database.
 */
export async function getListingProductId(price: number): Promise<string> {
  const key = `dodo_product:${getEnvironment()}:${price}`;
  const saved = await getSetting<string>(key);
  if (saved) return saved;

  const product = await getDodo().products.create({
    name: `Launchpad app listing ($${price})`,
    description: "One-time payment to review and list one app on Launchpad.",
    tax_category: "digital_products",
    price: {
      type: "one_time_price",
      currency: "USD",
      price: price * 100,
      discount: 0,
      purchasing_power_parity: false,
    },
  });
  return setSettingOnce(key, product.product_id);
}
