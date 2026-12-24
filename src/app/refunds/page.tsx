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
          heading: "What you can buy",
          body: "Listing an app is free. The only paid product is a one-time promotion of a published app for a fixed number of days. It does not renew.",
        },
        {
          heading: "When we refund",
          body: "We refund a promotion in full if it did not start or did not appear as described because of a problem on our side, or if you ask within 24 hours of buying it.",
        },
        {
          heading: "When we do not",
          body: "We do not refund promotions because of the number of views or installs they brought, or when a listing was removed for breaking our terms. This does not affect rights you have by law.",
        },
        {
          heading: "How to ask",
          body: `Email ${owner.email} with the app name and the email address you paid with. Refunds go back to the original payment method, and a full refund ends the promotion.`,
        },
      ]}
    />
  );
}
