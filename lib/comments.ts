import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

export type CommentTag = "general" | "tip" | "bug";
export type CommentStatus = "visible" | "hidden";
export type VoteChoice = "like" | "dislike";
export type CommentSort = "top" | "new";

export interface CommentRecord {
  id: string;
  gameId: string;
  gameSlug: string;
  gameTitle: string;
  parentId: string | null;
  authorName: string;
  authorHash: string;
  tag: CommentTag;
  body: string;
  pinned: boolean;
  likes: number;
  dislikes: number;
  voters: Record<string, VoteChoice>;
  reporters: string[];
  status: CommentStatus;
  createdAt: string;
}

export interface PublicComment {
  id: string;
  gameId: string;
  parentId: string | null;
  authorName: string;
  tag: CommentTag;
  body: string;
  pinned: boolean;
  likes: number;
  dislikes: number;
  viewerVote: VoteChoice | null;
  isOwner: boolean;
  createdAt: string;
  replyCount?: number;
  replies?: PublicComment[];
}

export interface ModerationEntry {
  id: string;
  gameId: string;
  gameSlug: string;
  gameTitle: string;
  authorName: string;
  tag: CommentTag;
  body: string;
  status: CommentStatus;
  pinned: boolean;
  reports: number;
  likes: number;
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), "data", "comments");
const MODERATION_FILE = path.join(DATA_DIR, "_moderation.json");
const AUTO_HIDE_REPORTS = 3;
const MAX_MODERATION_ENTRIES = 400;
const MAX_MEMORY_GAMES = 250;

const gameCache = new Map<string, CommentRecord[]>();
const gameLocks = new Map<string, Promise<unknown>>();
let moderationLock: Promise<unknown> = Promise.resolve();

const URL_SPAM_RE =
  /(https?:\/\/|www\.|\b[a-z0-9-]{2,}\.(com|net|org|io|xyz|ru|tk|top|club|info|biz|gg|me|ly|co)\b)/i;

const PROFANITY_RE =
  /\b(fuck|fucking|fucker|shit|bitch|asshole|bastard|cunt|dick|pussy|whore|slut|nigger|nigga|faggot|retard|kys|kill yourself|porn|xxx|viagra|casino|crypto giveaway|telegram me)\b/i;

export function hashToken(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex").slice(0, 24);
}

function safeGameKey(gameId: string): string {
  return gameId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80) || "unknown";
}

function gameFilePath(gameId: string): string {
  return path.join(DATA_DIR, `g_${safeGameKey(gameId)}.json`);
}

async function ensureDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function atomicWriteJson(filePath: string, data: unknown): Promise<void> {
  await ensureDir();
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random()
    .toString(36)
    .slice(2, 8)}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data), "utf8");
  await fs.rename(tmpPath, filePath);
}

function withGameLock<T>(gameId: string, task: () => Promise<T>): Promise<T> {
  const key = safeGameKey(gameId);
  const prev = gameLocks.get(key) ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(task);
  const tracked = next.finally(() => {
    if (gameLocks.get(key) === tracked) {
      gameLocks.delete(key);
    }
  });
  gameLocks.set(key, tracked);
  return next;
}

function withModerationLock<T>(task: () => Promise<T>): Promise<T> {
  const next = moderationLock.catch(() => undefined).then(task);
  moderationLock = next.catch(() => undefined);
  return next;
}

function setMemoryGameCache(gameId: string, records: CommentRecord[]): void {
  const key = safeGameKey(gameId);
  if (gameCache.has(key)) {
    gameCache.delete(key);
  } else if (gameCache.size >= MAX_MEMORY_GAMES) {
    const oldest = gameCache.keys().next().value;
    if (oldest) gameCache.delete(oldest);
  }
  gameCache.set(key, records);
}

