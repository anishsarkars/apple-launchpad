import Link from "next/link";
import { cn } from "@/lib/utils";

export const TILE =
  "group relative flex aspect-[4/5] min-w-0 flex-col rounded-md bg-surface p-3.5 sm:aspect-square sm:p-5";

/** A category or collection, shown by the icons of its most popular apps. */
export function GroupTile({
  href,
  label,
  title,
  covers,
}: {
  href: string;
  label: string;
  title: string;
  covers: string[];
}) {
  return (
    <Link href={href} className={TILE}>
      <span className="label text-ink-muted">{label}</span>
      <span className="flex min-h-0 flex-1 items-center justify-center">
        <span
          className={cn(
            "grid gap-2 transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none sm:gap-3",
            covers.length > 1 && "grid-cols-2"
          )}
        >
          {covers.map((src) => (
            <img
              key={src}
              src={src}
              alt=""
              loading="lazy"
              className="h-12 w-12 rounded-[23%] object-cover sm:h-[72px] sm:w-[72px]"
            />
          ))}
        </span>
      </span>
      <span className="text-[15px] font-medium leading-tight tracking-[-0.01em] sm:text-[17px]">
        {title}
      </span>
    </Link>
  );
}

/** A heading above a group of tiles. */
export function Section({
  title,
  count,
  href,
  linkLabel = "See all",
  children,
}: {
  title: string;
  count?: number;
  href?: string;
  linkLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-20 sm:mt-28">
      <div className="mb-5 flex items-end justify-between gap-4 px-1 sm:mb-7">
        <h2 className="text-[clamp(1.75rem,4vw,3rem)] font-medium leading-none tracking-[-0.045em]">
          {title}
          {count !== undefined && (
            <sup className="relative top-[0.1em] ml-[0.2em] align-top text-[0.36em] leading-none tracking-normal tabular-nums">
              <span className="sr-only">, </span>
              {count}
            </sup>
          )}
        </h2>
        {href && (
          <Link
            href={href}
            aria-label={`${linkLabel}: ${title}`}
            className="label link shrink-0"
          >
            {linkLabel}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export function TilesSkeleton() {
  return (
    <div className="tiles">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className={TILE} />
      ))}
    </div>
  );
}
