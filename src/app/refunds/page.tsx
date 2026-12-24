import type { Metadata } from "next";
import { LegalPage } from "@/components/layout/legal-page";

export const metadata: Metadata = { title: "Refund Policy" };

export default function RefundsPage() {
  return (
    <LegalPage
      title="Refund Policy"
      updated="December 24, 2026"
      sections={(owner) => [
        {
          heading: "What you pay for",
          body: "A one-time fee to review, launch and list one app. It is not a subscription and does not renew.",
        },
        {
          heading: "When we refund",
          body: "We refund the fee in full if we decide not to list your app, if you ask before we have reviewed it, if you were charged twice for the same app, or if a problem on our side kept an approved app from being listed.",
        },
        {
          heading: "When we do not",
          body: "We do not refund the fee once your app has launched, because of its rank or the number of views or installs it got, or when a listing was removed for breaking our terms. This does not affect rights you have by law.",
        },
        {
          heading: "How to ask",
          body: `Email ${owner.email} with the app name and the email address you paid with. Refunds go back to the original payment method, and a full refund removes the listing.`,
        },
      ]}
    />
  );
}
