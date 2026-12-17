import { describe, expect, it } from "vitest";
import { discoverParams, filmography, mapListMovie, mapMovieDetails, matchesFilters, nameMatches, roleFor } from "./map";
import { parseQuery } from "../search/parseQuery";

describe("mapMovieDetails", () => {
  it("maps details with credits", () => {
    const movie = mapMovieDetails({
      id: 64690,
      title: "Drive",
      release_date: "2011-09-15",
      genres: [{ id: 18, name: "Drama" }, { id: 53, name: "Thriller" }],
      overview: "A stunt driver…",
      vote_average: 7.6,
      poster_path: "/poster.jpg",
      imdb_id: "tt0780504",
      credits: {
        cast: [
          { id: 2, name: "Carey Mulligan", order: 1 },
          { id: 1, name: "Ryan Gosling", order: 0 },
        ],
        crew: [
          { id: 9, name: "Someone", job: "Producer" },
          { id: 10, name: "Nicolas Winding Refn", job: "Director" },
        ],
      },
    });
    expect(movie).toEqual({
      id: 64690,
      title: "Drive",
      year: 2011,
      genreIds: [18, 53],
      director: { id: 10, name: "Nicolas Winding Refn" },
      cast: [
        { id: 1, name: "Ryan Gosling" },
        { id: 2, name: "Carey Mulligan" },
      ],
      overview: "A stunt driver…",
      voteAverage: 7.6,
      posterPath: "/poster.jpg",
      imdbId: "tt0780504",
    });
  });

  it("copes with missing fields", () => {
    const movie = mapMovieDetails({ id: 1, title: "Untitled", release_date: "", poster_path: null });
    expect(movie).toMatchObject({ year: 0, genreIds: [], cast: [], director: undefined, posterPath: undefined });
  });
});

describe("mapListMovie", () => {
  it("keeps genre ids and leaves credits empty", () => {
    const movie = mapListMovie({ id: 5, title: "X", release_date: "1999-03-31", genre_ids: [28, 878] });
    expect(movie).toMatchObject({ year: 1999, genreIds: [28, 878], cast: [] });
    expect(movie.director).toBeUndefined();
  });
});

describe("nameMatches", () => {
  it("accepts full names, partial names and accents", () => {
    expect(nameMatches("Ryan Gosling", "Ryan Gosling")).toBe(true);
    expect(nameMatches("gosling", "Ryan Gosling")).toBe(true);
    expect(nameMatches("timothee chalamet", "Timothée Chalamet")).toBe(true);
  });

  it("rejects fuzzy matches on other words", () => {
    expect(nameMatches("a twist", "Twist Johnson")).toBe(false);
    expect(nameMatches("aliens", "Ryan Gosling")).toBe(false);
  });
});

describe("discoverParams", () => {
  it("turns the headline example into TMDB filters", () => {
    expect(discoverParams(parseQuery("Action movie from 2010-2020 featuring Ryan Gosling"), [
        { id: 30614, name: "Ryan Gosling", role: "cast" },
      ])).toEqual({
      sort_by: "popularity.desc",
      include_adult: "false",
      page: "1",
      with_genres: "28",
      with_cast: "30614",
      "primary_release_date.gte": "2010-01-01",
      "primary_release_date.lte": "2020-12-31",
    });
  });

  it("looks for directors in the crew", () => {
    const params = discoverParams(parseQuery("christopher nolan"), [{ id: 525, name: "Christopher Nolan", role: "crew" }]);
    expect(params.with_crew).toBe("525");
    expect(params.with_cast).toBeUndefined();
  });

  it("asks for a minimum vote count when browsing without people", () => {
    expect(discoverParams(parseQuery("90s comedies"), [], 2)).toMatchObject({
      with_genres: "35",
      "vote_count.gte": "50",
      page: "2",
    });
  });
});

describe("filmography", () => {
  const credits = {
    cast: [{ id: 1, title: "Cameo" }],
    crew: [
      { id: 2, title: "Directed it", job: "Director" },
      { id: 3, title: "Produced it", job: "Executive Producer" },
      { id: 2, title: "Directed it", job: "Writer" },
    ],
  };

  it("keeps only director credits for directors", () => {
    expect(filmography(credits, roleFor("Directing")).map((m) => m.id)).toEqual([2]);
  });

  it("uses cast credits for actors and any crew credit for others", () => {
    expect(filmography(credits, roleFor("Acting")).map((m) => m.id)).toEqual([1]);
    expect(filmography(credits, roleFor("Writing")).map((m) => m.id)).toEqual([2, 3]);
  });
});

describe("matchesFilters", () => {
  it("checks genres and years", () => {
    const movie = mapListMovie({ id: 1, title: "X", release_date: "2015-01-01", genre_ids: [28, 35] });
    expect(matchesFilters(movie, parseQuery("action 2010-2020"))).toBe(true);
    expect(matchesFilters(movie, parseQuery("horror"))).toBe(false);
    expect(matchesFilters(movie, parseQuery("before 2000"))).toBe(false);
  });
});
