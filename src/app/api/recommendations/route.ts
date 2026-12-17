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

export async function POST(request: Request) {
  const ratings = readRatings(await request.json().catch(() => null));
  if (!ratings) return Response.json({ error: "Expected { ratings: { [movieId]: 1-5 } }" }, { status: 400 });

  const catalog = getCatalog();
  const ids = Object.keys(ratings).map(Number);
  const [rated, candidates] = await Promise.all([catalog.getMovies(ids), catalog.candidatesFor(ratings)]);
  return Response.json(recommend(ratings, rated, candidates));
}
