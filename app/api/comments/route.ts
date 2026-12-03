import {
  createGameComment,
  listGameComments,
  validateCommentContent,
  type CommentSort,
  type CommentTag,
} from "@/lib/comments";
import {
  checkRateLimit,
  getClientIp,
  resolveViewerHashes,
} from "@/lib/comment-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_TAGS = new Set<CommentTag>(["general", "tip", "bug"]);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const gameId = searchParams.get("gameId")?.trim() ?? "";
  if (!gameId) {
    return Response.json({ error: "gameId is required" }, { status: 400 });
  }

  const sortRaw = searchParams.get("sort");
  const sort: CommentSort = sortRaw === "new" ? "new" : "top";

  const tagRaw = searchParams.get("tag");
  const tagFilter: CommentTag | "all" =
    tagRaw && ALLOWED_TAGS.has(tagRaw as CommentTag)
      ? (tagRaw as CommentTag)
      : "all";

  const rawOffset = Number(searchParams.get("offset"));
  const offset =
    Number.isFinite(rawOffset) && rawOffset >= 0 ? Math.floor(rawOffset) : 0;

  const rawLimit = Number(searchParams.get("limit"));
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0
      ? Math.min(30, Math.floor(rawLimit))
      : 12;

  const { authorHash, voterHash } = resolveViewerHashes(request);

  const result = await listGameComments({
    gameId,
    sort,
    offset,
    limit,
    tagFilter,
    viewerAuthorHash: authorHash,
    viewerVoterHash: voterHash,
  });

  return Response.json(result, {
    headers: { "Cache-Control": "no-store" },
  });
}

interface PostCommentPayload {
  gameId?: unknown;
  gameSlug?: unknown;
  gameTitle?: unknown;
  parentId?: unknown;
  authorName?: unknown;
  body?: unknown;
  tag?: unknown;
  website?: unknown;
}

export async function POST(request: Request) {
  let payload: PostCommentPayload;
  try {
    payload = (await request.json()) as PostCommentPayload;
  } catch {
    return Response.json({ error: "Invalid request payload." }, { status: 400 });
  }

  // Honeypot trap
  if (typeof payload.website === "string" && payload.website.trim().length > 0) {
    return Response.json({ ok: true }, { status: 201 });
  }

  const gameId = typeof payload.gameId === "string" ? payload.gameId.trim() : "";
  const gameSlug =
    typeof payload.gameSlug === "string" ? payload.gameSlug.trim().slice(0, 120) : "";
  const gameTitle =
    typeof payload.gameTitle === "string"
      ? payload.gameTitle.trim().slice(0, 120)
      : "Game";
  const parentId =
    typeof payload.parentId === "string" && payload.parentId.trim()
      ? payload.parentId.trim()
      : null;
  const authorName =
    typeof payload.authorName === "string"
      ? payload.authorName.replace(/\s+/g, " ").trim()
      : "";
  const body =
    typeof payload.body === "string" ? payload.body.trim() : "";
  const tagRaw = typeof payload.tag === "string" ? payload.tag.trim() : "general";
  const tag: CommentTag = ALLOWED_TAGS.has(tagRaw as CommentTag)
    ? (tagRaw as CommentTag)
    : "general";

  if (!gameId) {
    return Response.json({ error: "gameId is required." }, { status: 400 });
  }

  const validationError = validateCommentContent(authorName, body);
  if (validationError) {
    return Response.json({ error: validationError }, { status: 400 });
  }

  const ip = getClientIp(request);
  if (checkRateLimit("comment-post", ip, 6, 10 * 60 * 1000)) {
    return Response.json(
      { error: "You are commenting too quickly. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const { authorHash, voterHash } = resolveViewerHashes(request);
  const resolvedAuthorHash = authorHash ?? voterHash;

  const created = await createGameComment({
    gameId,
    gameSlug,
    gameTitle,
    parentId,
    authorName,
    authorHash: resolvedAuthorHash,
    tag,
    body,
  });

  if (created.error || !created.comment) {
    return Response.json(
      { error: created.error || "Unable to post comment." },
      { status: 404 }
    );
  }

  return Response.json({ comment: created.comment }, { status: 201 });
}
