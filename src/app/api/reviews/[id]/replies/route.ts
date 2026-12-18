import { getDb } from "@/db";
import { cleanBody, createReply, REPLY_MAX } from "@/db/reviews";
import { error, readBodyField, requireUser, tooLongOrEmpty } from "@/lib/api";

/** POST /api/reviews/:id/replies with { body }: reply to a review. */
export async function POST(request: Request, ctx: RouteContext<"/api/reviews/[id]/replies">) {
  const userId = await requireUser("reply");
  if (userId instanceof Response) return userId;
  const body = cleanBody(await readBodyField(request), REPLY_MAX);
  if (!body) return tooLongOrEmpty("A reply", REPLY_MAX);
  const id = await createReply(getDb(), userId, (await ctx.params).id, body);
  return id ? Response.json({ id }, { status: 201 }) : error("That review was deleted", 404);
}
