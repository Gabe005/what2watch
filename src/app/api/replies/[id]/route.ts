import { getDb } from "@/db";
import { cleanBody, deleteReply, REPLY_MAX, updateReply } from "@/db/reviews";
import { error, readBodyField, requireUser, tooLongOrEmpty } from "@/lib/api";

const notYours = () => error("Reply not found, or it isn't yours", 404);

/** PATCH /api/replies/:id with { body }: edit your reply. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/replies/[id]">) {
  const userId = await requireUser("edit your reply");
  if (userId instanceof Response) return userId;
  const body = cleanBody(await readBodyField(request), REPLY_MAX);
  if (!body) return tooLongOrEmpty("A reply", REPLY_MAX);
  const ok = await updateReply(getDb(), userId, (await ctx.params).id, body);
  return ok ? new Response(null, { status: 204 }) : notYours();
}

/** DELETE /api/replies/:id: delete your reply. */
export async function DELETE(_request: Request, ctx: RouteContext<"/api/replies/[id]">) {
  const userId = await requireUser("delete your reply");
  if (userId instanceof Response) return userId;
  const ok = await deleteReply(getDb(), userId, (await ctx.params).id);
  return ok ? new Response(null, { status: 204 }) : notYours();
}
