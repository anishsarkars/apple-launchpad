import "server-only";
import { isBillingConfigured, mustPayToList } from "@/lib/billing/dodo";
import { getCurrentOffer, isAppPaid } from "@/lib/db";
import type { UserProfile } from "@/lib/types";

/**
 * What a user has to do before an app can go to review: nothing, pay `price`,
 * or wait because the Dodo keys are not set yet.
 */
export type ListingPayment =
  | { state: "none" }
  | { state: "closed" }
  | { state: "open"; price: number };

export async function getListingPayment(
  user: UserProfile,
  app?: { id: string; status: string }
): Promise<ListingPayment> {
  if (!mustPayToList(user)) return { state: "none" };
  if (app && (app.status !== "draft" || (await isAppPaid(app.id)))) {
    return { state: "none" };
  }
  if (!isBillingConfigured()) return { state: "closed" };
  return { state: "open", price: (await getCurrentOffer()).price };
}
