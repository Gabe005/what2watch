"use client";

import { useState } from "react";
import { setRating, useRatingError, useRatings } from "@/lib/ratingsStore";
import type { Stars } from "@/lib/types";

const VALUES: Stars[] = [1, 2, 3, 4, 5];

export function StarRating({
  movieId,
  title,
  size = "md",
  removable = size === "md",
}: {
  movieId: number;
  title: string;
  size?: "sm" | "md";
  /** Show a "Remove" button next to the stars once the movie is rated. */
  removable?: boolean;
}) {
  const current = useRatings()[movieId];
  const problem = useRatingError(movieId);
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? current ?? 0;
  const star = size === "sm" ? "text-lg" : "text-2xl";

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <div
        role="radiogroup"
        aria-label={`Your rating for ${title}`}
        className="flex"
        onMouseLeave={() => setHover(null)}
      >
        {VALUES.map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={current === value}
            aria-label={`${value} star${value > 1 ? "s" : ""}`}
            title={current === value ? "Click again to clear" : `${value} star${value > 1 ? "s" : ""}`}
            onMouseEnter={() => setHover(value)}
            onFocus={() => setHover(value)}
            onBlur={() => setHover(null)}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setRating(movieId, current === value ? null : value);
            }}
            className={`${star} leading-none px-0.5 transition-colors ${
              value <= shown ? "text-amber-400" : "text-zinc-600 hover:text-zinc-400"
            }`}
          >
            ★
          </button>
        ))}
      </div>
      {size === "md" && (
        <span className="text-sm text-zinc-400">{current ? `You rated ${current}/5` : "Rate it"}</span>
      )}
      {removable && current !== undefined && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setHover(null);
            setRating(movieId, null);
          }}
          aria-label={`Remove your rating for ${title}`}
          className="text-xs text-zinc-500 underline-offset-2 hover:text-red-300 hover:underline"
        >
          Remove
        </button>
      )}
      {problem && (
        <span role="alert" className="basis-full text-xs text-red-300">
          {problem}
        </span>
      )}
    </div>
  );
}
