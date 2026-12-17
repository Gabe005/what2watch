import type { Movie } from "@/lib/types";

/** Placeholder poster until TMDB images are connected: a gradient unique to each movie. */
export function Poster({ movie, className = "" }: { movie: Movie; className?: string }) {
  const hue = (movie.id * 47) % 360;
  return (
    <div
      className={`relative aspect-[2/3] overflow-hidden rounded-lg ${className}`}
      style={{
        background: `linear-gradient(160deg, hsl(${hue} 55% 32%), hsl(${(hue + 40) % 360} 60% 12%))`,
      }}
      aria-hidden
    >
      <div className="absolute inset-0 flex flex-col justify-end p-3">
        <span className="text-balance text-sm font-semibold leading-tight text-white/90 drop-shadow">
          {movie.title}
        </span>
        <span className="mt-1 text-xs text-white/60">{movie.year}</span>
      </div>
    </div>
  );
}
