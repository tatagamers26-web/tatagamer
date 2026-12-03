import { voteGameComment, type VoteChoice } from "@/lib/comments";
import {
  checkRateLimit,
  getClientIp,
  resolveViewerHashes,
} from "@/lib/comment-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface VotePayload {
  gameId?: unknown;
  vote?: unknown;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let payload: VotePayload;
  try {
    payload = (await request.json()) as VotePayload;
  } catch {
    return Response.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const gameId = typeof payload.gameId === "string" ? payload.gameId.trim() : "";
  const voteRaw = typeof payload.vote === "string" ? payload.vote.trim() : "";

  if (!gameId || !id) {
    return Response.json({ error: "gameId and id are required." }, { status: 400 });
  }

  const choice: VoteChoice | "none" | null =
    voteRaw === "like" || voteRaw === "dislike" || voteRaw === "none"
      ? voteRaw
      : null;
  if (!choice) {
    return Response.json({ error: "Invalid vote choice." }, { status: 400 });
  }

  const ip = getClientIp(request);
  if (checkRateLimit("comment-vote", ip, 45, 5 * 60 * 1000)) {
    return Response.json({ error: "Too many vote actions." }, { status: 429 });
  }

  const { voterHash } = resolveViewerHashes(request);
  const updated = await voteGameComment({
    gameId,
    commentId: id,
    voterHash,
    choice,
  });

  if (!updated) {
    return Response.json({ error: "Comment not found." }, { status: 404 });
  }

  return Response.json(updated);
}
