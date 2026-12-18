import "server-only";
import type { Catalog, SearchResult } from "../data/catalog";
import { normalize } from "../text";
import type { Movie, ParsedQuery, Ratings } from "../types";
import { TmdbError, tmdbGet } from "./client";
import {
  discoverParams,
  filmography,
  mapListMovie,
  mapMovieDetails,
  matchesFilters,
  nameMatches,
  roleFor,
  type SearchPerson,
  type TmdbListMovie,
  type TmdbMovieCredits,
  type TmdbMovieDetails,
  type TmdbPage,
  type TmdbPerson,
} from "./map";

/** How many liked movies feed recommendations, and how many candidates get full details. */
const SEED_LIMIT = 8;
const DEFAULT_CANDIDATES = 30;
/** Skip little-known or poorly rated movies: they make recommendations feel random. */
const MIN_VOTES = 300;
const MIN_SCORE = 6.0;

export class TmdbCatalog implements Catalog {
  async getMovie(id: number): Promise<Movie | undefined> {
    try {
      const details = await tmdbGet<TmdbMovieDetails>(`/movie/${id}`, { append_to_response: "credits" });
      return mapMovieDetails(details);
    } catch (err) {
      if (err instanceof TmdbError && err.status === 404) return undefined;
      throw err;
    }
  }

  async getMovies(ids: number[]): Promise<Movie[]> {
    const movies = await Promise.all(ids.slice(0, 200).map((id) => this.getMovie(id)));
    return movies.filter((m): m is Movie => m !== undefined);
  }

  /** The most-voted movies: the ones most people have seen, which makes them good for first ratings. */
  async popular(limit = 20): Promise<Movie[]> {
    const page = await tmdbGet<TmdbPage<TmdbListMovie>>("/discover/movie", {
      sort_by: "vote_count.desc",
      include_adult: "false",
    });
    return page.results.slice(0, limit).map(mapListMovie);
  }

  async candidatesFor(ratings: Ratings, max = DEFAULT_CANDIDATES, exclude?: ReadonlySet<number>): Promise<Movie[]> {
    const seeds = Object.entries(ratings)
      .filter(([, stars]) => stars >= 4)
      .sort(([, a], [, b]) => b - a)
      .slice(0, SEED_LIMIT)
      .map(([id]) => Number(id));
    if (!seeds.length) return [];

    // Two sources per loved movie: TMDB's "people who liked this also liked" list, and the
    // director's best-known films. A movie suggested by several lists ranks first.
    const seedMovies = await this.getMovies(seeds);
    const directorIds = [...new Set(seedMovies.map((m) => m.director?.id).filter((id) => id !== undefined))];
    const lists = await Promise.all([
      ...seeds.map((id) =>
        tmdbGet<TmdbPage<TmdbListMovie>>(`/movie/${id}/recommendations`).catch(() => null),
      ),
      ...directorIds.map((id) =>
        tmdbGet<TmdbPage<TmdbListMovie>>("/discover/movie", {
          with_crew: id,
          sort_by: "vote_count.desc",
          include_adult: "false",
        })
          .then((page) => ({ ...page, results: page.results.slice(0, 6) }))
          .catch(() => null),
      ),
    ]);
    const votes = new Map<number, number>();
    lists.forEach((list) =>
      list?.results.forEach((m, rank) => {
        if (ratings[m.id] !== undefined || exclude?.has(m.id)) return;
        if ((m.vote_count ?? 0) < MIN_VOTES || (m.vote_average ?? 0) < MIN_SCORE) return;
        votes.set(m.id, (votes.get(m.id) ?? 0) + 1 - rank / 100);
      }),
    );
    const ids = [...votes.entries()]
      .sort(([, a], [, b]) => b - a)
      .slice(0, max)
      .map(([id]) => id);

    // Our scoring needs directors and cast, which only the details endpoint has.
    return this.getMovies(ids);
  }

