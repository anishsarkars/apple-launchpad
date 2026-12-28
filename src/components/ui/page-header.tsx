import { cn } from "@/lib/utils";

/** The large centred title of a page, with an optional count beside it. */
export function PageHeader({
  title,
  count,
  subtitle,
  children,
}: {
  title: string;
  count?: number;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-10 text-center sm:mb-14">
      <h1
        className={cn(
          "text-balance font-medium leading-[0.98] tracking-[-0.055em]",
          title.length > 14
            ? "text-[clamp(2.25rem,6vw,4.5rem)]"
            : "text-[clamp(3rem,9vw,6.75rem)]"
        )}
      >
        {title}
        {count !== undefined && (
          <sup className="relative top-[0.12em] ml-[0.18em] align-top text-[0.26em] leading-none tracking-normal tabular-nums">
            <span className="sr-only">, </span>
            {count}
          </sup>
        )}
      </h1>
      {subtitle && (
        <div className="mx-auto mt-5 max-w-xl text-balance text-base text-ink-muted sm:text-[17px]">
          {subtitle}
        </div>
      )}
      {children && <div className="mt-6 flex justify-center">{children}</div>}
    </div>
  );
}
