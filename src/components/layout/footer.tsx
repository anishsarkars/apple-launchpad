import Link from "next/link";
import { getLegalDetails } from "@/lib/config";

export function Footer() {
  const legal = getLegalDetails();
  const columns = [
    {
      title: "Browse",
      links: [
        { href: "/launches", label: "Launches" },
        { href: "/launches/upcoming", label: "Coming up" },
        { href: "/directory", label: "All apps" },
        { href: "/categories", label: "Categories" },
        { href: "/collections", label: "Collections" },
      ],
    },
    {
      title: "Developers",
      links: [
        { href: "/submit", label: "Launch your app" },
        { href: "/about", label: "How it works" },
        { href: "/developers", label: "All developers" },
      ],
    },
    ...(legal
      ? [
          {
            title: "Contact",
            links: [{ href: `mailto:${legal.email}`, label: legal.email }],
          },
        ]
      : []),
  ];

  return (
    <footer className="mt-24 bg-surface">
      <div className="mx-auto max-w-[1320px] px-4 py-12 text-[13px] sm:px-6">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <h2 className="label">Launchpad</h2>
            <p className="mt-4 max-w-64 leading-relaxed text-ink-muted">
              New Mac and iOS apps every Monday, chosen by the people who use
              them.
            </p>
          </div>
          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title} className="min-w-0">
              <h2 className="label">{column.title}</h2>
              <ul className="mt-4 space-y-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="break-words text-ink-muted hover:text-ink"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-16 flex flex-wrap justify-between gap-x-8 gap-y-3 text-xs text-ink-muted">
          <p>Launchpad is independent and not affiliated with Apple Inc.</p>
          {legal && (
            <nav aria-label="Legal" className="flex gap-5">
              <Link href="/terms" className="hover:text-ink">Terms</Link>
              <Link href="/privacy" className="hover:text-ink">Privacy</Link>
              <Link href="/refunds" className="hover:text-ink">Refunds</Link>
            </nav>
          )}
        </div>
      </div>
    </footer>
  );
}
