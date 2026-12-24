"use client";

import { useToast } from "@/components/ui/toast-provider";

const BUTTON =
  "rounded-full bg-subtle px-4 py-1.5 text-[13px] font-medium hover:bg-skeleton";

/** The badge and links a maker uses to promote a launch. */
export function LaunchKit({
  slug,
  name,
  siteUrl,
}: {
  slug: string;
  name: string;
  siteUrl: string;
}) {
  const { showToast } = useToast();
  const page = `${siteUrl}/apps/${slug}`;
  const html = `<a href="${page}"><img src="${siteUrl}/api/badge/${slug}" width="240" height="56" alt="See us on Launchpad"></a>`;

  async function copy(text: string, message: string) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(message, "success");
    } catch {
      showToast("Your browser blocked copying.", "error");
    }
  }

  return (
    <details className="w-full">
      <summary className="cursor-pointer text-sm text-accent-text hover:underline">
        Badge and sharing
      </summary>
      <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl bg-faint p-4">
        <img
          src={`/api/badge/${slug}`}
          alt={`Launchpad badge for ${name}`}
          width={240}
          height={56}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={BUTTON}
            onClick={() => copy(html, "Badge code copied. Paste it into your site.")}
          >
            Copy badge code
          </button>
          <button
            type="button"
            className={BUTTON}
            onClick={() => copy(page, "Link copied.")}
          >
            Copy link
          </button>
          <a
            className={BUTTON}
            target="_blank"
            rel="noopener noreferrer"
            href={`https://x.com/intent/post?text=${encodeURIComponent(`${name} is on Launchpad`)}&url=${encodeURIComponent(page)}`}
          >
            Share on X
          </a>
        </div>
      </div>
    </details>
  );
}
