"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-xl font-bold text-ink-soft">Something went wrong</h1>
      <p className="mt-2 text-sm text-ink-cool">
        This page could not load. Please try again in a moment.
      </p>
      <button
        type="button"
        onClick={retry}
        className="mt-6 h-10 rounded-full bg-ink-soft px-6 text-xs font-bold text-on-ink hover:bg-ink-hover"
      >
        Try again
      </button>
    </div>
  );
}
