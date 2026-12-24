import "server-only";
import { getDb } from "@/lib/db/client";
import { notifyAdminsOfSubmission } from "@/lib/db/apps-repo";
import { getListingOffer, type ListingOffer } from "@/lib/pricing";
import { isUuid } from "@/lib/utils";

export interface OrderRecord {
  id: string;
  status: "pending" | "paid" | "failed" | "refunded" | "duplicate";
  listPrice: number;
}

/** The price rises with the number of paid listings. A refund frees its slot. */
export async function getCurrentOffer(): Promise<ListingOffer> {
  const db = await getDb();
  const row = await db.get<{ sold: number }>(
    "SELECT COUNT(*) AS sold FROM orders WHERE status = 'paid'"
  );
  return getListingOffer(row!.sold);
}

export async function isAppPaid(appId: string): Promise<boolean> {
  const db = await getDb();
  return Boolean(
    await db.get("SELECT 1 FROM orders WHERE app_id = ? AND status = 'paid'", [
      appId,
    ])
  );
}

/** Checked before taking money for an app that would be refused anyway. */
export async function isWebsiteAlreadyListed(
  appId: string,
  websiteUrl: string
): Promise<boolean> {
  const db = await getDb();
  return Boolean(
    await db.get(
      `SELECT 1 FROM apps
       WHERE id <> ? AND status IN ('pending', 'approved')
         AND lower(rtrim(website_url, '/')) = lower(rtrim(?, '/'))`,
      [appId, websiteUrl]
    )
  );
}

export async function createOrder(input: {
  userId: string;
  appId: string;
  productId: string;
  listPrice: number;
}): Promise<string> {
  const db = await getDb();
  const row = await db.get<{ id: string }>(
    `INSERT INTO orders (user_id, app_id, product_id, list_price)
     VALUES (?, ?, ?, ?) RETURNING id`,
    [input.userId, input.appId, input.productId, input.listPrice]
  );
  return row!.id;
}

export async function setOrderSession(orderId: string, sessionId: string) {
  const db = await getDb();
  await db.run("UPDATE orders SET checkout_session_id = ? WHERE id = ?", [
    sessionId,
    orderId,
  ]);
}

export async function getOrder(
  orderId: string,
  userId: string
): Promise<OrderRecord | null> {
  if (!isUuid(orderId)) return null;
  const db = await getDb();
  const row = await db.get<{
    id: string;
    status: OrderRecord["status"];
    list_price: number;
  }>("SELECT id, status, list_price FROM orders WHERE id = ? AND user_id = ?", [
    orderId,
    userId,
  ]);
  return row
    ? { id: row.id, status: row.status, listPrice: row.list_price }
    : null;
}

type FulfilResult =
  | { outcome: "submitted"; appName: string; userId: string | null }
  | { outcome: "already_handled" | "unknown_order" | "duplicate" };

/**
 * Marks an order paid and sends its app to review. Dodo can deliver a webhook
 * more than once; only the first delivery changes anything.
 */
export async function fulfilOrder(input: {
  orderId: string;
  paymentId: string;
  productIds: string[];
  amount: number;
  currency: string;
}): Promise<FulfilResult> {
  if (!isUuid(input.orderId)) return { outcome: "unknown_order" };
  const db = await getDb();
  return db.tx(async (tx): Promise<FulfilResult> => {
    const order = await tx.get<{
      app_id: string | null;
      user_id: string | null;
      product_id: string;
      status: OrderRecord["status"];
    }>(
      "SELECT app_id, user_id, product_id, status FROM orders WHERE id = ? FOR UPDATE",
      [input.orderId]
    );
    if (!order || !input.productIds.includes(order.product_id)) {
      return { outcome: "unknown_order" };
    }
    if (order.status !== "pending" && order.status !== "failed") {
      return { outcome: "already_handled" };
    }

    // Lock the app so two payments for it at once cannot both count.
    const app = order.app_id
      ? await tx.get<{ name: string; status: string }>(
          "SELECT name, status FROM apps WHERE id = ? FOR UPDATE",
          [order.app_id]
        )
      : undefined;
    const alreadyPaid = await tx.get(
      "SELECT 1 FROM orders WHERE app_id = ? AND status = 'paid'",
      [order.app_id]
    );
    const isDuplicate = !app || Boolean(alreadyPaid);

    await tx.run(
      `UPDATE orders SET status = ?, payment_id = ?, amount = ?, currency = ?, paid_at = now()
       WHERE id = ?`,
      [
        isDuplicate ? "duplicate" : "paid",
        input.paymentId,
        input.amount,
        input.currency,
        input.orderId,
      ]
    );

    if (isDuplicate) {
      await tx.run(
        `INSERT INTO notifications (user_id, type, title, body, link_url)
         SELECT id, 'payment_duplicate', 'A payment needs a refund', ?, '/admin'
         FROM profiles WHERE role = 'admin' AND status = 'active'`,
        [
          `Payment ${input.paymentId} is for an app that was already paid for or deleted. Refund it in Dodo.`,
        ]
      );
      return { outcome: "duplicate" };
    }

    if (app.status === "draft") {
      await tx.run("UPDATE apps SET status = 'pending' WHERE id = ?", [
        order.app_id,
      ]);
      await tx.run(
        "UPDATE submissions SET status = 'pending' WHERE app_id = ?",
        [order.app_id]
      );
    }
    const buyer = await tx.get<{ full_name: string; username: string }>(
      "SELECT full_name, username FROM profiles WHERE id = ?",
      [order.user_id]
    );
    if (buyer) {
      await tx.run(
        `INSERT INTO notifications (user_id, type, title, body, link_url)
         VALUES (?, 'listing_paid', ?, 'Payment received. Your app is now in review.', '/submissions')`,
        [order.user_id, `${app.name} is in review`]
      );
      await notifyAdminsOfSubmission(
        tx,
        { fullName: buyer.full_name, username: buyer.username },
        app.name
      );
    }
    return { outcome: "submitted", appName: app.name, userId: order.user_id };
  });
}

export async function failOrder(orderId: string) {
  if (!isUuid(orderId)) return;
  const db = await getDb();
  await db.run(
    "UPDATE orders SET status = 'failed' WHERE id = ? AND status = 'pending'",
    [orderId]
  );
}

/** A full refund takes the app it paid for out of the directory or the queue. */
export async function refundOrder(paymentId: string): Promise<void> {
  const db = await getDb();
  await db.tx(async (tx) => {
    const order = await tx.get<{ app_id: string | null; status: string }>(
      "SELECT app_id, status FROM orders WHERE payment_id = ? FOR UPDATE",
      [paymentId]
    );
    if (!order || order.status === "refunded") return;
    await tx.run("UPDATE orders SET status = 'refunded' WHERE payment_id = ?", [
      paymentId,
    ]);
    if (order.status !== "paid" || !order.app_id) return;
    const app = await tx.get<{ status: string }>(
      `UPDATE apps SET status =
         (CASE status WHEN 'approved' THEN 'unpublished' ELSE 'draft' END)::app_status
       WHERE id = ? AND status IN ('approved', 'pending', 'rejected')
       RETURNING status`,
      [order.app_id]
    );
    if (app) {
      await tx.run("UPDATE submissions SET status = ? WHERE app_id = ?", [
        app.status,
        order.app_id,
      ]);
    }
  });
}
