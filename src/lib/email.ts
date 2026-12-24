import "server-only";

export function isEmailConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY && process.env.NOTIFICATION_FROM_EMAIL
  );
}

/** Never throws: a mail problem must not undo the action that triggered it. */
export async function sendEmail(input: {
  to: string[];
  subject: string;
  text: string;
}): Promise<void> {
  if (!isEmailConfigured() || input.to.length === 0) return;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.NOTIFICATION_FROM_EMAIL,
        ...input,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error("[email]", res.status, await res.text());
  } catch (err) {
    console.error("[email]", err);
  }
}
