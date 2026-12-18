"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRatings } from "@/lib/ratingsStore";
import type { Movie } from "@/lib/types";
import { Poster } from "./Poster";
import { StarRating } from "./StarRating";

export function MyRatings() {
  const ratings = useRatings();
  const ids = Object.keys(ratings).map(Number);
  const idKey = ids.sort((a, b) => a - b).join(",");
  const [movies, setMovies] = useState<Movie[]>([]);

  useEffect(() => {
    if (!idKey) return;
    const controller = new AbortController();
    fetch(`/api/movies?ids=${idKey}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((data: Movie[]) => setMovies(data))
      .catch(() => {});
    return () => controller.abort();
  }, [idKey]);

  const rows = movies
    .filter((m) => ratings[m.id] !== undefined)
    .sort((a, b) => (ratings[b.id] ?? 0) - (ratings[a.id] ?? 0) || a.title.localeCompare(b.title));

  if (!ids.length) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-700 p-6 text-center text-zinc-300">
        You haven’t rated anything yet.{" "}
        <Link href="/" className="text-amber-300 hover:underline">Start rating</Link>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-zinc-900">
      {rows.map((movie) => (
        <li key={movie.id} className="flex items-center gap-4 py-3">
          <Link href={`/movie/${movie.id}`} className="w-12 shrink-0">
            <Poster movie={movie} size="sm" className="rounded-md [&_span]:hidden" />
          </Link>
          <div className="min-w-0 flex-1">
            <Link href={`/movie/${movie.id}`} className="block truncate font-medium hover:text-amber-300">
              {movie.title}
            </Link>
            <p className="text-xs text-zinc-400">{[movie.year || null, movie.director?.name].filter(Boolean).join(" · ")}</p>
          </div>
          <StarRating movieId={movie.id} title={movie.title} size="sm" removable />
        </li>
      ))}
    </ul>
  );
}
