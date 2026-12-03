import {
  deleteGameComment,
  listModerationEntries,
  moderateGameComment,
} from "@/lib/comments";
import { isAdminAuthorized } from "@/lib/comment-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isAdminAuthorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const entries = await listModerationEntries();
  return Response.json({ entries }, { headers: { "Cache-Control": "no-store" } });
}

interface PatchPayload {
  gameId?: unknown;
  commentId?: unknown;
  action?: unknown;
}

export async function PATCH(request: Request) {
  if (!isAdminAuthorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: PatchPayload;
  try {
    body = (await request.json()) as PatchPayload;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const gameId = typeof body.gameId === "string" ? body.gameId.trim() : "";
  const commentId = typeof body.commentId === "string" ? body.commentId.trim() : "";
  const action =
    body.action === "approve" ||
    body.action === "hide" ||
    body.action === "pin" ||
    body.action === "unpin"
      ? body.action
      : null;

  if (!gameId || !commentId || !action) {
    return Response.json(
      { error: "gameId, commentId, and valid action are required" },
      { status: 400 }
    );
  }

  const entry = await moderateGameComment({ gameId, commentId, action });
  if (!entry) {
    return Response.json({ error: "Comment not found" }, { status: 404 });
  }
  return Response.json({ entry });
}

export async function DELETE(request: Request) {
  if (!isAdminAuthorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const gameId = searchParams.get("gameId")?.trim() ?? "";
  const commentId = searchParams.get("commentId")?.trim() ?? "";

  if (!gameId || !commentId) {
    return Response.json(
      { error: "gameId and commentId are required" },
      { status: 400 }
    );
  }

  const res = await deleteGameComment({
    gameId,
    commentId,
    authorHash: null,
    isAdmin: true,
  });

  if (!res.deleted) {
    return Response.json({ error: "Comment not found" }, { status: 404 });
  }

  return Response.json({ ok: true });
}
