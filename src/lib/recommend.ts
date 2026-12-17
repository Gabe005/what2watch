import type { Movie, Ratings, Stars } from "./types";

export interface Recommendation {
  movie: Movie;
  score: number;
  /** The rated movie that contributed most to this pick. */
  because: { movie: Movie; stars: Stars };
  /** Short reason, e.g. "Also stars Ryan Gosling". */
  reason: string;
}

/** 5 stars pulls similar movies up strongly, 3 is neutral, 1 pushes them down. */
function weight(stars: Stars): number {
  return stars - 3;
}

function genreSimilarity(a: Movie, b: Movie): number {
  const setA = new Set(a.genreIds);
  const shared = b.genreIds.filter((g) => setA.has(g)).length;
  const union = new Set([...a.genreIds, ...b.genreIds]).size;
  return union ? shared / union : 0;
}

/** Only the top-billed actors count: a shared bit part says little about taste. */
const TOP_CAST = 4;

function sharedCast(a: Movie, b: Movie) {
  const castA = new Set(a.cast.slice(0, TOP_CAST).map((c) => c.id));
  return b.cast.slice(0, TOP_CAST).filter((c) => castA.has(c.id));
}

export function similarity(a: Movie, b: Movie): number {
  const sameDirector = a.director && a.director.id === b.director?.id ? 1 : 0;
  const cast = Math.min(sharedCast(a, b).length * 0.6, 1.2);
  return genreSimilarity(a, b) * 1.5 + sameDirector + cast;
}

function reasonFor(rated: Movie, candidate: Movie): string {
  if (rated.director && rated.director.id === candidate.director?.id) return `Also directed by ${rated.director.name}`;
  const cast = sharedCast(rated, candidate);
  if (cast.length) return `Also stars ${cast[0].name}`;
  return `Similar to ${rated.title}`;
}

/**
 * Version 1 recommendations: "more like what you loved".
 * Scores each unrated candidate by how similar it is to the movies the user rated,
 * weighted by their stars, with a small nudge toward well-reviewed movies.
 */
export function recommend(
  ratings: Ratings,
  ratedMovies: Movie[],
  candidates: Movie[],
  limit = 12,
): Recommendation[] {
  const rated = ratedMovies
    .map((movie) => ({ movie, stars: ratings[movie.id] }))
    .filter((r): r is { movie: Movie; stars: Stars } => r.stars !== undefined && weight(r.stars) !== 0);

  if (!rated.some((r) => weight(r.stars) > 0)) return [];

  const results: Recommendation[] = [];
  for (const candidate of candidates) {
    if (ratings[candidate.id] !== undefined) continue;

    let score = 0;
    let best: { movie: Movie; stars: Stars; contribution: number } | undefined;
    for (const r of rated) {
      const contribution = weight(r.stars) * similarity(r.movie, candidate);
      score += contribution;
      if (contribution > 0 && (!best || contribution > best.contribution)) {
        best = { ...r, contribution };
      }
    }
    if (!best || score <= 0) continue;

    score += (candidate.voteAverage - 6.5) * 0.3;
    results.push({
      movie: candidate,
      score,
      because: { movie: best.movie, stars: best.stars },
      reason: reasonFor(best.movie, candidate),
    });
  }

  return results.sort((a, b) => b.score - a.score).slice(0, limit);
}
