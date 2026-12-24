import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { findPlan, getDodo, isBillingConfigured } from "@/lib/billing/dodo";
import {
  canPromoteApp,
  createOrder,
  failOrder,
  getAppById,
  setOrderSession,
} from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { getSiteUrl } from "@/lib/utils";

const checkoutSchema = z.object({ appId: z.uuid(), plan: z.string() });

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  if (!isBillingConfigured()) {
    return NextResponse.json(
      { error: "Promotions are not available yet." },
      { status: 503 }
    );
  }
  const limited = await rateLimit(`checkout:${user.id}`, 10, 3600);
  if (limited) return limited;

  const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
  const plan = parsed.success ? findPlan(parsed.data.plan) : null;
  if (!parsed.success || !plan) {
    return NextResponse.json({ error: "Choose a plan." }, { status: 400 });
  }

  const app = await getAppById(parsed.data.appId, user.id);
  if (!app || !canPromoteApp(user, app)) {
    return NextResponse.json(
      { error: "You can only promote your own published apps." },
      { status: 403 }
    );
  }

  const orderId = await createOrder({
    userId: user.id,
    appId: app.id,
    plan: plan.id,
    productId: plan.productId,
    durationDays: plan.durationDays,
  });
  const promoteUrl = `${getSiteUrl()}/apps/${app.slug}/promote`;

  try {
    const session = await getDodo().checkoutSessions.create({
      product_cart: [{ product_id: plan.productId, quantity: 1 }],
      customer: { email: user.email, name: user.fullName },
      metadata: { order_id: orderId },
      return_url: `${promoteUrl}?order=${orderId}`,
      cancel_url: promoteUrl,
    });
    if (!session.checkout_url) throw new Error("Dodo returned no checkout URL");
    await setOrderSession(orderId, session.session_id);
    return NextResponse.json({ url: session.checkout_url });
  } catch (err) {
    console.error("[billing/checkout]", err);
    await failOrder(orderId);
    return NextResponse.json(
      { error: "Could not start checkout. You have not been charged." },
      { status: 502 }
    );
  }
}
