"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { setNotInterested, useNotInterested } from "@/lib/notInterestedStore";
import { useRatings } from "@/lib/ratingsStore";
import type { Recommendation } from "@/lib/recommend";
import type { Movie } from "@/lib/types";
import { MovieCard, MovieGrid } from "./MovieCard";

const MIN_RATINGS = 3;
/** How long the "Hidden … Undo" bar stays up. */
const UNDO_MS = 8000;

export function Recommendations() {
  const ratings = useRatings();
  const notInterested = useNotInterested();
  const count = Object.keys(ratings).length;
  const [recs, setRecs] = useState<Recommendation[] | null>(null);
  const [lastHidden, setLastHidden] = useState<Movie | null>(null);
  const key = JSON.stringify(ratings);
  const hiddenIds = Object.keys(notInterested).map(Number);
  const hiddenKey = [...hiddenIds].sort((a, b) => a - b).join(",");

  useEffect(() => {
    if (count === 0) return;
    const controller = new AbortController();
    fetch("/api/recommendations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ratings: JSON.parse(key), exclude: hiddenKey ? hiddenKey.split(",").map(Number) : [] }),
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((data: Recommendation[]) => setRecs(data))
      .catch(() => {});
    return () => controller.abort();
  }, [key, hiddenKey, count]);

  useEffect(() => {
    if (!lastHidden) return;
    const timer = setTimeout(() => setLastHidden(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [lastHidden]);

  if (count === 0) {
    return (
      <Panel>
        <p className="text-zinc-300">
          Rate a few movies you’ve seen below and your recommendations will show up here.
        </p>
      </Panel>
    );
  }

  // Hide a movie the moment it's marked, before the refreshed list (with a replacement) arrives.
  const shown = recs?.filter((r) => notInterested[r.movie.id] === undefined) ?? null;

  return (
    <section>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-xl font-semibold">Recommended for you</h2>
        <Link href="/ratings" className="text-sm text-zinc-400 hover:text-amber-300">
          Based on {count} rating{count === 1 ? "" : "s"} →
        </Link>
      </div>
      {count < MIN_RATINGS && (
        <p className="mb-4 text-sm text-zinc-400">
          Rate {MIN_RATINGS - count} more to sharpen these picks.
        </p>
      )}
      {lastHidden && notInterested[lastHidden.id] !== undefined && (
        <div
          role="status"
          className="mb-4 flex items-center justify-between gap-4 rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2 text-sm"
        >
          <span className="min-w-0 truncate text-zinc-300">
            Hid <span className="text-zinc-100">{lastHidden.title}</span>. You won’t see it in your picks.
          </span>
          <button
            type="button"
            onClick={() => {
              setNotInterested(lastHidden.id, false);
              setLastHidden(null);
            }}
            className="shrink-0 font-medium text-amber-300 hover:underline"
          >
            Undo
          </button>
        </div>
      )}
      {shown === null ? (
        <p className="text-sm text-zinc-500">Finding picks…</p>
      ) : shown.length === 0 ? (
        <Panel>
          <p className="text-zinc-300">
            Give 4 or 5 stars to something you loved and we’ll find more like it.
          </p>
        </Panel>
      ) : (
        <MovieGrid>
          {shown.map((r) => (
            <MovieCard
              key={r.movie.id}
              movie={r.movie}
              onNotInterested={() => setLastHidden(r.movie)}
              note={
                <>
                  Because you rated <span className="text-zinc-100">{r.because.movie.title}</span>{" "}
                  <span className="text-amber-400">{"★".repeat(r.because.stars)}</span>
                  <span className="block text-zinc-500">{r.reason}</span>
                </>
              }
            />
          ))}
        </MovieGrid>
      )}
      {hiddenIds.length > 0 && <HiddenMovies ids={hiddenKey} />}
    </section>
  );
}

/** "3 movies hidden · Show": the movies marked Not interested, each with a way to bring it back. */
function HiddenMovies({ ids }: { ids: string }) {
  const notInterested = useNotInterested();
  const [open, setOpen] = useState(false);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loaded, setLoaded] = useState("");
  const total = ids.split(",").length;

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    fetch(`/api/movies?ids=${ids}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((data: Movie[]) => {
        setMovies(data);
        setLoaded(ids);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [open, ids]);

  // Most recently hidden first.
  const rows = movies
    .filter((m) => notInterested[m.id] !== undefined)
    .sort((a, b) => notInterested[b.id].localeCompare(notInterested[a.id]));

  return (
    <div className="mt-6 text-sm">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="text-zinc-500 hover:text-zinc-300"
      >
        {total} movie{total === 1 ? "" : "s"} hidden · {open ? "Close" : "Show"}
      </button>
      {open && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {rows.length === 0 && loaded !== ids && <li className="text-zinc-500">Loading…</li>}
          {rows.map((movie) => (
            <li
              key={movie.id}
              className="flex items-center gap-2 rounded-full border border-zinc-800 py-1 pl-3 pr-1.5 text-xs"
            >
              <Link href={`/movie/${movie.id}`} className="text-zinc-300 hover:text-amber-300">
                {movie.title}
                {movie.year > 0 && <span className="text-zinc-500"> ({movie.year})</span>}
              </Link>
              <button
                type="button"
                onClick={() => setNotInterested(movie.id, false)}
                aria-label={`Show ${movie.title} in your recommendations again`}
                className="rounded-full px-2 py-0.5 text-amber-300 hover:bg-zinc-800"
              >
                Show again
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border border-dashed border-zinc-700 p-6 text-center">{children}</div>;
}
