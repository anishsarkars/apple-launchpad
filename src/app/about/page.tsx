import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/tile";
import { getLegalDetails } from "@/lib/config";
import { LISTING_PRICES, SLOTS_PER_PRICE } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "How it works",
  description: "How weekly launches, votes, prices and badges work on Launchpad.",
};

const STEPS = [
  ["Add your app", "Name, icon, screenshots and links. Mac and iOS apps only."],
  ["Pick a Monday", "Choose one of the next eight weeks and pay once."],
  ["Launch", "We review every app. Yours goes live on Monday and collects votes until Sunday."],
];

const last = LISTING_PRICES.length - 1;
const QUESTIONS = [
  [
    "What does it cost?",
    `One payment per app. Every ${SLOTS_PER_PRICE} apps sold, the price goes up: ${LISTING_PRICES.map(
      (price) => `$${price}`
    ).join(", ")}. It stays at $${LISTING_PRICES[last]} after that.`,
  ],
  [
    "How are winners chosen?",
    "By upvotes during the launch week, from Monday 00:00 to Sunday 24:00 UTC. If two apps are level, the one with more comments is ahead. Payment never changes the order.",
  ],
  [
    "What do the top three get?",
    "A badge for their website, and a place among the winners on the results page of that week.",
  ],
  [
    "What happens after the week?",
    "Your app stays in the directory, where people can keep finding, saving and upvoting it. The result of the launch week no longer changes.",
  ],
  [
    "What if my app is not approved?",
    "We tell you what to change. You can edit it and send it again without paying again.",
  ],
  [
    "Can I change my launch week?",
    "Yes, in My apps, until the launch begins.",
  ],
];

export default function AboutPage() {
  const legal = getLegalDetails();
  return (
    <div className="mx-auto max-w-[1320px] px-3 pb-10 pt-14 sm:px-5">
      <PageHeader
        title="How it works"
        subtitle="Launchpad is a weekly launch for Mac and iOS apps, and a directory of every app that launched."
      />
      <ol className="grid gap-2 md:grid-cols-3">
        {STEPS.map(([title, text], index) => (
          <li
            key={title}
            className="flex min-h-56 flex-col rounded-md bg-surface p-5 md:min-h-80"
          >
            <span className="label text-ink-muted">Step {index + 1}</span>
            <span className="mt-auto text-2xl font-medium tracking-[-0.03em]">
              {title}
            </span>
            <span className="mt-2 text-[15px] text-ink-muted md:min-h-12">{text}</span>
          </li>
        ))}
      </ol>
      <Section title="Questions">
        <dl className="grid gap-2 md:grid-cols-2">
          {QUESTIONS.map(([question, answer]) => (
            <div key={question} className="rounded-md bg-surface p-5 sm:p-6">
              <dt className="text-[17px] font-medium">{question}</dt>
              <dd className="mt-2 text-[15px] leading-relaxed text-ink-muted">
                {answer}
              </dd>
            </div>
          ))}
        </dl>
      </Section>
      <div className="mt-14 text-center">
        <Link
          href="/submit"
          className="inline-block rounded-full bg-accent px-6 py-2.5 text-[15px] font-medium text-on-accent hover:bg-accent-hover"
        >
          Launch your app
        </Link>
        {legal && (
          <p className="mt-5 text-sm text-ink-muted">
            Something else?{" "}
            <a href={`mailto:${legal.email}`} className="link">
              {legal.email}
            </a>
          </p>
        )}
      </div>
    </div>
  );
}