async function readGameComments(gameId: string): Promise<CommentRecord[]> {
  const key = safeGameKey(gameId);
  const cached = gameCache.get(key);
  if (cached) {
    setMemoryGameCache(gameId, cached);
    return cached;
  }

  try {
    const raw = await fs.readFile(gameFilePath(gameId), "utf8");
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? (parsed as CommentRecord[]) : [];
    setMemoryGameCache(gameId, list);
    return list;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      setMemoryGameCache(gameId, []);
      return [];
    }
    throw err;
  }
}

async function writeGameComments(gameId: string, records: CommentRecord[]): Promise<void> {
  setMemoryGameCache(gameId, records);
  await atomicWriteJson(gameFilePath(gameId), records);
}

async function readModerationList(): Promise<ModerationEntry[]> {
  try {
    const raw = await fs.readFile(MODERATION_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ModerationEntry[]) : [];
  } catch {
    return [];
  }
}

async function syncModerationEntry(record: CommentRecord | null, removeId?: string): Promise<void> {
  await withModerationLock(async () => {
    const list = await readModerationList();
    const targetId = removeId ?? record?.id;
    const filtered = targetId ? list.filter((e) => e.id !== targetId) : list;

    if (record) {
      const entry: ModerationEntry = {
        id: record.id,
        gameId: record.gameId,
        gameSlug: record.gameSlug,
        gameTitle: record.gameTitle,
        authorName: record.authorName,
        tag: record.tag,
        body: record.body,
        status: record.status,
        pinned: record.pinned,
        reports: record.reporters.length,
        likes: record.likes,
        createdAt: record.createdAt,
      };
      filtered.unshift(entry);
    }

    // Keep flagged/hidden items prioritized at top, followed by newest
    const sorted = filtered
      .sort((a, b) => {
        const aFlag = a.status === "hidden" || a.reports > 0 ? 1 : 0;
        const bFlag = b.status === "hidden" || b.reports > 0 ? 1 : 0;
        if (aFlag !== bFlag) return bFlag - aFlag;
        return b.createdAt.localeCompare(a.createdAt);
      })
      .slice(0, MAX_MODERATION_ENTRIES);

    await atomicWriteJson(MODERATION_FILE, sorted);
  });
}

export function validateCommentContent(authorName: string, body: string): string | null {
  if (authorName.length < 2 || authorName.length > 32) {
    return "Nickname must be 2 to 32 characters.";
  }
  if (body.length < 2 || body.length > 1000) {
    return "Comment must be 2 to 1,000 characters.";
  }
  if (URL_SPAM_RE.test(authorName) || URL_SPAM_RE.test(body)) {
    return "Links and website URLs are not allowed in comments.";
  }
  if (PROFANITY_RE.test(authorName) || PROFANITY_RE.test(body)) {
    return "Please keep comments family-friendly and respectful.";
  }
  return null;
}

function toPublic(
  r: CommentRecord,
  viewerAuthorHash: string | null,
  viewerVoterHash: string | null
): PublicComment {
  return {
    id: r.id,
    gameId: r.gameId,
    parentId: r.parentId,
    authorName: r.authorName,
    tag: r.tag,
    body: r.body,
    pinned: r.pinned,
    likes: r.likes,
    dislikes: r.dislikes,
    viewerVote: viewerVoterHash ? r.voters[viewerVoterHash] ?? null : null,
    isOwner: Boolean(viewerAuthorHash && r.authorHash === viewerAuthorHash),
    createdAt: r.createdAt,
  };
}

