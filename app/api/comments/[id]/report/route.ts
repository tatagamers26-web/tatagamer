import { reportGameComment } from "@/lib/comments";
import {
  checkRateLimit,
  getClientIp,
  resolveViewerHashes,
} from "@/lib/comment-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ReportPayload {
  gameId?: unknown;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let payload: ReportPayload;
  try {
    payload = (await request.json()) as ReportPayload;
  } catch {
    return Response.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const gameId = typeof payload.gameId === "string" ? payload.gameId.trim() : "";
  if (!gameId || !id) {
    return Response.json({ error: "gameId and id are required." }, { status: 400 });
  }

  const ip = getClientIp(request);
  if (checkRateLimit("comment-report", ip, 15, 10 * 60 * 1000)) {
    return Response.json({ error: "Too many report actions." }, { status: 429 });
  }

  const { voterHash } = resolveViewerHashes(request);
  const res = await reportGameComment({
    gameId,
    commentId: id,
    reporterHash: voterHash,
  });

  if (!res) {
    return Response.json({ error: "Comment not found." }, { status: 404 });
  }

  return Response.json({ ok: true, hidden: res.hidden });
}
