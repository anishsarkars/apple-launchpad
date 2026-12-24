import Link from "next/link";
import { getLegalDetails } from "@/lib/config";

export function Footer() {
  const links = [
    { href: "/launches", label: "Launches" },
    { href: "/directory", label: "All apps" },
    { href: "/developers", label: "Developers" },
    { href: "/submit", label: "Launch your app" },
    ...(getLegalDetails()
      ? [
          { href: "/terms", label: "Terms" },
          { href: "/privacy", label: "Privacy" },
          { href: "/refunds", label: "Refunds" },
        ]
      : []),
  ];

  return (
    <footer className="mt-20 bg-faint">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-5 py-8 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>Launchpad is independent and not affiliated with Apple Inc.</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-ink">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
