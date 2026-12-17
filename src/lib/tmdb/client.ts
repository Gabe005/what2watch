import "server-only";
import { cacheLife } from "next/cache";

const BASE = "https://api.themoviedb.org/3";

export class TmdbError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

type Params = Record<string, string | number | undefined>;

/**
 * GET a TMDB endpoint. Responses are cached for a day, so repeat views
 * (and every visitor after the first) don't call TMDB again.
 * The token only ever lives on the server.
 */
export async function tmdbGet<T>(path: string, params: Params = {}): Promise<T> {
  "use cache";
  cacheLife("days");

  const token = process.env.TMDB_READ_TOKEN;
  if (!token) throw new TmdbError("TMDB_READ_TOKEN is not set");

  const url = new URL(BASE + path);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
  }

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, accept: "application/json" },
  });
  if (!res.ok) throw new TmdbError(`TMDB returned ${res.status} for ${path}`, res.status);
  return (await res.json()) as T;
}
