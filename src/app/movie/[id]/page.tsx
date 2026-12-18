import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/data";
import { genreById } from "@/lib/genres";
import { recommend } from "@/lib/recommend";
import { MovieCard, MovieGrid } from "@/components/MovieCard";
import { NotInterestedButton } from "@/components/NotInterestedButton";
import { Poster } from "@/components/Poster";
import { Reviews } from "@/components/Reviews";
import { StarRating } from "@/components/StarRating";
import { WatchlistButton } from "@/components/WatchlistButton";
import { authConfigured } from "@/auth";

async function load(idParam: string) {
  const id = Number(idParam);
  return Number.isInteger(id) ? getCatalog().getMovie(id) : undefined;
}

export async function generateMetadata(props: PageProps<"/movie/[id]">) {
  const movie = await load((await props.params).id);
  return { title: movie ? `${movie.title} (${movie.year}) · What2Watch` : "Not found · What2Watch" };
}

export default function MoviePage(props: PageProps<"/movie/[id]">) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">Loading…</p>}>
      <MovieContent params={props.params} />
    </Suspense>
  );
}

async function MovieContent({ params }: { params: PageProps<"/movie/[id]">["params"] }) {
  const movie = await load((await params).id);
  if (!movie) notFound();

  // "More like this" uses the same engine as recommendations, as if you loved this one movie.
  const similar = recommend({ [movie.id]: 5 }, [movie], await getCatalog().candidatesFor({ [movie.id]: 5 }, 18), 6);
  const personLink = (name: string) => `/search?with=${encodeURIComponent(name)}`;

  return (
    <div className="flex flex-col gap-14">
      <article className="grid gap-8 sm:grid-cols-[220px_1fr]">
        <Poster movie={movie} size="lg" priority className="w-48 sm:w-full" />
        <div className="flex flex-col gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{movie.title}</h1>
            <p className="mt-1 text-zinc-400">
              {movie.year > 0 && `${movie.year} · `}Audience score{" "}
              <span className="text-zinc-200">{movie.voteAverage.toFixed(1)}</span>/10
            </p>
            <p className="mt-1 flex gap-3 text-sm">
              <a href={`https://www.themoviedb.org/movie/${movie.id}`} target="_blank" rel="noreferrer"
                className="text-zinc-400 underline-offset-2 hover:text-amber-300 hover:underline">TMDB ↗</a>
              {movie.imdbId && (
                <a href={`https://www.imdb.com/title/${movie.imdbId}/`} target="_blank" rel="noreferrer"
                  className="text-zinc-400 underline-offset-2 hover:text-amber-300 hover:underline">IMDb ↗</a>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {movie.genreIds.map((id) => (
              <Link
                key={id}
                href={`/search?g=${id}`}
                className="rounded-full border border-zinc-700 px-3 py-1 text-xs text-zinc-300 hover:border-zinc-500"
              >
                {genreById(id)?.name}
              </Link>
            ))}
          </div>
          <p className="max-w-2xl text-zinc-300">{movie.overview}</p>
          <dl className="grid max-w-2xl grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            {movie.director && (
              <>
                <dt className="text-zinc-500">Director</dt>
                <dd>
                  <Link href={personLink(movie.director.name)} className="hover:text-amber-300">
                    {movie.director.name}
                  </Link>
                </dd>
              </>
            )}
            {movie.cast.length > 0 && (
              <>
                <dt className="text-zinc-500">Starring</dt>
                <dd className="flex flex-wrap gap-x-1">
                  {movie.cast.map((person, i) => (
                    <span key={person.id}>
                      <Link href={personLink(person.name)} className="hover:text-amber-300">{person.name}</Link>
                      {i < movie.cast.length - 1 && ","}
                    </span>
                  ))}
                </dd>
              </>
            )}
          </dl>
          <div className="mt-2 flex flex-wrap items-stretch gap-3">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
              <p className="mb-2 text-sm text-zinc-400">Seen it?</p>
              <StarRating movieId={movie.id} title={movie.title} />
            </div>
            <div className="flex flex-col justify-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
              <p className="-mb-1 text-sm text-zinc-400">Not yet?</p>
              <WatchlistButton movieId={movie.id} title={movie.title} />
              <NotInterestedButton movieId={movie.id} title={movie.title} />
            </div>
          </div>
        </div>
      </article>

      <Reviews movieId={movie.id} title={movie.title} authEnabled={authConfigured()} />

      {similar.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-semibold">More like this</h2>
          <MovieGrid>
            {similar.map((r) => (
              <MovieCard key={r.movie.id} movie={r.movie} note={<span className="text-zinc-500">{r.reason}</span>} />
            ))}
          </MovieGrid>
        </section>
      )}
    </div>
  );
}