  async search(query: ParsedQuery): Promise<SearchResult> {
    const found = await Promise.all(query.people.map((name) => this.findPerson(name)));
    const people: SearchPerson[] = [];
    const extraText: string[] = [];
    found.forEach((person, i) => {
      if (person) people.push(person);
      else extraText.push(query.people[i]); // "movies with aliens": not a person, so search it as text.
    });
    let text = [query.text, ...extraText].filter(Boolean).join(" ");

    // A bare name ("christopher nolan") finds the person unless it is also a title.
    if (text && !people.length) {
      const [person, titles] = await Promise.all([this.findPerson(text), this.searchTitles(text)]);
      const exactName = person && normalize(person.name) === normalize(text);
      const exactTitle = titles.some((m) => normalize(m.title) === normalize(text));
      if (exactName && !exactTitle) {
        people.push(person);
        text = "";
      }
    }

    const hasFilters =
      query.genreIds.length > 0 || people.length > 0 || query.yearFrom !== undefined || query.yearTo !== undefined;

    if (!text) return { movies: await this.browse(query, people), people, relaxedText: false };

    let movies: Movie[];
    if (people.length) {
      // Text search can't filter by person, so browse that person's movies and match the title.
      const target = normalize(text);
      movies = (await this.browse(query, people)).filter((m) => normalize(m.title).includes(target));
    } else {
      const year = query.yearFrom !== undefined && query.yearFrom === query.yearTo ? query.yearFrom : undefined;
      movies = (await this.searchTitles(text, year)).filter((m) => matchesFilters(m, query));
    }

    if (!movies.length && hasFilters) {
      return { movies: await this.browse(query, people), people, relaxedText: true };
    }
    return { movies, people, relaxedText: false };
  }

  private async findPerson(name: string): Promise<SearchPerson | undefined> {
    const page = await tmdbGet<TmdbPage<TmdbPerson>>("/search/person", { query: name, include_adult: "false" });
    const match = page.results.find((p) => nameMatches(name, p.name));
    if (!match) return undefined;
    return { id: match.id, name: match.name, role: roleFor(match.known_for_department) };
  }

  private async searchTitles(text: string, year?: number): Promise<Movie[]> {
    const page = await tmdbGet<TmdbPage<TmdbListMovie>>("/search/movie", {
      query: text,
      include_adult: "false",
      primary_release_year: year,
    });
    return page.results.map(mapListMovie);
  }

  /** Movies matching the filters: from the people's filmographies when there are people, else TMDB's browse. */
  private browse(query: ParsedQuery, people: SearchPerson[]): Promise<Movie[]> {
    return people.length ? this.byPeople(query, people) : this.discover(query);
  }

  /** Movies all of these people made together (as they count for each), most popular first. */
  private async byPeople(query: ParsedQuery, people: SearchPerson[]): Promise<Movie[]> {
    const lists = await Promise.all(
      people.map(async (p) =>
        filmography(await tmdbGet<TmdbMovieCredits>(`/person/${p.id}/movie_credits`), p.role),
      ),
    );
    const [first, ...rest] = lists;
    const shared = first.filter((m) => rest.every((list) => list.some((other) => other.id === m.id)));
    return shared
      .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))
      .map(mapListMovie)
      .filter((m) => matchesFilters(m, query))
      .slice(0, 40);
  }

  /** Two pages (up to 40 movies) of TMDB's filtered browse. */
  private async discover(query: ParsedQuery): Promise<Movie[]> {
    const first = await tmdbGet<TmdbPage<TmdbListMovie>>("/discover/movie", discoverParams(query, [], 1));
    const second =
      first.total_pages > 1
        ? await tmdbGet<TmdbPage<TmdbListMovie>>("/discover/movie", discoverParams(query, [], 2))
        : null;
    // Pages can overlap when popularity shifts between requests.
    const seen = new Set<number>();
    return [...first.results, ...(second?.results ?? [])]
      .filter((m) => (seen.has(m.id) ? false : (seen.add(m.id), true)))
      .map(mapListMovie);
  }
}
