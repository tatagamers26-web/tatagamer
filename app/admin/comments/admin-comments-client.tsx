"use client";

import Link from "next/link";
import { useState } from "react";
import type { ModerationEntry } from "@/lib/comments";

export function AdminCommentsClient() {
  const [secret, setSecret] = useState("");
  const [authedSecret, setAuthedSecret] = useState<string | null>(null);
  const [entries, setEntries] = useState<ModerationEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadEntries = async (adminKey: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/comments", {
        headers: { "x-admin-secret": adminKey },
        cache: "no-store",
      });
      if (!res.ok) {
        setError(res.status === 401 ? "Invalid admin secret." : "Failed to load comments.");
        setAuthedSecret(null);
        return;
      }
      const data = (await res.json()) as { entries: ModerationEntry[] };
      setEntries(data.entries ?? []);
      setAuthedSecret(adminKey);
    } catch {
      setError("Network error loading moderation queue.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!secret.trim()) return;
    await loadEntries(secret.trim());
  };

  const handleAction = async (
    entry: ModerationEntry,
    action: "approve" | "hide" | "pin" | "unpin"
  ) => {
    if (!authedSecret) return;
    try {
      const res = await fetch("/api/admin/comments", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-secret": authedSecret,
        },
        body: JSON.stringify({
          gameId: entry.gameId,
          commentId: entry.id,
          action,
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { entry: ModerationEntry };
      setEntries((prev) =>
        prev.map((e) => (e.id === entry.id ? data.entry : e))
      );
    } catch {
      // Ignore errors
    }
  };

  const handleDelete = async (entry: ModerationEntry) => {
    if (!authedSecret) return;
    try {
      const params = new URLSearchParams({
        gameId: entry.gameId,
        commentId: entry.id,
      });
      const res = await fetch(`/api/admin/comments?${params.toString()}`, {
        method: "DELETE",
        headers: { "x-admin-secret": authedSecret },
      });
      if (!res.ok) return;
      setEntries((prev) => prev.filter((e) => e.id !== entry.id));
    } catch {
      // Ignore errors
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10">
      <div className="rounded-3xl bg-white p-6 sm:p-8 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-6 border-b border-zinc-100">
          <div>
            <h1 className="text-2xl font-black text-[#06373b]">
              TataGamer Comment Moderation
            </h1>
            <p className="text-xs font-medium text-zinc-500 mt-1">
              Review reported, hidden, and recent player comments across all games.
            </p>
          </div>
          <Link
            href="/"
            className="rounded-full bg-zinc-100 px-4 py-2 text-xs font-bold text-[#06373b] hover:bg-teal-50 transition"
          >
            &larr; Back to Site
          </Link>
        </div>

        {!authedSecret ? (
          <form onSubmit={handleLogin} className="max-w-sm space-y-3">
            <label
              htmlFor="admin-secret-input"
              className="block text-xs font-bold uppercase tracking-wider text-slate-500"
            >
              Admin Secret
            </label>
            <input
              id="admin-secret-input"
              type="password"
              required
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder="Enter ADMIN_SECRET"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm font-semibold text-[#06373b] focus:border-[#009cff] focus:bg-white focus:outline-none"
            />
            {error && (
              <p role="alert" className="text-xs font-semibold text-rose-600">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="rounded-full bg-[#009cff] px-6 py-2.5 text-xs font-extrabold text-white shadow hover:bg-sky-600 transition cursor-pointer disabled:opacity-50"
            >
              {loading ? "Checking..." : "Unlock Moderation"}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-500">
                Showing {entries.length} recent / flagged comments
              </span>
              <button
                type="button"
                onClick={() => loadEntries(authedSecret)}
                className="rounded-full bg-zinc-100 px-3.5 py-1.5 text-xs font-bold text-[#06373b] hover:bg-teal-50 cursor-pointer"
              >
                Refresh
              </button>
            </div>

            {entries.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-200 py-10 text-center text-sm text-zinc-500">
                No comments recorded yet.
              </div>
            ) : (
              <div className="space-y-3">
                {entries.map((entry) => (
                  <div
                    key={entry.id}
                    className={`rounded-2xl border p-4 ${
                      entry.status === "hidden"
                        ? "border-rose-200 bg-rose-50/40"
                        : entry.reports > 0
                          ? "border-amber-200 bg-amber-50/40"
                          : "border-zinc-200 bg-zinc-50/40"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-extrabold text-[#06373b]">
                          {entry.authorName}
                        </span>
                        <span className="text-zinc-400">on</span>
                        <Link
                          href={entry.gameSlug ? `/game/${entry.gameSlug}` : "/"}
                          className="font-bold text-[#009cff] hover:underline"
                        >
                          {entry.gameTitle || entry.gameId}
                        </Link>
                        {entry.pinned && (
                          <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                            Pinned
                          </span>
                        )}
                        {entry.status === "hidden" && (
                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                            Hidden
                          </span>
                        )}
                        {entry.reports > 0 && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            {entry.reports} reports
                          </span>
                        )}
                      </div>

                      <span className="text-[11px] text-zinc-400">
                        {new Date(entry.createdAt).toLocaleString()}
                      </span>
                    </div>

                    <p className="text-sm text-zinc-700 whitespace-pre-line wrap-break-word mb-3">
                      {entry.body}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                      {entry.status === "hidden" || entry.reports > 0 ? (
                        <button
                          type="button"
                          onClick={() => handleAction(entry, "approve")}
                          className="rounded-full bg-emerald-600 px-3 py-1 text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          Approve / Restore
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAction(entry, "hide")}
                          className="rounded-full bg-amber-500 px-3 py-1 text-white hover:bg-amber-600 cursor-pointer"
                        >
                          Hide
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          handleAction(entry, entry.pinned ? "unpin" : "pin")
                        }
                        className="rounded-full bg-zinc-200 px-3 py-1 text-zinc-800 hover:bg-zinc-300 cursor-pointer"
                      >
                        {entry.pinned ? "Unpin" : "Pin"}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(entry)}
                        className="rounded-full bg-rose-600 px-3 py-1 text-white hover:bg-rose-700 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
