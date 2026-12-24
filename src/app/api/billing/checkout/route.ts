import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getDodo,
  getListingProductId,
  isBillingConfigured,
} from "@/lib/billing/dodo";
import {
  createOrder,
  failOrder,
  getAppById,
  getCurrentOffer,
  isAppPaid,
  isWebsiteAlreadyListed,
  setOrderSession,
} from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { getSiteUrl } from "@/lib/utils";

/** `price` is what the buyer saw, so nobody is charged more than expected. */
const checkoutSchema = z.object({ appId: z.uuid(), price: z.number() });

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  if (!isBillingConfigured()) {
    return NextResponse.json(
      { error: "Payments are not open yet. Your app is saved as a draft." },
      { status: 503 }
    );
  }
  const limited = await rateLimit(`checkout:${user.id}`, 20, 3600);
  if (limited) return limited;

  const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const app = await getAppById(parsed.data.appId, user.id);
  if (!app || app.submittedBy !== user.id) {
    return NextResponse.json({ error: "App not found." }, { status: 404 });
  }
  if (app.status !== "draft" || (await isAppPaid(app.id))) {
    return NextResponse.json(
      { error: "This app is already paid for." },
      { status: 409 }
    );
  }
  if (await isWebsiteAlreadyListed(app.id, app.websiteUrl)) {
    return NextResponse.json(
      { error: "An app with this website is already listed or in review." },
      { status: 409 }
    );
  }

  const offer = await getCurrentOffer();
  if (offer.price !== parsed.data.price) {
    return NextResponse.json(
      {
        error: `The price is now $${offer.price}. Continue if that works for you.`,
        price: offer.price,
      },
      { status: 409 }
    );
  }

  let orderId: string | undefined;
  try {
    const productId = await getListingProductId(offer.price);
    orderId = await createOrder({
      userId: user.id,
      appId: app.id,
      productId,
      listPrice: offer.price,
    });
    const session = await getDodo().checkoutSessions.create({
      product_cart: [{ product_id: productId, quantity: 1 }],
      customer: { email: user.email, name: user.fullName },
      metadata: { order_id: orderId },
      return_url: `${getSiteUrl()}/submissions?order=${orderId}`,
      cancel_url: `${getSiteUrl()}/submissions`,
    });
    if (!session.checkout_url) throw new Error("Dodo returned no checkout URL");
    await setOrderSession(orderId, session.session_id);
    return NextResponse.json({ url: session.checkout_url });
  } catch (err) {
    console.error("[billing/checkout]", err);
    if (orderId) await failOrder(orderId);
    return NextResponse.json(
      {
        error:
          "Could not open the payment page. You have not been charged, and your app is saved as a draft.",
      },
      { status: 502 }
    );
  }
}
