import "server-only";
import { getAdminEmails } from "@/lib/config";
import { getDb } from "@/lib/db/client";
import { sendEmail } from "@/lib/email";
import type { UserProfile } from "@/lib/types";
import { getSiteUrl } from "@/lib/utils";

export async function emailAdminsAboutSubmission(
  user: UserProfile,
  appName: string
) {
  await sendEmail({
    to: getAdminEmails(),
    subject: `New app to review: ${appName}`,
    text: `${user.fullName} (@${user.username}) submitted ${appName}.\n\nReview it: ${getSiteUrl()}/admin`,
  });
}

export async function emailSubmitterAboutReview(
  appId: string,
  decision: "approved" | "rejected" | "unpublished",
  reviewerNotes: string
) {
  const db = await getDb();
  const row = await db.get<{ name: string; slug: string; email: string }>(
    `SELECT a.name, a.slug, p.email
     FROM apps a JOIN profiles p ON p.id = a.submitted_by
     WHERE a.id = ?`,
    [appId]
  );
  if (!row) return;
  const note = reviewerNotes.trim() ? `\n\nReviewer note: ${reviewerNotes.trim()}` : "";
  const submissions = `${getSiteUrl()}/submissions`;
  const messages = {
    approved: {
      subject: `${row.name} is live on Launchpad`,
      text: `Your app was approved: ${getSiteUrl()}/apps/${row.slug}${note}`,
    },
    rejected: {
      subject: `${row.name} needs changes`,
      text: `Your submission was not approved yet.${note}\n\nEdit and resubmit it: ${submissions}`,
    },
    unpublished: {
      subject: `${row.name} was unpublished`,
      text: `Your app is no longer listed on Launchpad.${note}\n\nSee its status: ${submissions}`,
    },
  };
  await sendEmail({ to: [row.email], ...messages[decision] });
}
