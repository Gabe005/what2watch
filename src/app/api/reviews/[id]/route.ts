import { getDb } from "@/db";
import { isStars } from "@/db/ratings";
import { cleanBody, deleteReview, REVIEW_MAX, updateReview } from "@/db/reviews";
import { error, needsRating, readJson, requireUser, tooLongOrEmpty } from "@/lib/api";

const notYours = () => error("Review not found, or it isn't yours", 404);

/** PATCH /api/reviews/:id with { body, stars }: edit your review, and set your rating of the movie. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/reviews/[id]">) {
  const userId = await requireUser("edit your review");
  if (userId instanceof Response) return userId;
  const json = await readJson(request);
  const body = cleanBody(json.body, REVIEW_MAX);
  if (!body) return tooLongOrEmpty("A review", REVIEW_MAX);
  if (!isStars(json.stars)) return needsRating();
  const ok = await updateReview(getDb(), userId, (await ctx.params).id, body, json.stars);
  return ok ? new Response(null, { status: 204 }) : notYours();
}

/** DELETE /api/reviews/:id: delete your review and its replies. */
export async function DELETE(_request: Request, ctx: RouteContext<"/api/reviews/[id]">) {
  const userId = await requireUser("delete your review");
  if (userId instanceof Response) return userId;
  const ok = await deleteReview(getDb(), userId, (await ctx.params).id);
  return ok ? new Response(null, { status: 204 }) : notYours();
}
