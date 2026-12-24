"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-xl font-semibold text-ink-soft">Something went wrong</h1>
      <p className="mt-2 text-sm text-ink-cool">
        This page could not load. Please try again in a moment.
      </p>
      <button
        type="button"
        onClick={retry}
        className="mt-6 h-10 rounded-full bg-accent px-6 text-[13px] font-medium text-on-accent hover:bg-accent-hover"
      >
        Try again
      </button>
    </div>
  );
}
