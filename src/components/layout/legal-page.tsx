import { notFound } from "next/navigation";
import { getLegalDetails } from "@/lib/config";

type Section = { heading: string; body: string };

export function LegalPage({
  title,
  updated,
  sections,
}: {
  title: string;
  updated: string;
  sections: (owner: { name: string; email: string }) => Section[];
}) {
  const owner = getLegalDetails();
  if (!owner) notFound();

  return (
    <article className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="text-4xl font-semibold tracking-[-0.03em] text-ink-soft">
        {title}
      </h1>
      <p className="mt-1.5 text-xs text-ink-cool">Last updated {updated}</p>
      {sections(owner).map(({ heading, body }) => (
        <section key={heading} className="mt-8">
          <h2 className="text-base font-semibold text-ink-soft">{heading}</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">{body}</p>
        </section>
      ))}
      <section className="mt-8">
        <h2 className="text-base font-semibold text-ink-soft">Contact</h2>
        <p className="mt-2 text-sm text-ink-soft">
          {owner.name},{" "}
          <a href={`mailto:${owner.email}`} className="underline">
            {owner.email}
          </a>
        </p>
      </section>
    </article>
  );
}
