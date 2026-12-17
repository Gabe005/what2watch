export interface Genre {
  id: number;
  name: string;
}

export interface Person {
  id: number;
  name: string;
}

/** A movie, shaped so TMDB data can replace the sample data later without changing the UI. */
export interface Movie {
  id: number;
  title: string;
  year: number;
  genreIds: number[];
  director: Person;
  cast: Person[];
  overview: string;
  /** Average audience score out of 10, like TMDB's vote_average. */
  voteAverage: number;
  imdbId?: string;
}

/** A user's rating, 1 to 5 stars. */
export type Stars = 1 | 2 | 3 | 4 | 5;

export type Ratings = Record<number, Stars>;

/** What the search box understood from a query. */
export interface ParsedQuery {
  genreIds: number[];
  yearFrom?: number;
  yearTo?: number;
  /** Names that followed words like "starring", "featuring", "with" or "directed by". */
  people: string[];
  /** Whatever is left: a title or a name the user typed without a hint word. */
  text: string;
}
