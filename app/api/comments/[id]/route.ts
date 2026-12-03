import { deleteGameComment } from "@/lib/comments";
import { isAdminAuthorized, resolveViewerHashes } from "@/lib/comment-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const gameId = searchParams.get("gameId")?.trim() ?? "";

  if (!gameId || !id) {
    return Response.json({ error: "gameId and id are required" }, { status: 400 });
  }

  const { authorHash } = resolveViewerHashes(request);
  const isAdmin = isAdminAuthorized(request);

  const result = await deleteGameComment({
    gameId,
    commentId: id,
    authorHash,
    isAdmin,
  });

  if (result.forbidden) {
    return Response.json({ error: "Not authorized to delete this comment." }, { status: 403 });
  }
  if (!result.deleted) {
    return Response.json({ error: "Comment not found." }, { status: 404 });
  }

  return Response.json({ ok: true });
}
