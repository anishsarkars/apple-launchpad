"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, Play, X } from "lucide-react";

export function MediaGallery({
  appName,
  screenshots,
  videoUrl,
  isDemo,
}: {
  appName: string;
  screenshots: string[];
  videoUrl: string | null;
  isDemo: boolean;
}) {
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  useEffect(() => {
    if (viewerIndex === null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setViewerIndex(null);
      if (e.key === "ArrowRight") {
        setViewerIndex((prev) =>
          prev === null ? null : (prev + 1) % screenshots.length
        );
      }
      if (e.key === "ArrowLeft") {
        setViewerIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + screenshots.length) % screenshots.length
        );
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [viewerIndex, screenshots.length]);

  if (screenshots.length === 0 && !videoUrl) return null;

  return (
    <section className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {screenshots.map((src, idx) => (
          <button
            suppressHydrationWarning
            key={`${src}-${idx}`}
            type="button"
            onClick={() => setViewerIndex(idx)}
            className={`group relative overflow-hidden rounded-2xl border border-[#ECEEF2] bg-[#F7F7F7] text-left ${
              screenshots.length === 1 && !videoUrl ? "sm:col-span-2" : ""
            }`}
          >
            <img
              src={src}
              alt={`${appName} preview ${idx + 1}`}
              className="aspect-[16/10] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
            <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full border border-[#DDDDDD] bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#18181B] shadow-sm opacity-0 transition-opacity group-hover:opacity-100">
              <Expand className="h-3.5 w-3.5" />
              View photo
            </span>
          </button>
        ))}

        {videoUrl && (
          <a
            href={videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex aspect-[16/10] flex-col items-center justify-center gap-2 rounded-2xl border border-[#DDDDDD] bg-[#F7F7F7] p-6 text-center hover:bg-[#EFEFEF] transition-colors"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#18181B] text-white shadow-sm">
              <Play className="h-5 w-5 ml-0.5" />
            </span>
            <span className="text-sm font-semibold text-[#18181B]">
              Watch demonstration video
            </span>
            <span className="text-xs text-[#6B7280]">
              Opens external video link ↗
            </span>
          </a>
        )}
      </div>

      {isDemo && (
        <p className="text-xs text-[#6B7280]">
          Demo entry — illustrative layout preview.
        </p>
      )}

      {/* Lightbox Modal */}
      {viewerIndex !== null && screenshots[viewerIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${appName} screenshot viewer`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
          onClick={() => setViewerIndex(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-5xl w-full flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              suppressHydrationWarning
              type="button"
              onClick={() => setViewerIndex(null)}
              aria-label="Close image viewer"
              className="absolute -top-11 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <X className="h-4 w-4" />
            </button>

            <img
              src={screenshots[viewerIndex]}
              alt={`${appName} screenshot ${viewerIndex + 1}`}
              className="max-h-[82vh] w-auto rounded-2xl border border-white/15 bg-white object-contain shadow-2xl"
            />

            {screenshots.length > 1 && (
              <div className="mt-4 flex items-center gap-4 text-white">
                <button
                  suppressHydrationWarning
                  type="button"
                  onClick={() =>
                    setViewerIndex(
                      (viewerIndex - 1 + screenshots.length) %
                        screenshots.length
                    )
                  }
                  aria-label="Previous screenshot"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-xs font-medium tabular-nums">
                  {viewerIndex + 1} / {screenshots.length}
                </span>
                <button
                  suppressHydrationWarning
                  type="button"
                  onClick={() =>
                    setViewerIndex((viewerIndex + 1) % screenshots.length)
                  }
                  aria-label="Next screenshot"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
