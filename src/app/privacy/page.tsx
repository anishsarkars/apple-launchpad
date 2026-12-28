import type { Metadata } from "next";
import { LegalPage } from "@/components/layout/legal-page";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="December 28, 2026"
      sections={(owner) => [
        {
          heading: "What we collect",
          body: "Your name, username, email address and password (stored only in hashed form) when you register; the profile details, app listings, images, comments, votes, bookmarks, launch reminders and collections you add; and records of listings you pay for. Our hosting providers also log technical data such as IP addresses.",
        },
        {
          heading: "What is public",
          body: "Your name, username, profile details, published listings, comments, upvotes and public collections. Your email address, bookmarks, launch reminders and private collections are not shown to other visitors. Administrators can see your email address.",
        },
        {
          heading: "How we use it",
          body: "To run your account and listings, email you about your account, your submissions and launches you asked to be reminded of, process payments, and prevent abuse. We do not sell personal data.",
        },
        {
          heading: "Who processes it",
          body: "Vercel (hosting), Supabase (database, sign-in and file storage), Resend (email) and Dodo Payments (payments). We send your name and email address to Dodo Payments when you start a checkout. We never receive your card details.",
        },
        {
          heading: "Cookies",
          body: "We use cookies that keep you signed in, and store your theme in your browser. We do not use advertising cookies.",
        },
        {
          heading: "Keeping and deleting data",
          body: `We keep your data while you have an account. To get a copy of it, correct it, or delete your account, email ${owner.email}. We may keep payment records for as long as the law requires.`,
        },
      ]}
    />
  );
}
