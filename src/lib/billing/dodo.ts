import "server-only";
import DodoPayments from "dodopayments";

export const PROMOTION_PLANS = [
  {
    id: "week",
    name: "7 days",
    durationDays: 7,
    productEnv: "DODO_PRODUCT_PROMOTE_7_DAYS",
  },
  {
    id: "month",
    name: "30 days",
    durationDays: 30,
    productEnv: "DODO_PRODUCT_PROMOTE_30_DAYS",
  },
] as const;

export interface PlanOffer {
  id: string;
  name: string;
  durationDays: number;
  productId: string;
  priceLabel: string;
}

export function isBillingConfigured(): boolean {
  return Boolean(
    process.env.DODO_PAYMENTS_API_KEY && process.env.DODO_PAYMENTS_WEBHOOK_KEY
  );
}

export function getDodo(): DodoPayments {
  return new DodoPayments({
    bearerToken: process.env.DODO_PAYMENTS_API_KEY,
    webhookKey: process.env.DODO_PAYMENTS_WEBHOOK_KEY,
    // Real charges need an explicit opt-in.
    environment:
      process.env.DODO_PAYMENTS_ENVIRONMENT === "live_mode"
        ? "live_mode"
        : "test_mode",
    timeout: 15_000,
  });
}

export function findPlan(planId: string) {
  const plan = PROMOTION_PLANS.find((p) => p.id === planId);
  const productId = plan && process.env[plan.productEnv];
  return plan && productId ? { ...plan, productId } : null;
}

/** Prices come from the Dodo products, so the page always matches checkout. */
export async function getPlanOffers(): Promise<PlanOffer[]> {
  if (!isBillingConfigured()) return [];
  const dodo = getDodo();
  const offers = await Promise.all(
    PROMOTION_PLANS.map(async ({ id }): Promise<PlanOffer | null> => {
      const plan = findPlan(id);
      if (!plan) return null;
      try {
        const { price } = await dodo.products.retrieve(plan.productId);
        if (price.type !== "one_time_price") {
          console.error(`[billing] ${plan.productEnv} must be a one-time product`);
          return null;
        }
        return {
          id: plan.id,
          name: plan.name,
          durationDays: plan.durationDays,
          productId: plan.productId,
          priceLabel: formatMoney(price.price, price.currency),
        };
      } catch (err) {
        console.error(`[billing] could not load ${plan.productEnv}`, err);
        return null;
      }
    })
  );
  return offers.filter((offer): offer is PlanOffer => offer !== null);
}

/** Dodo amounts are in the currency's smallest unit (cents, or whole yen). */
function formatMoney(amount: number, currency: string): string {
  const format = new Intl.NumberFormat("en-US", { style: "currency", currency });
  const digits = format.resolvedOptions().maximumFractionDigits ?? 2;
  return format.format(amount / 10 ** digits);
}
