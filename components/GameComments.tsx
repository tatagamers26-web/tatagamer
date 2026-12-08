"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/i18n/LanguageProvider";
import type {
  CommentSort,
  CommentTag,
  PublicComment,
  VoteChoice,
} from "@/lib/comments";

const TOKEN_STORAGE_KEY = "tatagamer_viewer_token_v1";
const NICKNAME_STORAGE_KEY = "tatagamer_comment_nick_v1";
const PAGE_SIZE = 12;

const AVATAR_COLORS = [
  "bg-teal-600",
  "bg-sky-600",
  "bg-indigo-600",
  "bg-amber-600",
  "bg-rose-600",
  "bg-emerald-600",
  "bg-purple-600",
  "bg-cyan-700",
];

function avatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getOrCreateClientToken(): string {
  if (typeof window === "undefined") return "";
  try {
    let token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token || token.length < 8) {
      token =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 14)}`;
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
    return token;
  } catch {
    return "";
  }
}

function formatRelativeTime(iso: string, locale: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diffSec = Math.round((then - Date.now()) / 1000);
  const abs = Math.abs(diffSec);

  try {
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    if (abs < 60) return rtf.format(diffSec, "second");
    if (abs < 3600) return rtf.format(Math.round(diffSec / 60), "minute");
    if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), "hour");
    if (abs < 2592000) return rtf.format(Math.round(diffSec / 86400), "day");
    if (abs < 31536000) return rtf.format(Math.round(diffSec / 2592000), "month");
    return rtf.format(Math.round(diffSec / 31536000), "year");
  } catch {
    return new Date(iso).toLocaleDateString();
  }
}

function Avatar({ name, small = false }: { name: string; small?: boolean }) {
  const letter = (name.trim().charAt(0) || "P").toUpperCase();
  return (
    <div
      aria-hidden="true"
      className={`shrink-0 rounded-full text-white font-extrabold flex items-center justify-center shadow-xs ${avatarColor(
        name
      )} ${small ? "h-7 w-7 text-xs" : "h-9 w-9 sm:h-10 sm:w-10 text-sm"}`}
    >
      {letter}
    </div>
  );
}

function ThumbUpIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 10v12" />
      <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
    </svg>
  );
}

function ThumbDownIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17 14V2" />
      <path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z" />
    </svg>
  );
}

export interface GameCommentsProps {
  gameId: string;
  gameSlug: string;
  gameTitle: string;
}

export function GameComments({
  gameId,
  gameSlug,
  gameTitle,
}: GameCommentsProps) {
  const { locale, t } = useI18n();
  const sectionRef = useRef<HTMLElement>(null);

  const [inView, setInView] = useState(false);
  const [comments, setComments] = useState<PublicComment[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [sort, setSort] = useState<CommentSort>("top");
  const [tagFilter, setTagFilter] = useState<CommentTag | "all">("all");

  // Main composer state
  const [nickname, setNickname] = useState("");
  const [body, setBody] = useState("");
  const [tag, setTag] = useState<CommentTag>("general");
  const [websiteTrap, setWebsiteTrap] = useState("");
  const [composerExpanded, setComposerExpanded] = useState(false);
  const [posting, setPosting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Reply & thread state
  const [expandedThreads, setExpandedThreads] = useState<Record<string, boolean>>({});
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [reportedIds, setReportedIds] = useState<Record<string, boolean>>({});

  // Observe scroll visibility so we don't fetch before user scrolls near comments
  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = window.setTimeout(() => setInView(true), 0);
      return () => window.clearTimeout(id);
    }

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          obs.disconnect();
        }
      },
      { rootMargin: "350px" }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, []);

  const fetchComments = useCallback(
    async (offset: number, append: boolean) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      try {
        const token = getOrCreateClientToken();
        const savedNick = window.localStorage.getItem(NICKNAME_STORAGE_KEY);
        if (savedNick) {
          setNickname((prev) => (prev ? prev : savedNick));
        }

        const params = new URLSearchParams({
          gameId,
          sort,
          tag: tagFilter,
          offset: String(offset),
          limit: String(PAGE_SIZE),
        });
        const res = await fetch(`/api/comments?${params.toString()}`, {
          headers: token ? { "x-tatagamer-token": token } : undefined,
          cache: "no-store",
        });
        if (!res.ok) return;

        const data = (await res.json()) as {
          totalCount: number;
          hasMore: boolean;
          comments: PublicComment[];
        };

        setTotalCount(data.totalCount);
        setHasMore(data.hasMore);
        setComments((prev) =>
          append ? [...prev, ...data.comments] : data.comments
        );
      } catch {
        // Keep existing comments if offline
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [gameId, sort, tagFilter]
  );

  useEffect(() => {
    if (!inView) return;
    const id = window.setTimeout(() => {
      void fetchComments(0, false);
    }, 0);
    return () => window.clearTimeout(id);
  }, [inView, fetchComments]);

  const handleSubmitMain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (posting) return;

    const cleanName = nickname.trim() || "Player";
    const cleanBody = body.trim();
    if (cleanBody.length < 2) {
      setFormError("Comment must be at least 2 characters.");
      return;
    }

    setPosting(true);
    setFormError(null);

    try {
      const token = getOrCreateClientToken();
      window.localStorage.setItem(NICKNAME_STORAGE_KEY, cleanName);

      const res = await fetch("/api/comments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "x-tatagamer-token": token } : {}),
        },
        body: JSON.stringify({
          gameId,
          gameSlug,
          gameTitle,
          authorName: cleanName,
          body: cleanBody,
          tag,
          website: websiteTrap,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        comment?: PublicComment;
        error?: string;
      };

      if (!res.ok || !data.comment) {
        setFormError(data.error || "Unable to post comment.");
        return;
      }

      setComments((prev) => {
        const pinned = prev.filter((c) => c.pinned);
        const rest = prev.filter((c) => !c.pinned);
        return [...pinned, data.comment!, ...rest];
      });
      setTotalCount((n) => n + 1);
      setBody("");
      setTag("general");
      setComposerExpanded(false);
    } catch {
      setFormError("Network error while posting comment.");
    } finally {
      setPosting(false);
    }
  };

  const handleSubmitReply = async (e: React.FormEvent, parentId: string) => {
    e.preventDefault();
    if (replySubmitting) return;

    const cleanName = nickname.trim() || "Player";
    const cleanBody = replyBody.trim();
    if (cleanBody.length < 2) {
      setReplyError("Reply must be at least 2 characters.");
      return;
    }

    setReplySubmitting(true);
    setReplyError(null);

    try {
      const token = getOrCreateClientToken();
      window.localStorage.setItem(NICKNAME_STORAGE_KEY, cleanName);

      const res = await fetch("/api/comments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "x-tatagamer-token": token } : {}),
        },
        body: JSON.stringify({
          gameId,
          gameSlug,
          gameTitle,
          parentId,
          authorName: cleanName,
          body: cleanBody,
          tag: "general",
          website: websiteTrap,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        comment?: PublicComment;
        error?: string;
      };

      if (!res.ok || !data.comment) {
        setReplyError(data.error || "Unable to post reply.");
        return;
      }

      setComments((prev) =>
        prev.map((c) => {
          if (c.id !== parentId) return c;
          const nextReplies = [...(c.replies ?? []), data.comment!];
          return {
            ...c,
            replies: nextReplies,
            replyCount: nextReplies.length,
          };
        })
      );
      setTotalCount((n) => n + 1);
      setExpandedThreads((prev) => ({ ...prev, [parentId]: true }));
      setReplyBody("");
      setReplyTargetId(null);
    } catch {
      setReplyError("Network error while posting reply.");
    } finally {
      setReplySubmitting(false);
    }
  };

  const handleVote = async (
    commentId: string,
    targetChoice: VoteChoice,
    parentId: string | null
  ) => {
    const token = getOrCreateClientToken();

    const applyOptimistic = (item: PublicComment): PublicComment => {
      if (item.id !== commentId) return item;
      const prev = item.viewerVote;
      let likes = item.likes;
      let dislikes = item.dislikes;
      if (prev === "like") likes = Math.max(0, likes - 1);
      if (prev === "dislike") dislikes = Math.max(0, dislikes - 1);
      const nextVote: VoteChoice | null = prev === targetChoice ? null : targetChoice;
      if (nextVote === "like") likes += 1;
      if (nextVote === "dislike") dislikes += 1;
      return { ...item, likes, dislikes, viewerVote: nextVote };
    };

    setComments((prev) =>
      prev.map((c) => {
        if (!parentId && c.id === commentId) return applyOptimistic(c);
        if (parentId && c.id === parentId && c.replies) {
          return { ...c, replies: c.replies.map(applyOptimistic) };
        }
        return c;
      })
    );

    try {
      const res = await fetch(`/api/comments/${encodeURIComponent(commentId)}/vote`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "x-tatagamer-token": token } : {}),
        },
        body: JSON.stringify({ gameId, vote: targetChoice }),
      });
      if (!res.ok) return;
      const updated = (await res.json()) as {
        likes: number;
        dislikes: number;
        viewerVote: VoteChoice | null;
      };
      setComments((prev) =>
        prev.map((c) => {
          if (!parentId && c.id === commentId) {
            return { ...c, ...updated };
          }
          if (parentId && c.id === parentId && c.replies) {
            return {
              ...c,
              replies: c.replies.map((r) =>
                r.id === commentId ? { ...r, ...updated } : r
              ),
            };
          }
          return c;
        })
      );
    } catch {
      // Ignore transient network errors
    }
  };

  const handleDelete = async (commentId: string, parentId: string | null) => {
    const token = getOrCreateClientToken();
    try {
      const res = await fetch(
        `/api/comments/${encodeURIComponent(commentId)}?gameId=${encodeURIComponent(gameId)}`,
        {
          method: "DELETE",
          headers: token ? { "x-tatagamer-token": token } : undefined,
        }
      );
      if (!res.ok) return;

      if (!parentId) {
        const target = comments.find((c) => c.id === commentId);
        const removedTotal = 1 + (target?.replies?.length ?? 0);
        setComments((prev) => prev.filter((c) => c.id !== commentId));
        setTotalCount((n) => Math.max(0, n - removedTotal));
      } else {
        setComments((prev) =>
          prev.map((c) => {
            if (c.id !== parentId) return c;
            const nextReplies = (c.replies ?? []).filter((r) => r.id !== commentId);
            return {
              ...c,
              replies: nextReplies,
              replyCount: nextReplies.length,
            };
          })
        );
        setTotalCount((n) => Math.max(0, n - 1));
      }
    } catch {
      // Ignore errors
    }
  };

  const handleReport = async (commentId: string, parentId: string | null) => {
    if (reportedIds[commentId]) return;
    setReportedIds((prev) => ({ ...prev, [commentId]: true }));

    try {
      const token = getOrCreateClientToken();
      const res = await fetch(`/api/comments/${encodeURIComponent(commentId)}/report`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "x-tatagamer-token": token } : {}),
        },
        body: JSON.stringify({ gameId }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { hidden?: boolean };
      if (data.hidden) {
        if (!parentId) {
          setComments((prev) => prev.filter((c) => c.id !== commentId));
          setTotalCount((n) => Math.max(0, n - 1));
        } else {
          setComments((prev) =>
            prev.map((c) => {
              if (c.id !== parentId) return c;
              const nextReplies = (c.replies ?? []).filter((r) => r.id !== commentId);
              return { ...c, replies: nextReplies, replyCount: nextReplies.length };
            })
          );
          setTotalCount((n) => Math.max(0, n - 1));
        }
      }
    } catch {
      // Ignore errors
    }
  };

  const renderBadge = (c: PublicComment) => {
    if (c.pinned) {
      return (
        <span className="inline-flex items-center rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-extrabold text-teal-800">
          {t.pinnedComment}
        </span>
      );
    }
    if (c.tag === "tip") {
      return (
        <span className="inline-flex items-center rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-extrabold text-sky-800">
          {t.filterTips}
        </span>
      );
    }
    if (c.tag === "bug") {
      return (
        <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
          {t.filterBugs}
        </span>
      );
    }
    return null;
  };

  const renderCommentNode = (c: PublicComment, parentId: string | null) => {
    const isReply = parentId !== null;
    const isReported = Boolean(reportedIds[c.id]);

    return (
      <div key={c.id} className="flex items-start gap-3">
        <Avatar name={c.authorName} small={isReply} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs sm:text-sm font-extrabold text-[#06373b]">
              {c.authorName}
            </span>
            {renderBadge(c)}
            <span className="text-[11px] font-medium text-zinc-400">
              {formatRelativeTime(c.createdAt, locale)}
            </span>
          </div>

          <p className="mt-1 whitespace-pre-line wrap-break-word text-sm leading-relaxed text-zinc-700">
            {c.body}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-semibold text-zinc-500">
            <button
              type="button"
              onClick={() => handleVote(c.id, "like", parentId)}
              aria-label="Like"
              className={`inline-flex items-center gap-1 rounded-full px-2 py-1 transition cursor-pointer ${
                c.viewerVote === "like"
                  ? "bg-teal-50 text-teal-700 font-bold"
                  : "hover:bg-zinc-100 hover:text-zinc-800"
              }`}
            >
              <ThumbUpIcon filled={c.viewerVote === "like"} />
              {c.likes > 0 && <span>{c.likes}</span>}
            </button>

            <button
              type="button"
              onClick={() => handleVote(c.id, "dislike", parentId)}
              aria-label="Dislike"
              className={`inline-flex items-center gap-1 rounded-full px-2 py-1 transition cursor-pointer ${
                c.viewerVote === "dislike"
                  ? "bg-rose-50 text-rose-600 font-bold"
                  : "hover:bg-zinc-100 hover:text-zinc-800"
              }`}
            >
              <ThumbDownIcon filled={c.viewerVote === "dislike"} />
              {c.dislikes > 0 && <span>{c.dislikes}</span>}
            </button>

            <button
              type="button"
              onClick={() => {
                const targetParent = parentId ?? c.id;
                setReplyTargetId((prev) =>
                  prev === targetParent ? null : targetParent
                );
                setReplyError(null);
              }}
              className="rounded-full px-2.5 py-1 font-bold text-[#06373b] hover:bg-zinc-100 transition cursor-pointer"
            >
              {t.reply}
            </button>

            {c.isOwner && (
              <button
                type="button"
                onClick={() => handleDelete(c.id, parentId)}
                className="rounded-full px-2 py-1 text-rose-600 hover:bg-rose-50 transition cursor-pointer"
              >
                {t.deleteComment}
              </button>
            )}

            {!c.isOwner && (
              <button
                type="button"
                disabled={isReported}
                onClick={() => handleReport(c.id, parentId)}
                className="rounded-full px-2 py-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition cursor-pointer disabled:text-amber-600 disabled:cursor-default"
              >
                {isReported ? t.reportedComment : t.reportComment}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      ref={sectionRef}
      id="game-comments"
      aria-label={t.commentsTitle}
      className="w-full rounded-3xl bg-white p-5 sm:p-8 shadow-sm"
    >
      {/* Header Row: Count + Sort + Tag Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-5 border-b border-zinc-100">
        <div className="flex items-center gap-2.5">
          <h2 className="text-xl font-bold text-teal-950">
            {t.commentsTitle}
          </h2>
          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-extrabold text-teal-800">
            {totalCount.toLocaleString()}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Tag filter pills */}
          <div className="flex items-center rounded-full bg-zinc-100 p-0.5 text-xs font-bold">
            {(
              [
                { id: "all", label: t.filterAll },
                { id: "tip", label: t.filterTips },
                { id: "bug", label: t.filterBugs },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTagFilter(f.id)}
                className={`rounded-full px-3 py-1 transition cursor-pointer ${
                  tagFilter === f.id
                    ? "bg-white text-teal-950 shadow-xs"
                    : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Sort toggle */}
          <div className="flex items-center rounded-full bg-zinc-100 p-0.5 text-xs font-bold">
            <button
              type="button"
              onClick={() => setSort("top")}
              className={`rounded-full px-3 py-1 transition cursor-pointer ${
                sort === "top"
                  ? "bg-[#06373b] text-white shadow-xs"
                  : "text-zinc-500 hover:text-zinc-800"
              }`}
            >
              {t.sortTop}
            </button>
            <button
              type="button"
              onClick={() => setSort("new")}
              className={`rounded-full px-3 py-1 transition cursor-pointer ${
                sort === "new"
                  ? "bg-[#06373b] text-white shadow-xs"
                  : "text-zinc-500 hover:text-zinc-800"
              }`}
            >
              {t.sortNewest}
            </button>
          </div>
        </div>
      </div>

      {/* Main YouTube-style Composer */}
      <form onSubmit={handleSubmitMain} className="mb-7 flex items-start gap-3">
        <Avatar name={nickname || "Player"} />

        <div className="min-w-0 flex-1 space-y-2.5">
          {/* Honeypot */}
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={websiteTrap}
            onChange={(e) => setWebsiteTrap(e.target.value)}
            className="hidden"
          />

          <textarea
            rows={composerExpanded ? 3 : 1}
            maxLength={1000}
            value={body}
            onFocus={() => setComposerExpanded(true)}
            onChange={(e) => {
              setBody(e.target.value);
              if (!composerExpanded) setComposerExpanded(true);
            }}
            placeholder={t.commentPlaceholder}
            className="w-full rounded-2xl border border-zinc-200 bg-zinc-50/70 px-4 py-2.5 text-sm font-medium text-[#06373b] placeholder:text-zinc-400 focus:border-[#009cff] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#009cff]/20 resize-none transition"
          />

          {composerExpanded && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  maxLength={32}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder={t.nicknamePlaceholder}
                  aria-label={t.nicknamePlaceholder}
                  className="w-full sm:w-52 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-bold text-[#06373b] placeholder:text-zinc-400 focus:border-[#009cff] focus:bg-white focus:outline-none"
                />

                <select
                  value={tag}
                  onChange={(e) => setTag(e.target.value as CommentTag)}
                  aria-label={t.topic}
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-bold text-[#06373b] focus:border-[#009cff] focus:bg-white focus:outline-none"
                >
                  <option value="general">{t.tagGeneral}</option>
                  <option value="tip">{t.tagTip}</option>
                  <option value="bug">{t.tagBug}</option>
                </select>

                <span className="ms-auto text-[11px] font-semibold text-zinc-400">
                  {body.length}/1000
                </span>
              </div>

              {formError && (
                <p role="alert" className="text-xs font-semibold text-rose-600">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setComposerExpanded(false);
                    setBody("");
                    setFormError(null);
                  }}
                  className="rounded-full px-4 py-2 text-xs font-bold text-zinc-600 hover:bg-zinc-100 transition cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={posting || body.trim().length < 2}
                  className="rounded-full bg-[#009cff] px-5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-sky-600 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {posting ? t.postingComment : t.postComment}
                </button>
              </div>
            </div>
          )}
        </div>
      </form>

      {/* Comments List */}
      {loading && comments.length === 0 ? (
        <div className="space-y-4 py-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="flex items-start gap-3 animate-pulse">
              <div className="h-9 w-9 rounded-full bg-zinc-200 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-32 rounded bg-zinc-200" />
                <div className="h-4 w-3/4 rounded bg-zinc-100" />
              </div>
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/60 py-8 px-4 text-center text-sm font-medium text-zinc-500">
          {t.noCommentsYet}
        </div>
      ) : (
        <div className="space-y-6">
          {comments.map((comment) => {
            const replies = comment.replies ?? [];
            const replyCount = comment.replyCount ?? replies.length;
            const isThreadOpen = Boolean(expandedThreads[comment.id]);
            const isReplyingHere = replyTargetId === comment.id;

            return (
              <div key={comment.id} className="space-y-3">
                {renderCommentNode(comment, null)}

                {/* Inline Reply Composer */}
                {isReplyingHere && (
                  <form
                    onSubmit={(e) => handleSubmitReply(e, comment.id)}
                    className="ms-11 sm:ms-13 flex items-start gap-2.5 pt-1"
                  >
                    <Avatar name={nickname || "Player"} small />
                    <div className="flex-1 space-y-2">
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="text"
                          maxLength={32}
                          value={nickname}
                          onChange={(e) => setNickname(e.target.value)}
                          placeholder={t.nicknamePlaceholder}
                          aria-label={t.nicknamePlaceholder}
                          className="w-full sm:w-44 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-bold text-[#06373b] focus:border-[#009cff] focus:bg-white focus:outline-none"
                        />
                        <input
                          type="text"
                          maxLength={1000}
                          autoFocus
                          value={replyBody}
                          onChange={(e) => setReplyBody(e.target.value)}
                          placeholder={t.replyPlaceholder}
                          aria-label={t.replyPlaceholder}
                          className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs sm:text-sm font-medium text-[#06373b] focus:border-[#009cff] focus:bg-white focus:outline-none"
                        />
                      </div>
                      {replyError && (
                        <p role="alert" className="text-xs font-semibold text-rose-600">
                          {replyError}
                        </p>
                      )}
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setReplyTargetId(null);
                            setReplyBody("");
                            setReplyError(null);
                          }}
                          className="rounded-full px-3 py-1 text-xs font-bold text-zinc-500 hover:bg-zinc-100 cursor-pointer"
                        >
                          {t.cancel}
                        </button>
                        <button
                          type="submit"
                          disabled={replySubmitting || replyBody.trim().length < 2}
                          className="rounded-full bg-[#009cff] px-4 py-1 text-xs font-extrabold text-white hover:bg-sky-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {replySubmitting ? t.postingComment : t.reply}
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {/* Collapsed YouTube-style Replies Toggle */}
                {replyCount > 0 && (
                  <div className="ms-11 sm:ms-13">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedThreads((prev) => ({
                          ...prev,
                          [comment.id]: !prev[comment.id],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold text-[#009cff] hover:bg-sky-50 transition cursor-pointer"
                    >
                      <span aria-hidden="true">{isThreadOpen ? "▴" : "▾"}</span>
                      <span>
                        {isThreadOpen
                          ? t.hideReplies
                          : `${replyCount} ${t.viewReplies}`}
                      </span>
                    </button>

                    {isThreadOpen && (
                      <div className="mt-3 space-y-4 border-s-2 border-zinc-100 ps-4">
                        {replies.map((rep) => renderCommentNode(rep, comment.id))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {hasMore && (
            <div className="pt-2 text-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => fetchComments(comments.length, true)}
                className="rounded-full border border-zinc-200 bg-zinc-50 px-6 py-2 text-xs font-extrabold text-[#06373b] hover:border-teal-400 hover:bg-teal-50 transition cursor-pointer disabled:opacity-50"
              >
                {loadingMore ? "..." : t.showMoreComments}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
