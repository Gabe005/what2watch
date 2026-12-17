"use client";

import { useState } from "react";
import { setRating, useRatings } from "@/lib/ratingsStore";
import type { Stars } from "@/lib/types";

const VALUES: Stars[] = [1, 2, 3, 4, 5];

export function StarRating({
  movieId,
  title,
  size = "md",
}: {
  movieId: number;
  title: string;
  size?: "sm" | "md";
}) {
  const current = useRatings()[movieId];
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? current ?? 0;
  const star = size === "sm" ? "text-lg" : "text-2xl";

  return (
    <div className="flex items-center gap-2">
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
    </div>
  );
}