export async function listGameComments(opts: {
  gameId: string;
  sort: CommentSort;
  offset: number;
  limit: number;
  tagFilter?: CommentTag | "all";
  viewerAuthorHash: string | null;
  viewerVoterHash: string | null;
}): Promise<{
  totalCount: number;
  topLevelTotal: number;
  hasMore: boolean;
  comments: PublicComment[];
}> {
  const all = await readGameComments(opts.gameId);
  const visible = all.filter((c) => c.status === "visible");

  const repliesByParent = new Map<string, CommentRecord[]>();
  const topLevel: CommentRecord[] = [];

  for (const item of visible) {
    if (item.parentId) {
      const bucket = repliesByParent.get(item.parentId) ?? [];
      bucket.push(item);
      repliesByParent.set(item.parentId, bucket);
    } else {
      topLevel.push(item);
    }
  }

  const filteredTop =
    opts.tagFilter && opts.tagFilter !== "all"
      ? topLevel.filter((c) => c.tag === opts.tagFilter)
      : topLevel;

  filteredTop.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    if (opts.sort === "top") {
      const scoreA = a.likes - a.dislikes;
      const scoreB = b.likes - b.dislikes;
      if (scoreA !== scoreB) return scoreB - scoreA;
      if (a.likes !== b.likes) return b.likes - a.likes;
    }
    return b.createdAt.localeCompare(a.createdAt);
  });

  const sliced = filteredTop.slice(opts.offset, opts.offset + opts.limit);
  const comments: PublicComment[] = sliced.map((parent) => {
    const rawReplies = (repliesByParent.get(parent.id) ?? []).sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt)
    );
    const pub = toPublic(parent, opts.viewerAuthorHash, opts.viewerVoterHash);
    pub.replyCount = rawReplies.length;
    pub.replies = rawReplies.map((r) =>
      toPublic(r, opts.viewerAuthorHash, opts.viewerVoterHash)
    );
    return pub;
  });

  return {
    totalCount: visible.length,
    topLevelTotal: filteredTop.length,
    hasMore: opts.offset + opts.limit < filteredTop.length,
    comments,
  };
}

export async function createGameComment(input: {
  gameId: string;
  gameSlug: string;
  gameTitle: string;
  parentId: string | null;
  authorName: string;
  authorHash: string;
  tag: CommentTag;
  body: string;
}): Promise<{ comment?: PublicComment; error?: string }> {
  return withGameLock(input.gameId, async () => {
    const records = await readGameComments(input.gameId);
    let resolvedParentId = input.parentId;

    if (resolvedParentId) {
      const parent = records.find(
        (c) => c.id === resolvedParentId && c.status === "visible"
      );
      if (!parent) {
        return { error: "Parent comment not found." };
      }
      // Keep 1-level threading like YouTube: replies to replies attach to top-level parent
      if (parent.parentId) {
        resolvedParentId = parent.parentId;
      }
    }

    const record: CommentRecord = {
      id: crypto.randomUUID(),
      gameId: input.gameId,
      gameSlug: input.gameSlug,
      gameTitle: input.gameTitle,
      parentId: resolvedParentId,
      authorName: input.authorName,
      authorHash: input.authorHash,
      tag: resolvedParentId ? "general" : input.tag,
      body: input.body,
      pinned: false,
      likes: 0,
      dislikes: 0,
      voters: {},
      reporters: [],
      status: "visible",
      createdAt: new Date().toISOString(),
    };

    const nextRecords = [...records, record];
    await writeGameComments(input.gameId, nextRecords);
    void syncModerationEntry(record);

    const pub = toPublic(record, input.authorHash, null);
    if (!pub.parentId) {
      pub.replyCount = 0;
      pub.replies = [];
    }
    return { comment: pub };
  });
}

