import { currentUserId } from "@/auth";
import { getDb } from "@/db";
import { getRatings, isStars, setRating } from "@/db/ratings";
import { hasReview } from "@/db/reviews";

const unauthorized = () => Response.json({ error: "Sign in to save ratings to your account" }, { status: 401 });

/** GET /api/ratings: the signed-in user's ratings, as { [movieId]: stars }. */
export async function GET() {
  const userId = await currentUserId();
  if (!userId) return unauthorized();
  return Response.json(await getRatings(getDb(), userId));
}

/** PUT /api/ratings with { movieId, stars }: set a rating, or clear it with stars: null. */
export async function PUT(request: Request) {
  const userId = await currentUserId();
  if (!userId) return unauthorized();

  const body = (await request.json().catch(() => null)) as { movieId?: unknown; stars?: unknown } | null;
  const movieId = Number(body?.movieId);
  const stars = body?.stars;
  if (!Number.isInteger(movieId) || movieId <= 0 || !(stars === null || isStars(stars))) {
    return Response.json({ error: "Expected { movieId: number, stars: 1-5 | null }" }, { status: 400 });
  }

  const db = getDb();
  // A written review always comes with a rating.
  if (stars === null && (await hasReview(db, userId, movieId))) {
    return Response.json(
      { error: "Your review needs a rating. Delete the review first to remove your rating." },
      { status: 409 },
    );
  }
  await setRating(db, userId, movieId, stars);
  return new Response(null, { status: 204 });
}
