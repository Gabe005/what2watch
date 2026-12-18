export interface Genre {
  id: number;
  name: string;
}

export interface Person {
  id: number;
  name: string;
}

/** A movie, shaped so sample data and TMDB data look the same to the UI. Ids are TMDB ids. */
export interface Movie {
  id: number;
  title: string;
  /** Release year; 0 when unknown. */
  year: number;
  genreIds: number[];
  /** Missing in list results, which don't include credits. */
  director?: Person;
  /** Empty in list results, which don't include credits. */
  cast: Person[];
  overview: string;
  /** Average audience score out of 10, like TMDB's vote_average. */
  voteAverage: number;
  /** How many people rated it on TMDB; unknown for sample data. */
  voteCount?: number;
  /** TMDB poster path, e.g. "/abc.jpg". */
  posterPath?: string;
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

/** Someone who wrote a review or reply. Only public profile fields: never the email. */
export interface Author {
  id: string;
  name: string;
  image?: string;
}

export interface ReviewReply {
  id: string;
  reviewId: string;
  author: Author;
  body: string;
  /** ISO dates. */
  createdAt: string;
  editedAt?: string;
}

/** A text review of a movie, with the author's star rating if they rated it, and its replies. */
export interface Review {
  id: string;
  movieId: number;
  author: Author;
  stars?: Stars;
  body: string;
  createdAt: string;
  editedAt?: string;
  replies: ReviewReply[];
}

/** Movies a user wants to watch: movie id → when it was added (ISO date). */
export type Watchlist = Record<number, string>;

/** Movies a user doesn't want recommended: movie id → when they hid it (ISO date). */
export type NotInterested = Record<number, string>;
