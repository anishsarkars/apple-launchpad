import { after, NextResponse } from "next/server";
import { getDodo, isBillingConfigured } from "@/lib/billing/dodo";
import { failOrder, fulfilOrder, refundOrder } from "@/lib/db";
import { emailAdminsAboutSubmission } from "@/lib/notify";

type WebhookEvent = ReturnType<
  ReturnType<typeof getDodo>["webhooks"]["unwrap"]
>;

export async function POST(request: Request) {
  if (!isBillingConfigured()) {
    return NextResponse.json({ error: "Not configured." }, { status: 503 });
  }

  const body = await request.text();
  let event: WebhookEvent;
  try {
    // Checks the signature and rejects old timestamps.
    event = getDodo().webhooks.unwrap(body, {
      headers: Object.fromEntries(request.headers),
    });
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  // An error here returns a 500, and Dodo then retries the delivery.
  switch (event.type) {
    case "payment.succeeded": {
      const payment = event.data;
      const orderId = String(payment.metadata?.order_id ?? "");
      if (!orderId) break; // A payment for something else in the same account.
      const result = await fulfilOrder({
        orderId,
        paymentId: payment.payment_id,
        productIds: (payment.product_cart ?? []).map((p) => p.product_id),
        amount: payment.total_amount,
        currency: payment.currency,
      });
      if (result.outcome === "submitted") {
        after(() => emailAdminsAboutSubmission(result.appName));
      } else if (result.outcome !== "already_handled") {
        console.error(
          `[webhooks/dodo] payment ${payment.payment_id}: ${result.outcome}`
        );
      }
      break;
    }
    case "payment.failed":
      await failOrder(String(event.data.metadata?.order_id ?? ""));
      break;
    case "refund.succeeded":
      if (!event.data.is_partial) await refundOrder(event.data.payment_id);
      break;
  }

  return NextResponse.json({ received: true });
}
