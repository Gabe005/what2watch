import { describe, expect, it } from "vitest";
import { SampleCatalog } from "./catalog";
import { parseQuery } from "../search/parseQuery";

const catalog = new SampleCatalog();
const titles = async (q: string) => (await catalog.search(parseQuery(q))).movies.map((m) => m.title);

describe("SampleCatalog.search", () => {
  it("answers the headline example", async () => {
    const result = await titles("Action movie from 2010-2020 featuring Ryan Gosling");
    expect(result.sort()).toEqual(["Gangster Squad", "The Nice Guys"]);
  });

  it("finds all of a person's movies from just their name", async () => {
    const result = await titles("christopher nolan");
    expect(result.sort()).toEqual(["Inception", "Interstellar", "The Dark Knight"]);
  });

  it("finds a title", async () => {
    expect(await titles("matrix")).toEqual(["The Matrix"]);
  });

  it("requires every named person", async () => {
    const result = await titles("movies with Ryan Gosling and Emma Stone");
    expect(result.sort()).toEqual(["Crazy, Stupid, Love.", "Gangster Squad", "La La Land"]);
  });

  it("searches unknown 'with' words as text and relaxes when nothing matches", async () => {
    const res = await catalog.search(parseQuery("heist movie with a twist"));
    expect(res.relaxedText).toBe(true);
    expect(res.movies.length).toBeGreaterThan(0);
    expect(res.movies.every((m) => m.genreIds.includes(80))).toBe(true);
  });
});

describe("SampleCatalog.candidatesFor", () => {
  it("skips rated movies and movies the user is not interested in", async () => {
    const [rated, hidden] = (await catalog.popular(2)).map((m) => m.id);
    const ids = (await catalog.candidatesFor({ [rated]: 5 }, undefined, new Set([hidden]))).map((m) => m.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids).not.toContain(rated);
    expect(ids).not.toContain(hidden);
  });
});
