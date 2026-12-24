import "server-only";
import { getDb } from "@/lib/db/client";
import { isUuid } from "@/lib/utils";

export interface OrderRecord {
  id: string;
  plan: string;
  status: "pending" | "paid" | "failed" | "refunded";
  createdAt: string;
}

export async function createOrder(input: {
  userId: string;
  appId: string;
  plan: string;
  productId: string;
  durationDays: number;
}): Promise<string> {
  const db = await getDb();
  const row = await db.get<{ id: string }>(
    `INSERT INTO orders (user_id, app_id, plan, product_id, duration_days)
     VALUES (?, ?, ?, ?, ?) RETURNING id`,
    [
      input.userId,
      input.appId,
      input.plan,
      input.productId,
      input.durationDays,
    ]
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
    plan: string;
    status: OrderRecord["status"];
    created_at: string;
  }>(
    "SELECT id, plan, status, created_at FROM orders WHERE id = ? AND user_id = ?",
    [orderId, userId]
  );
  return row
    ? {
        id: row.id,
        plan: row.plan,
        status: row.status,
        createdAt: row.created_at,
      }
    : null;
}

export async function getPromotionEnd(appId: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.get<{ ends_at: string | null }>(
    "SELECT max(ends_at) AS ends_at FROM promotions WHERE app_id = ? AND ends_at > now()",
    [appId]
  );
  return row?.ends_at ?? null;
}

/**
 * Marks an order paid and starts its promotion. Dodo can deliver a webhook more
 * than once; only the first delivery changes anything.
 */
export async function fulfilOrder(input: {
  orderId: string;
  paymentId: string;
  productIds: string[];
  amount: number;
  currency: string;
}): Promise<"fulfilled" | "already_handled" | "unknown_order"> {
  if (!isUuid(input.orderId)) return "unknown_order";
  const db = await getDb();
  return db.tx(async (tx) => {
    const order = await tx.get<{
      app_id: string | null;
      user_id: string | null;
      product_id: string;
      duration_days: number;
      status: OrderRecord["status"];
    }>(
      `SELECT app_id, user_id, product_id, duration_days, status
       FROM orders WHERE id = ? FOR UPDATE`,
      [input.orderId]
    );
    if (!order || !input.productIds.includes(order.product_id)) {
      return "unknown_order";
    }
    if (order.status === "paid" || order.status === "refunded") {
      return "already_handled";
    }

    await tx.run(
      `UPDATE orders SET status = 'paid', payment_id = ?, amount = ?, currency = ?, paid_at = now()
       WHERE id = ?`,
      [input.paymentId, input.amount, input.currency, input.orderId]
    );
    if (!order.app_id) return "fulfilled";

    // Lock the app so two payments at once queue up instead of overlapping.
    const app = await tx.get<{ name: string; slug: string }>(
      "SELECT name, slug FROM apps WHERE id = ? FOR UPDATE",
      [order.app_id]
    );
    // Buying again while promoted adds time to the end.
    await tx.run(
      `INSERT INTO promotions (app_id, order_id, starts_at, ends_at)
       SELECT ?, ?, s.starts_at, s.starts_at + ?::int * interval '1 day'
       FROM (
         SELECT greatest(now(), coalesce(max(ends_at), now())) AS starts_at
         FROM promotions WHERE app_id = ?
       ) s`,
      [order.app_id, input.orderId, order.duration_days, order.app_id]
    );
    if (order.user_id && app) {
      await tx.run(
        `INSERT INTO notifications (user_id, type, title, body, link_url)
         VALUES (?, 'promotion_started', ?, ?, ?)`,
        [
          order.user_id,
          `${app.name} is now promoted`,
          `Payment received. Your ${order.duration_days}-day promotion is active.`,
          `/apps/${app.slug}`,
        ]
      );
    }
    return "fulfilled";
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

/** A full refund ends the promotion it paid for. */
export async function refundOrder(paymentId: string): Promise<boolean> {
  const db = await getDb();
  return db.tx(async (tx) => {
    const order = await tx.get<{ id: string }>(
      "UPDATE orders SET status = 'refunded' WHERE payment_id = ? RETURNING id",
      [paymentId]
    );
    if (!order) return false;
    await tx.run("DELETE FROM promotions WHERE order_id = ?", [order.id]);
    return true;
  });
}
