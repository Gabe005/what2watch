"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRatings } from "@/lib/ratingsStore";
import type { Recommendation } from "@/lib/recommend";
import { MovieCard, MovieGrid } from "./MovieCard";

const MIN_RATINGS = 3;

export function Recommendations() {
  const ratings = useRatings();
  const count = Object.keys(ratings).length;
  const [recs, setRecs] = useState<Recommendation[] | null>(null);
  const key = JSON.stringify(ratings);

  useEffect(() => {
    if (count === 0) return;
    const controller = new AbortController();
    fetch("/api/recommendations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ratings: JSON.parse(key) }),
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((data: Recommendation[]) => setRecs(data))
      .catch(() => {});
    return () => controller.abort();
  }, [key, count]);

  if (count === 0) {
    return (
      <Panel>
        <p className="text-zinc-300">
          Rate a few movies you’ve seen below and your recommendations will show up here.
        </p>
      </Panel>
    );
  }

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
      {recs === null ? (
        <p className="text-sm text-zinc-500">Finding picks…</p>
      ) : recs.length === 0 ? (
        <Panel>
          <p className="text-zinc-300">
            Give 4 or 5 stars to something you loved and we’ll find more like it.
          </p>
        </Panel>
      ) : (
        <MovieGrid>
          {recs.map((r) => (
            <MovieCard
              key={r.movie.id}
              movie={r.movie}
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
    </section>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border border-dashed border-zinc-700 p-6 text-center">{children}</div>;
}
