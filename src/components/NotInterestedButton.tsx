"use client";

import { setNotInterested, useNotInterested } from "@/lib/notInterestedStore";

function EyeOffIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth={2}
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.7 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-2.2 3.2M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18" />
    </svg>
  );
}

/**
 * Hide a movie from recommendations, or show it again.
 * "icon" sits on a recommended poster and calls onHide so the list can offer Undo;
 * "full" is a small text button for the movie page.
 */
export function NotInterestedButton({
  movieId,
  title,
  variant = "full",
  onHide,
}: {
  movieId: number;
  title: string;
  variant?: "icon" | "full";
  onHide?: () => void;
}) {
  const hidden = useNotInterested()[movieId] !== undefined;

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setNotInterested(movieId, true);
          onHide?.();
        }}
        aria-label={`Not interested in ${title}: hide it from your recommendations`}
        title="Not interested"
        className="rounded-full bg-zinc-950/75 p-1.5 text-zinc-200 opacity-90 backdrop-blur transition hover:bg-zinc-950 hover:text-red-300"
      >
        <EyeOffIcon className="h-4 w-4" />
      </button>
    );
  }

  if (hidden) {
    return (
      <p className="flex flex-wrap items-center gap-x-2 text-xs text-zinc-500">
        <span className="inline-flex items-center gap-1">
          <EyeOffIcon className="h-3.5 w-3.5" /> Hidden from your recommendations
        </span>
        <button
          type="button"
          onClick={() => setNotInterested(movieId, false)}
          aria-label={`Show ${title} in your recommendations again`}
          className="text-amber-300 underline-offset-2 hover:underline"
        >
          Undo
        </button>
      </p>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setNotInterested(movieId, true)}
      aria-label={`Not interested in ${title}: hide it from your recommendations`}
      className="inline-flex items-center gap-1 self-start text-xs text-zinc-500 underline-offset-2 hover:text-red-300 hover:underline"
    >
      <EyeOffIcon className="h-3.5 w-3.5" /> Not interested
    </button>
  );
}
