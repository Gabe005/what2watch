import Image from "next/image";
import type { Movie } from "@/lib/types";

const WIDTHS = { sm: "w154", md: "w342", lg: "w500" } as const;

/**
 * TMDB poster when there is one; otherwise a gradient unique to the movie with its title.
 * TMDB serves ready-sized images, so they skip Next's optimizer (which has a quota on free hosting).
 */
export function Poster({
  movie,
  size = "md",
  className = "",
  priority = false,
}: {
  movie: Movie;
  size?: keyof typeof WIDTHS;
  className?: string;
  priority?: boolean;
}) {
  const hue = (movie.id * 47) % 360;
  return (
    <div
      className={`relative aspect-[2/3] overflow-hidden rounded-lg ${className}`}
      style={{
        background: `linear-gradient(160deg, hsl(${hue} 55% 32%), hsl(${(hue + 40) % 360} 60% 12%))`,
      }}
    >
      {movie.posterPath ? (
        <Image
          src={`https://image.tmdb.org/t/p/${WIDTHS[size]}${movie.posterPath}`}
          alt={`${movie.title} poster`}
          fill
          unoptimized
          priority={priority}
          sizes="(min-width: 1024px) 16vw, (min-width: 640px) 25vw, 50vw"
          className="object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col justify-end p-3" aria-hidden>
          <span className="text-balance text-sm font-semibold leading-tight text-white/90 drop-shadow">
            {movie.title}
          </span>
          {movie.year > 0 && <span className="mt-1 text-xs text-white/60">{movie.year}</span>}
        </div>
      )}
    </div>
  );
}
