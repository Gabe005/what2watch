import { parseQuery } from "./search/parseQuery";
import type { ParsedQuery } from "./types";

type SearchParams = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

function year(v: string): number | undefined {
  const n = Number(v);
  return v && Number.isInteger(n) && n >= 1870 && n <= 2100 ? n : undefined;
}

/**
 * The search page accepts either a free-text query (?q=...) that gets parsed,
 * or structured filters (?g=28,35&from=2010&to=2020&with=Ryan Gosling|Emma Stone&text=...)
 * that the filter chips and the refine form produce.
 */
export function queryFromParams(sp: SearchParams): { query: ParsedQuery; typed: string } {
  const q = first(sp.q).trim();
  if (q) return { query: parseQuery(q), typed: q };

  const query: ParsedQuery = {
    genreIds: first(sp.g)
      .split(",")
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0),
    yearFrom: year(first(sp.from)),
    yearTo: year(first(sp.to)),
    // The chips join names with "|"; people typing in the filter form use commas.
    people: first(sp.with)
      .split(/[|,]/)
      .map((s) => s.trim())
      .filter(Boolean),
    text: first(sp.text).trim(),
  };
  // Structured filters show as chips, so the search box starts empty.
  return { query, typed: "" };
}

export function paramsFromQuery(query: ParsedQuery): string {
  const params = new URLSearchParams();
  if (query.genreIds.length) params.set("g", query.genreIds.join(","));
  if (query.yearFrom !== undefined) params.set("from", String(query.yearFrom));
  if (query.yearTo !== undefined) params.set("to", String(query.yearTo));
  if (query.people.length) params.set("with", query.people.join("|"));
  if (query.text) params.set("text", query.text);
  return params.toString();
}

export function isEmpty(query: ParsedQuery): boolean {
  return !query.genreIds.length && !query.people.length && !query.text && query.yearFrom === undefined && query.yearTo === undefined;
}

