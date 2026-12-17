import { normalize } from "../text";
import type { Movie, ParsedQuery, Person } from "../types";

/** The parts of TMDB responses this app reads. */
export interface TmdbListMovie {
  id: number;
  title: string;
  release_date?: string;
  genre_ids?: number[];
  overview?: string;
  vote_average?: number;
  vote_count?: number;
  popularity?: number;
  poster_path?: string | null;
}

export interface TmdbMovieDetails extends Omit<TmdbListMovie, "genre_ids"> {
  genres?: { id: number; name: string }[];
  imdb_id?: string | null;
  credits?: {
    cast?: { id: number; name: string; order?: number }[];
    crew?: { id: number; name: string; job?: string }[];
  };
}

export interface TmdbPerson {
  id: number;
  name: string;
  popularity?: number;
  /** "Acting", "Directing", "Writing", ... */
  known_for_department?: string;
}

/** A person found for the search, and which of their credits count. */
export interface SearchPerson {
  id: number;
  name: string;
  /** Actors count by cast credits, directors only by "Director" credits, others by any crew credit. */
  role: "cast" | "director" | "crew";
}

export interface TmdbMovieCredits {
  cast?: TmdbListMovie[];
  crew?: (TmdbListMovie & { job?: string })[];
}

export function roleFor(department?: string): SearchPerson["role"] {
  if (department === "Acting") return "cast";
  if (department === "Directing") return "director";
  return "crew";
}

/**
 * The movies that count for a person: an actor's roles, a director's films.
 * A director's producer or "thanks" credits are left out.
 */
export function filmography(credits: TmdbMovieCredits, role: SearchPerson["role"]): TmdbListMovie[] {
  const entries =
    role === "cast"
      ? (credits.cast ?? [])
      : (credits.crew ?? []).filter((c) => role === "crew" || c.job === "Director");
  const seen = new Set<number>();
  return entries.filter((m) => (seen.has(m.id) ? false : (seen.add(m.id), true)));
}

export interface TmdbPage<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

const CAST_LIMIT = 8;

function year(date?: string): number {
  const y = Number(date?.slice(0, 4));
  return Number.isInteger(y) && y > 0 ? y : 0;
}

export function mapListMovie(m: TmdbListMovie): Movie {
  return {
    id: m.id,
    title: m.title,
    year: year(m.release_date),
    genreIds: m.genre_ids ?? [],
    cast: [],
    overview: m.overview ?? "",
    voteAverage: m.vote_average ?? 0,
    voteCount: m.vote_count,
    posterPath: m.poster_path ?? undefined,
  };
}

export function mapMovieDetails(m: TmdbMovieDetails): Movie {
  const director = m.credits?.crew?.find((c) => c.job === "Director");
  const cast = [...(m.credits?.cast ?? [])]
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .slice(0, CAST_LIMIT)
    .map((c): Person => ({ id: c.id, name: c.name }));
  return {
    id: m.id,
    title: m.title,
    year: year(m.release_date),
    genreIds: (m.genres ?? []).map((g) => g.id),
    director: director ? { id: director.id, name: director.name } : undefined,
    cast,
    overview: m.overview ?? "",
    voteAverage: m.vote_average ?? 0,
    voteCount: m.vote_count,
    posterPath: m.poster_path ?? undefined,
    imdbId: m.imdb_id ?? undefined,
  };
}

/**
 * Does a TMDB person result really match what the user typed?
 * TMDB's search is fuzzy ("a twist" finds someone named Twist), so every typed word
 * must start a word of the person's name.
 */
export function nameMatches(typed: string, actual: string): boolean {
  const typedWords = normalize(typed).split(" ").filter(Boolean);
  const nameWords = normalize(actual).split(" ");
  return typedWords.length > 0 && typedWords.every((t) => nameWords.some((w) => w.startsWith(t)));
}

/**
 * Query parameters for TMDB's /discover/movie from the parsed search.
 * Actors are matched on the cast and everyone else on the crew: TMDB's broader
 * with_people would also match "thanks" credits and cameos.
 */
export function discoverParams(query: ParsedQuery, people: SearchPerson[], page = 1): Record<string, string> {
  const params: Record<string, string> = {
    sort_by: "popularity.desc",
    include_adult: "false",
    page: String(page),
  };
  // Comma means "all of these" in TMDB filters.
  if (query.genreIds.length) params.with_genres = query.genreIds.join(",");
  const cast = people.filter((p) => p.role === "cast").map((p) => p.id);
  const crew = people.filter((p) => p.role !== "cast").map((p) => p.id);
  if (cast.length) params.with_cast = cast.join(",");
  if (crew.length) params.with_crew = crew.join(",");
  if (!people.length) params["vote_count.gte"] = "50"; // skip obscure entries when browsing by genre or year alone
  if (query.yearFrom !== undefined) params["primary_release_date.gte"] = `${query.yearFrom}-01-01`;
  if (query.yearTo !== undefined) params["primary_release_date.lte"] = `${query.yearTo}-12-31`;
  return params;
}

/** Keep list results that satisfy the genre and year filters (TMDB's text search can't filter by them). */
export function matchesFilters(movie: Movie, query: ParsedQuery): boolean {
  if (query.genreIds.length && !query.genreIds.every((g) => movie.genreIds.includes(g))) return false;
  if (query.yearFrom !== undefined && movie.year < query.yearFrom) return false;
  if (query.yearTo !== undefined && movie.year > query.yearTo) return false;
  return true;
}
