import { getCatalog } from "@/lib/data";
import { recommend } from "@/lib/recommend";
import type { Ratings, Stars } from "@/lib/types";

function readRatings(body: unknown): Ratings | null {
  if (!body || typeof body !== "object" || !("ratings" in body)) return null;
  const raw = (body as { ratings: unknown }).ratings;
  if (!raw || typeof raw !== "object") return null;
  const ratings: Ratings = {};
  for (const [id, stars] of Object.entries(raw)) {
    const movieId = Number(id);
    if (Number.isInteger(movieId) && [1, 2, 3, 4, 5].includes(stars as number)) {
      ratings[movieId] = stars as Stars;
    }
  }
  return ratings;
}

/** Movie ids the user marked "Not interested"; missing or malformed means none. */
function readExclude(body: unknown): Set<number> {
  const raw = body && typeof body === "object" && "exclude" in body ? (body as { exclude: unknown }).exclude : null;
  if (!Array.isArray(raw)) return new Set();
  return new Set(raw.slice(0, 2000).filter((id): id is number => Number.isInteger(id) && id > 0));
}

/** POST /api/recommendations with { ratings: { [movieId]: 1-5 }, exclude?: movieId[] } */
export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const ratings = readRatings(body);
  if (!ratings) return Response.json({ error: "Expected { ratings: { [movieId]: 1-5 } }" }, { status: 400 });

  const catalog = getCatalog();
  const ids = Object.keys(ratings).map(Number);
  const [rated, candidates] = await Promise.all([
    catalog.getMovies(ids),
    catalog.candidatesFor(ratings, undefined, readExclude(body)),
  ]);
  return Response.json(recommend(ratings, rated, candidates));
}
