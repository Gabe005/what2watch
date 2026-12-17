import { describe, expect, it } from "vitest";
import { parseQuery } from "./parseQuery";

describe("parseQuery", () => {
  it("handles the headline example", () => {
    expect(parseQuery("Action movie from 2010-2020 featuring Ryan Gosling")).toEqual({
      genreIds: [28],
      yearFrom: 2010,
      yearTo: 2020,
      people: ["Ryan Gosling"],
      text: "",
    });
  });

  it("leaves a plain title alone", () => {
    expect(parseQuery("The Matrix")).toMatchObject({ genreIds: [], people: [], text: "The Matrix" });
  });

  it("treats a lone year as a title", () => {
    expect(parseQuery("2012")).toMatchObject({ text: "2012", yearFrom: undefined });
  });

  it("reads 'between X and Y' and multi-word genres", () => {
    expect(parseQuery("sci-fi films between 1995 and 2005")).toMatchObject({
      genreIds: [878],
      yearFrom: 1995,
      yearTo: 2005,
      text: "",
    });
    expect(parseQuery("science fiction")).toMatchObject({ genreIds: [878], text: "" });
  });

  it("reads decades", () => {
    expect(parseQuery("90s comedies")).toMatchObject({ genreIds: [35], yearFrom: 1990, yearTo: 1999 });
    expect(parseQuery("horror from the 1980s")).toMatchObject({ genreIds: [27], yearFrom: 1980, yearTo: 1989 });
    expect(parseQuery("2010s thrillers")).toMatchObject({ genreIds: [53], yearFrom: 2010, yearTo: 2019 });
  });

  it("reads after, since and before", () => {
    expect(parseQuery("scary movies after 2015")).toMatchObject({ genreIds: [27], yearFrom: 2016 });
    expect(parseQuery("dramas since 2015")).toMatchObject({ yearFrom: 2015 });
    expect(parseQuery("westerns before 1970")).toMatchObject({ genreIds: [37], yearTo: 1969 });
  });

  it("reads a single year after 'in'", () => {
    expect(parseQuery("comedy in 2007")).toMatchObject({ yearFrom: 2007, yearTo: 2007 });
  });

  it("collects several people", () => {
    expect(parseQuery("movies with Ryan Gosling and Emma Stone")).toMatchObject({
      people: ["Ryan Gosling", "Emma Stone"],
      text: "",
    });
    expect(parseQuery("thriller directed by Denis Villeneuve")).toMatchObject({
      genreIds: [53],
      people: ["Denis Villeneuve"],
    });
  });

  it("stops a name at a year or genre word", () => {
    expect(parseQuery("starring Keanu Reeves action from 1999")).toMatchObject({
      people: ["Keanu Reeves"],
      genreIds: [28],
      yearFrom: 1999,
      yearTo: 1999,
    });
  });

  it("keeps unrecognised words as text", () => {
    expect(parseQuery("heist movie with a twist")).toMatchObject({ genreIds: [80], people: ["a twist"] });
    expect(parseQuery("christopher nolan")).toMatchObject({ text: "christopher nolan", people: [] });
  });

  it("handles empty input", () => {
    expect(parseQuery("   ")).toEqual({ genreIds: [], people: [], text: "" });
  });
});