export async function voteGameComment(input: {
  gameId: string;
  commentId: string;
  voterHash: string;
  choice: VoteChoice | "none";
}): Promise<{ likes: number; dislikes: number; viewerVote: VoteChoice | null } | null> {
  return withGameLock(input.gameId, async () => {
    const records = await readGameComments(input.gameId);
    const idx = records.findIndex(
      (c) => c.id === input.commentId && c.status === "visible"
    );
    if (idx === -1) return null;

    const current = { ...records[idx], voters: { ...records[idx].voters } };
    const prevVote = current.voters[input.voterHash] ?? null;

    if (prevVote === "like") current.likes = Math.max(0, current.likes - 1);
    if (prevVote === "dislike") current.dislikes = Math.max(0, current.dislikes - 1);

    if (input.choice === "none" || input.choice === prevVote) {
      delete current.voters[input.voterHash];
    } else {
      current.voters[input.voterHash] = input.choice;
      if (input.choice === "like") current.likes += 1;
      if (input.choice === "dislike") current.dislikes += 1;
    }

    const updated = [...records];
    updated[idx] = current;
    await writeGameComments(input.gameId, updated);
    void syncModerationEntry(current);

    return {
      likes: current.likes,
      dislikes: current.dislikes,
      viewerVote: current.voters[input.voterHash] ?? null,
    };
  });
}

export async function reportGameComment(input: {
  gameId: string;
  commentId: string;
  reporterHash: string;
}): Promise<{ hidden: boolean; reports: number } | null> {
  return withGameLock(input.gameId, async () => {
    const records = await readGameComments(input.gameId);
    const idx = records.findIndex((c) => c.id === input.commentId);
    if (idx === -1) return null;

    const current = { ...records[idx], reporters: [...records[idx].reporters] };
    if (!current.reporters.includes(input.reporterHash)) {
      current.reporters.push(input.reporterHash);
    }
    if (current.reporters.length >= AUTO_HIDE_REPORTS) {
      current.status = "hidden";
    }

    const updated = [...records];
    updated[idx] = current;
    await writeGameComments(input.gameId, updated);
    await syncModerationEntry(current);

    return {
      hidden: current.status === "hidden",
      reports: current.reporters.length,
    };
  });
}

export async function deleteGameComment(input: {
  gameId: string;
  commentId: string;
  authorHash: string | null;
  isAdmin: boolean;
}): Promise<{ deleted: boolean; forbidden?: boolean }> {
  return withGameLock(input.gameId, async () => {
    const records = await readGameComments(input.gameId);
    const target = records.find((c) => c.id === input.commentId);
    if (!target) return { deleted: false };

    if (!input.isAdmin && (!input.authorHash || target.authorHash !== input.authorHash)) {
      return { deleted: false, forbidden: true };
    }

    const removedIds = new Set<string>([target.id]);
    for (const r of records) {
      if (r.parentId === target.id) removedIds.add(r.id);
    }

    const remaining = records.filter((c) => !removedIds.has(c.id));
    await writeGameComments(input.gameId, remaining);
    for (const id of removedIds) {
      await syncModerationEntry(null, id);
    }

    return { deleted: true };
  });
}

export async function listModerationEntries(): Promise<ModerationEntry[]> {
  return readModerationList();
}

export async function moderateGameComment(input: {
  gameId: string;
  commentId: string;
  action: "approve" | "hide" | "pin" | "unpin";
}): Promise<ModerationEntry | null> {
  return withGameLock(input.gameId, async () => {
    const records = await readGameComments(input.gameId);
    const idx = records.findIndex((c) => c.id === input.commentId);
    if (idx === -1) return null;

    const current = { ...records[idx] };
    if (input.action === "approve") {
      current.status = "visible";
      current.reporters = [];
    } else if (input.action === "hide") {
      current.status = "hidden";
    } else if (input.action === "pin") {
      current.pinned = true;
    } else if (input.action === "unpin") {
      current.pinned = false;
    }

    const updated = [...records];
    updated[idx] = current;
    await writeGameComments(input.gameId, updated);
    await syncModerationEntry(current);

    return {
      id: current.id,
      gameId: current.gameId,
      gameSlug: current.gameSlug,
      gameTitle: current.gameTitle,
      authorName: current.authorName,
      tag: current.tag,
      body: current.body,
      status: current.status,
      pinned: current.pinned,
      reports: current.reporters.length,
      likes: current.likes,
      createdAt: current.createdAt,
    };
  });
}
