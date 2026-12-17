import type { Genre } from "./types";

/** TMDB's fixed movie genre list (ids match TMDB, so the same filters work on the real API). */
export const GENRES: Genre[] = [
  { id: 28, name: "Action" },
  { id: 12, name: "Adventure" },
  { id: 16, name: "Animation" },
  { id: 35, name: "Comedy" },
  { id: 80, name: "Crime" },
  { id: 99, name: "Documentary" },
  { id: 18, name: "Drama" },
  { id: 10751, name: "Family" },
  { id: 14, name: "Fantasy" },
  { id: 36, name: "History" },
  { id: 27, name: "Horror" },
  { id: 10402, name: "Music" },
  { id: 9648, name: "Mystery" },
  { id: 10749, name: "Romance" },
  { id: 878, name: "Science Fiction" },
  { id: 53, name: "Thriller" },
  { id: 10752, name: "War" },
  { id: 37, name: "Western" },
];

const byId = new Map(GENRES.map((g) => [g.id, g]));

export function genreById(id: number): Genre | undefined {
  return byId.get(id);
}

/**
 * Words people type, mapped to a genre id. Longer phrases are matched first,
 * so "science fiction" wins over "fiction".
 */
export const GENRE_ALIASES: Record<string, number> = {
  action: 28,
  adventure: 12,
  adventures: 12,
  animation: 16,
  animated: 16,
  anime: 16,
  cartoon: 16,
  cartoons: 16,
  comedy: 35,
  comedies: 35,
  funny: 35,
  crime: 80,
  gangster: 80,
  heist: 80,
  documentary: 99,
  documentaries: 99,
  doc: 99,
  docs: 99,
  drama: 18,
  dramas: 18,
  family: 10751,
  kids: 10751,
  fantasy: 14,
  history: 36,
  historical: 36,
  horror: 27,
  scary: 27,
  music: 10402,
  musical: 10402,
  musicals: 10402,
  mystery: 9648,
  mysteries: 9648,
  "whodunit": 9648,
  romance: 10749,
  romantic: 10749,
  "science fiction": 878,
  "sci-fi": 878,
  "sci fi": 878,
  scifi: 878,
  thriller: 53,
  thrillers: 53,
  war: 10752,
  western: 37,
  westerns: 37,
};
