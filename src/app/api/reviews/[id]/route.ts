import { getDb } from "@/db";
import { cleanBody, deleteReview, REVIEW_MAX, updateReview } from "@/db/reviews";
import { error, readBodyField, requireUser, tooLongOrEmpty } from "@/lib/api";

const notYours = () => error("Review not found, or it isn't yours", 404);

/** PATCH /api/reviews/:id with { body }: edit your review. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/reviews/[id]">) {
  const userId = await requireUser("edit your review");
  if (userId instanceof Response) return userId;
  const body = cleanBody(await readBodyField(request), REVIEW_MAX);
  if (!body) return tooLongOrEmpty("A review", REVIEW_MAX);
  const ok = await updateReview(getDb(), userId, (await ctx.params).id, body);
  return ok ? new Response(null, { status: 204 }) : notYours();
}

/** DELETE /api/reviews/:id: delete your review and its replies. */
export async function DELETE(_request: Request, ctx: RouteContext<"/api/reviews/[id]">) {
  const userId = await requireUser("delete your review");
  if (userId instanceof Response) return userId;
  const ok = await deleteReview(getDb(), userId, (await ctx.params).id);
  return ok ? new Response(null, { status: 204 }) : notYours();
}
