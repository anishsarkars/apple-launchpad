import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[1320px] px-3 py-24 sm:px-5">
      <PageHeader title="404" subtitle="This page could not be found.">
        <Link
          href="/"
          className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover"
        >
          See this week&apos;s launches
        </Link>
      </PageHeader>
    </div>
  );
}
