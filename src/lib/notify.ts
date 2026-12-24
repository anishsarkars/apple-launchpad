import "server-only";
import { getAdminEmails } from "@/lib/config";
import { getDb } from "@/lib/db/client";
import { runLaunchJobs } from "@/lib/db/launch-repo";
import { sendEmail, sendEmails } from "@/lib/email";
import { formatLaunchDay, getLaunchPhase } from "@/lib/launch";
import { getSiteUrl } from "@/lib/utils";

export async function emailAdminsAboutSubmission(appName: string) {
  await sendEmail({
    to: getAdminEmails(),
    subject: `New app to review: ${appName}`,
    text: `${appName} was submitted.\n\nReview it: ${getSiteUrl()}/admin`,
  });
}

export async function emailSubmitterAboutReview(
  appId: string,
  decision: "approved" | "rejected" | "unpublished",
  reviewerNotes: string
) {
  const db = await getDb();
  const row = await db.get<{
    name: string;
    slug: string;
    launch_week: string | null;
    email: string;
  }>(
    `SELECT a.name, a.slug, a.launch_week, p.email
     FROM apps a JOIN profiles p ON p.id = a.submitted_by
     WHERE a.id = ?`,
    [appId]
  );
  if (!row) return;
  const note = reviewerNotes.trim() ? `\n\nReviewer note: ${reviewerNotes.trim()}` : "";
  const submissions = `${getSiteUrl()}/submissions`;
  const isUpcoming =
    row.launch_week !== null && getLaunchPhase(row.launch_week) === "upcoming";
  const messages = {
    approved: {
      subject: isUpcoming
        ? `${row.name} launches on ${formatLaunchDay(row.launch_week!)}`
        : `${row.name} is live on Launchpad`,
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

/** Runs the launch jobs and sends the emails they produce. */
export async function runLaunchJobsAndNotify(): Promise<number> {
  const emails = await runLaunchJobs();
  await sendEmails(
    emails.map(({ to, kind, appName, appSlug, rank }) => {
      const page = `${getSiteUrl()}/apps/${appSlug}`;
      const messages = {
        maker: {
          subject: `${appName} has launched`,
          text: `Your launch week has started. Voting is open until Sunday, so share your page and answer the comments.\n\n${page}`,
        },
        follower: {
          subject: `${appName} has launched`,
          text: `You asked us to tell you when ${appName} launched. Take a look and upvote it if you like it.\n\n${page}\n\nThis is the only email you get about this launch.`,
        },
        winner: {
          subject: `${appName} finished #${rank} this week`,
          text: `Congratulations. Your winner badge is ready in My apps: ${getSiteUrl()}/submissions`,
        },
      };
      return { to: [to], ...messages[kind] };
    })
  );
  return emails.length;
}
