"use client";

import { setOnWatchlist, useWatchlist } from "@/lib/watchlistStore";

function BookmarkIcon({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill={filled ? "currentColor" : "none"}
      stroke="currentColor" strokeWidth={2} strokeLinejoin="round">
      <path d="M6 3h12v18l-6-4.5L6 21z" />
    </svg>
  );
}

/**
 * Add a movie to the watchlist or take it off.
 * "icon" is a small bookmark that sits on a poster; "full" is a labelled button for the movie page.
 */
export function WatchlistButton({
  movieId,
  title,
  variant = "full",
}: {
  movieId: number;
  title: string;
  variant?: "icon" | "full";
}) {
  const onList = useWatchlist()[movieId] !== undefined;
  const label = onList ? `Remove ${title} from your watchlist` : `Add ${title} to your watchlist`;
  const toggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setOnWatchlist(movieId, !onList);
  };

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={onList}
        aria-label={label}
        title={onList ? "On your watchlist" : "Add to watchlist"}
        className={`rounded-full bg-zinc-950/75 p-1.5 backdrop-blur transition hover:bg-zinc-950 ${
          onList ? "text-amber-400" : "text-zinc-200 opacity-90 hover:text-amber-300"
        }`}
      >
        <BookmarkIcon filled={onList} className="h-4 w-4" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={onList}
      aria-label={label}
      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition ${
        onList
          ? "border-amber-400/60 bg-amber-400/10 text-amber-300 hover:border-red-400/60 hover:text-red-300"
          : "border-zinc-700 text-zinc-200 hover:border-zinc-500"
      }`}
    >
      <BookmarkIcon filled={onList} className="h-4 w-4" />
      {onList ? "On your watchlist" : "Add to watchlist"}
    </button>
  );
}

/** The "Watchlist" link in the header, with how many movies are on it. */
export function WatchlistCount() {
  const count = Object.keys(useWatchlist()).length;
  if (!count) return null;
  return (
    <span className="ml-1 rounded-full bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-zinc-300">
      {count}
    </span>
  );
}
