import type { Metadata } from "next";
import { LegalPage } from "@/components/layout/legal-page";

export const metadata: Metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="December 24, 2026"
      sections={(owner) => [
        {
          heading: "The service",
          body: `Launchpad is a weekly launch board and directory of Mac and iOS apps, run by ${owner.name}. It is not affiliated with Apple Inc. By creating an account you agree to these terms.`,
        },
        {
          heading: "Your account",
          body: "Give accurate details, keep your password private, and use one account per person. You are responsible for what happens under your account.",
        },
        {
          heading: "Listing an app",
          body: "Only list apps you made or have permission to list. You keep ownership of your content and allow us to show it on Launchpad and in links to it. Every listing is reviewed. We may decline, edit the category of, or remove a listing that is misleading, unlawful, harmful or infringes someone's rights.",
        },
        {
          heading: "Community rules",
          body: "Do not post spam, harass others, manipulate votes, or upload malware or content you have no right to share. We may remove content and suspend accounts that break these rules.",
        },
        {
          heading: "Payment",
          body: "Listing an app costs a one-time fee, shown before you pay. The price goes up as listings are sold, and the price at checkout is the one you pay. The fee covers the review and, if we approve the app, one launch week and its listing. It does not guarantee approval, a launch date, a rank, views or installs. If we ask for changes, you can resubmit the same app without paying again. Dodo Payments processes payments. See the refund policy for refunds.",
        },
        {
          heading: "Third-party apps",
          body: "Listed apps belong to their developers. We do not provide or support them, and your use of them is between you and the developer.",
        },
        {
          heading: "Liability",
          body: "The service is provided as it is, without a promise that it will always be available or free of errors. To the extent the law allows, we are not liable for indirect losses from using it. Nothing here limits rights you have by law.",
        },
        {
          heading: "Changes",
          body: "We may update these terms and will change the date above when we do.",
        },
      ]}
    />
  );
}
