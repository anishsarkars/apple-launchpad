import Link from "next/link";
import { getLegalDetails } from "@/lib/config";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-line px-6 py-8 sm:px-10 lg:px-14">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[13px] font-semibold text-ink">Launchpad</p>
          <p className="mt-0.5 text-xs text-ink-muted">
            Independent discovery directory for macOS, iPhone & iPad apps. Not affiliated with Apple Inc.
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-muted">
          <Link href="/directory" className="hover:text-ink">
            Directory
          </Link>
          <Link href="/categories" className="hover:text-ink">
            Categories
          </Link>
          <Link href="/collections" className="hover:text-ink">
            Collections
          </Link>
          <Link href="/developers" className="hover:text-ink">
            Developers
          </Link>
          <Link href="/submit" className="hover:text-ink">
            Submit an app
          </Link>
          {getLegalDetails() && (
            <>
              <Link href="/terms" className="hover:text-ink">
                Terms
              </Link>
              <Link href="/privacy" className="hover:text-ink">
                Privacy
              </Link>
              <Link href="/refunds" className="hover:text-ink">
                Refunds
              </Link>
            </>
          )}
        </nav>
      </div>
    </footer>
  );
}
