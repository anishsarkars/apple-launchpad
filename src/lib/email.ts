import "server-only";

export function isEmailConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY && process.env.NOTIFICATION_FROM_EMAIL
  );
}

interface Email {
  to: string[];
  subject: string;
  text: string;
}

/** Never throws: a mail problem must not undo the action that triggered it. */
async function post(path: string, body: unknown): Promise<void> {
  try {
    const res = await fetch(`https://api.resend.com${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error("[email]", res.status, await res.text());
  } catch (err) {
    console.error("[email]", err);
  }
}

const withSender = (email: Email) => ({
  from: process.env.NOTIFICATION_FROM_EMAIL,
  ...email,
});

export async function sendEmail(email: Email): Promise<void> {
  if (!isEmailConfigured() || email.to.length === 0) return;
  await post("/emails", withSender(email));
}

/** Resend takes up to 100 emails in one request. */
export async function sendEmails(emails: Email[]): Promise<void> {
  if (!isEmailConfigured()) return;
  for (let i = 0; i < emails.length; i += 100) {
    await post("/emails/batch", emails.slice(i, i + 100).map(withSender));
  }
}
