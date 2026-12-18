import { normalize } from "../text";
import type { Movie, ParsedQuery, Person, Ratings } from "../types";
import { SAMPLE_MOVIES, SAMPLE_PEOPLE } from "./sampleMovies";

export interface SearchResult {
  movies: Movie[];
  /** People from the query that matched someone in the catalog. */
  people: Person[];
  /** True when nothing matched the leftover text, so results ignore it. */
  relaxedText: boolean;
}

/**
 * Where movie data comes from: the sample catalog below, or TMDB (src/lib/tmdb/catalog.ts)
 * when TMDB_READ_TOKEN is set. Pages get the right one from getCatalog() in ./index.ts.
 */
export interface Catalog {
  getMovie(id: number): Promise<Movie | undefined>;
  getMovies(ids: number[]): Promise<Movie[]>;
  popular(limit?: number): Promise<Movie[]>;
  search(query: ParsedQuery): Promise<SearchResult>;
  /**
   * Movies, with credits, that could be recommended to someone with these ratings.
   * Never includes a movie they already rated, or one in `exclude` (movies they're not interested in).
   */
  candidatesFor(ratings: Ratings, max?: number, exclude?: ReadonlySet<number>): Promise<Movie[]>;
}

const STOP_WORDS = new Set(["a", "an", "the", "of", "and", "in", "on", "to", "with", "for"]);

function words(s: string): string[] {
  return normalize(s)
    .split(" ")
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

function findPeople(name: string, people: Person[]): Person[] {
  const target = normalize(name);
  if (!target) return [];
  const exact = people.filter((p) => normalize(p.name) === target);
  if (exact.length) return exact;
  // "Gosling" or "nolan" alone: match on a whole word of the name.
  const parts = target.split(" ");
  return people.filter((p) => {
    const nameWords = normalize(p.name).split(" ");
    return parts.every((part) => nameWords.includes(part));
  });
}

function involves(movie: Movie, person: Person): boolean {
  return movie.director?.id === person.id || movie.cast.some((c) => c.id === person.id);
}

function haystack(movie: Movie): string {
  return normalize([movie.title, movie.overview, movie.director?.name ?? "", ...movie.cast.map((c) => c.name)].join(" "));
}

export class SampleCatalog implements Catalog {
  constructor(
    private movies: Movie[] = SAMPLE_MOVIES,
    private people: Person[] = SAMPLE_PEOPLE,
  ) {}

  async getMovie(id: number) {
    return this.movies.find((m) => m.id === id);
  }

  async getMovies(ids: number[]) {
    const wanted = new Set(ids);
    return this.movies.filter((m) => wanted.has(m.id));
  }

  async popular(limit = 20) {
    return [...this.movies].sort((a, b) => b.voteAverage - a.voteAverage).slice(0, limit);
  }

  async candidatesFor(ratings: Ratings, _max?: number, exclude?: ReadonlySet<number>) {
    return this.movies.filter((m) => ratings[m.id] === undefined && !exclude?.has(m.id));
  }

  async search(query: ParsedQuery): Promise<SearchResult> {
    // One group per typed name; a movie matches a group if any person in it is involved.
    const groups: Person[][] = [];
    const extraText: string[] = [];
    for (const name of query.people) {
      const found = findPeople(name, this.people);
      if (found.length) groups.push(found);
      else extraText.push(name); // "movies with aliens": not a person, so search it as text.
    }

    let text = [query.text, ...extraText].filter(Boolean).join(" ");

    // A bare name typed without "starring" ("christopher nolan") still finds the person,
    // unless it is also a title.
    if (text && !groups.length) {
      const asPerson = findPeople(text, this.people);
      const titleHit = this.movies.some((m) => normalize(m.title).includes(normalize(text)));
      if (asPerson.length && !titleHit) {
        groups.push(asPerson);
        text = "";
      }
    }
    const people = dedupe(groups.flat());

    const byFilters = this.movies.filter((m) => {
      if (query.genreIds.length && !query.genreIds.every((g) => m.genreIds.includes(g))) return false;
      if (query.yearFrom !== undefined && m.year < query.yearFrom) return false;
      if (query.yearTo !== undefined && m.year > query.yearTo) return false;
      // Several people means "with all of them" ("Ryan Gosling and Emma Stone").
      if (!groups.every((group) => group.some((person) => involves(m, person)))) return false;
      return true;
    });

    const terms = words(text);
    let movies = byFilters;
    let relaxedText = false;
    if (terms.length) {
      const matching = byFilters.filter((m) => {
        const hay = haystack(m);
        return terms.every((t) => hay.split(" ").some((w) => w.startsWith(t)));
      });
      const hasOtherFilters =
        query.genreIds.length > 0 || people.length > 0 || query.yearFrom !== undefined || query.yearTo !== undefined;
      if (matching.length || !hasOtherFilters) movies = matching;
      else relaxedText = true;
    }

    const titleTarget = normalize(text);
    movies = [...movies].sort((a, b) => {
      const at = titleTarget && normalize(a.title).includes(titleTarget) ? 1 : 0;
      const bt = titleTarget && normalize(b.title).includes(titleTarget) ? 1 : 0;
      return bt - at || b.voteAverage - a.voteAverage;
    });

    return { movies, people, relaxedText };
  }
}

function dedupe(people: Person[]): Person[] {
  const seen = new Set<number>();
  return people.filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
}

