"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { setOnWatchlist, useWatchlist } from "@/lib/watchlistStore";
import type { Movie } from "@/lib/types";
import { Poster } from "./Poster";
import { StarRating } from "./StarRating";

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

export function MyWatchlist() {
  const watchlist = useWatchlist();
  const ids = Object.keys(watchlist).map(Number);
  const idKey = [...ids].sort((a, b) => a - b).join(",");
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loaded, setLoaded] = useState("");

  useEffect(() => {
    if (!idKey) return;
    const controller = new AbortController();
    fetch(`/api/movies?ids=${idKey}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((data: Movie[]) => {
        setMovies(data);
        setLoaded(idKey);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [idKey]);

  if (!ids.length) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-700 p-6 text-center text-zinc-300">
        Your watchlist is empty. Tap the bookmark on any movie to save it for later.{" "}
        <Link href="/search" className="text-amber-300 hover:underline">Find something</Link>
      </div>
    );
  }

  // Newest first.
  const rows = movies
    .filter((m) => watchlist[m.id] !== undefined)
    .sort((a, b) => watchlist[b.id].localeCompare(watchlist[a.id]));

  if (!rows.length && loaded !== idKey) return <p className="text-sm text-zinc-500">Loading…</p>;

  return (
    <ul className="divide-y divide-zinc-900">
      {rows.map((movie) => (
        <li key={movie.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
          <Link href={`/movie/${movie.id}`} className="w-12 shrink-0">
            <Poster movie={movie} size="sm" className="rounded-md [&_span]:hidden" />
          </Link>
          <div className="min-w-0 flex-1">
            <Link href={`/movie/${movie.id}`} className="block truncate font-medium hover:text-amber-300">
              {movie.title}
            </Link>
            <p className="text-xs text-zinc-400">
              {[movie.year || null, movie.director?.name].filter(Boolean).join(" · ")}
            </p>
            <p className="text-xs text-zinc-500">Added {dateFormat.format(new Date(watchlist[movie.id]))}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-end">
              <span className="text-[11px] text-zinc-500">Watched it?</span>
              <StarRating movieId={movie.id} title={movie.title} size="sm" />
            </div>
            <button
              type="button"
              onClick={() => setOnWatchlist(movie.id, false)}
              aria-label={`Remove ${movie.title} from your watchlist`}
              className="text-xs text-zinc-500 underline-offset-2 hover:text-red-300 hover:underline"
            >
              Remove
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
