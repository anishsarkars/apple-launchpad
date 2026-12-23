import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[#EBEBEB] px-6 py-8 sm:px-10 lg:px-14">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[13px] font-semibold text-[#111111]">Launchpad</p>
          <p className="mt-0.5 text-xs text-[#71717A]">
            Independent discovery directory for macOS, iPhone & iPad apps. Not affiliated with Apple Inc.
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#71717A]">
          <Link href="/directory" className="hover:text-[#111111]">
            Directory
          </Link>
          <Link href="/categories" className="hover:text-[#111111]">
            Categories
          </Link>
          <Link href="/collections" className="hover:text-[#111111]">
            Collections
          </Link>
          <Link href="/developers" className="hover:text-[#111111]">
            Developers
          </Link>
          <Link href="/submit" className="hover:text-[#111111]">
            Submit an app
          </Link>
        </nav>
      </div>
    </footer>
  );
}
