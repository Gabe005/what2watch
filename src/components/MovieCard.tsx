import Link from "next/link";
import type { Movie } from "@/lib/types";
import { genreById } from "@/lib/genres";
import { NotInterestedButton } from "./NotInterestedButton";
import { Poster } from "./Poster";
import { StarRating } from "./StarRating";
import { WatchlistButton } from "./WatchlistButton";

export function MovieCard({
  movie,
  rateable = false,
  note,
  onNotInterested,
}: {
  movie: Movie;
  /** Show stars under the card so it can be rated without opening it. */
  rateable?: boolean;
  /** A line under the title, such as the reason it was recommended. */
  note?: React.ReactNode;
  /** Show a "Not interested" button on the poster (for recommendations); called after it hides the movie. */
  onNotInterested?: () => void;
}) {
  const genres = movie.genreIds
    .slice(0, 2)
    .map((id) => genreById(id)?.name)
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="group flex flex-col gap-2">
      <div className="relative transition-transform group-hover:-translate-y-1">
        <Link href={`/movie/${movie.id}`} className="block rounded-lg outline-offset-4">
          <Poster movie={movie} />
        </Link>
        {onNotInterested && (
          <div className="absolute left-2 top-2">
            <NotInterestedButton movieId={movie.id} title={movie.title} variant="icon" onHide={onNotInterested} />
          </div>
        )}
        <div className="absolute right-2 top-2">
          <WatchlistButton movieId={movie.id} title={movie.title} variant="icon" />
        </div>
      </div>
      <div className="min-w-0">
        <Link href={`/movie/${movie.id}`} className="block truncate font-medium hover:text-amber-300">
          {movie.title}
        </Link>
        <p className="truncate text-xs text-zinc-400">
          {movie.year} · {genres} · <span className="text-zinc-300">{movie.voteAverage.toFixed(1)}</span>
        </p>
        {note && <p className="mt-1 text-xs text-zinc-300">{note}</p>}
      </div>
      {rateable && <StarRating movieId={movie.id} title={movie.title} size="sm" />}
    </div>
  );
}

export function MovieGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">{children}</div>;
}
