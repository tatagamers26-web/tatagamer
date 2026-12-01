"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import type { SearchGame } from "@/app/search-dialog";

const SPANS = [3, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 3, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1];

export function HomeCatalogClient({ children }: { children: ReactNode }) {
  const searchParams = useSearchParams();
  const q = (searchParams.get("q") ?? "").trim();
  const [searchState, setSearchState] = useState<{
    query: string;
    results: SearchGame[];
  } | null>(null);

  useEffect(() => {
    if (!q) return;

    const controller = new AbortController();
    fetch(`/api/search?q=${encodeURIComponent(q)}&limit=60`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((data: SearchGame[]) => {
        setSearchState({ query: q, results: data });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setSearchState({ query: q, results: [] });
        }
      });

    return () => controller.abort();
  }, [q]);

  if (!q) {
    return <>{children}</>;
  }

  const loading = searchState?.query !== q;
  const results = loading ? [] : searchState.results;

  return (
    <>
      <div
        className="col-[2/-1] flex min-h-(--cell) flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/95 px-4 py-3 text-sm shadow-sm"
      >
        <p className="font-semibold text-teal-950">
          {loading
            ? `Searching games for "${q}"…`
            : results.length > 0
              ? `Showing ${results.length} results for "${q}"`
              : `No games matched "${q}"`}
        </p>
        <Link
          href="/"
          className="rounded-full bg-teal-600 px-3.5 py-1 text-xs font-bold text-white transition hover:bg-teal-700"
        >
          Clear search
        </Link>
      </div>

      {results.map((game, i) => {
        const span = results.length > 6 ? SPANS[i % SPANS.length] : 1;
        return (
          <Link
            key={game.id}
            href={`/game/${game.slug}`}
            style={{ gridColumn: `span ${span}`, gridRow: `span ${span}` }}
            className="group relative overflow-hidden rounded-2xl bg-white/40 shadow-sm transition duration-200 hover:z-10 hover:-translate-y-1 hover:shadow-xl"
          >
            <Image
              src={game.thumb}
              alt={game.title}
              fill
              sizes={`${span * 117}px`}
              className="object-cover transition duration-300 group-hover:scale-110"
            />
            <span className="pointer-events-none absolute inset-0 flex items-end bg-linear-to-t from-black/80 via-black/10 to-transparent p-2 opacity-0 transition group-hover:opacity-100">
              <span className={`font-bold leading-tight text-white ${span > 1 ? "text-sm" : "text-[10px]"}`}>
                {game.title}
              </span>
            </span>
          </Link>
        );
      })}
    </>
  );
}
