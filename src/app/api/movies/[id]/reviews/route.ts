import { getDb } from "@/db";
import { cleanBody, createReview, listReviews, REVIEW_MAX } from "@/db/reviews";
import { error, readBodyField, requireUser, tooLongOrEmpty } from "@/lib/api";

function movieIdOf(id: string): number | null {
  const n = Number(id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/** GET /api/movies/:id/reviews: everyone's reviews of a movie, with replies. Anyone can read them. */
export async function GET(_request: Request, ctx: RouteContext<"/api/movies/[id]/reviews">) {
  const movieId = movieIdOf((await ctx.params).id);
  if (!movieId) return error("Unknown movie", 404);
  if (!process.env.DATABASE_URL) return Response.json([]);
  return Response.json(await listReviews(getDb(), movieId));
}

/** POST /api/movies/:id/reviews with { body }: write your review of this movie. */
export async function POST(request: Request, ctx: RouteContext<"/api/movies/[id]/reviews">) {
  const userId = await requireUser("write a review");
  if (userId instanceof Response) return userId;
  const movieId = movieIdOf((await ctx.params).id);
  if (!movieId) return error("Unknown movie", 404);
  const body = cleanBody(await readBodyField(request), REVIEW_MAX);
  if (!body) return tooLongOrEmpty("A review", REVIEW_MAX);

  const id = await createReview(getDb(), userId, movieId, body);
  if (!id) return error("You already reviewed this movie. Edit your review instead.", 409);
  return Response.json({ id }, { status: 201 });
}
