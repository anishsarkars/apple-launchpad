export function PageHeader({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-4xl font-semibold tracking-[-0.03em] text-ink">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 text-[17px] text-ink-muted">{subtitle}</p>
        )}
      </div>
      {children}
    </div>
  );
}
