"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { SearchGame } from "@/app/search-dialog";
import type { PersonalizedGridResponse } from "@/app/api/personalized/route";
import { GRID_SPANS } from "@/lib/grid";
import {
  getUserTasteProfile,
  subscribeActivity,
  type UserTasteProfile,
} from "@/utils/storage";

const PERSONALIZED_CACHE_KEY = "tatagamer_personalized_grid_v1";
const PERSONALIZED_CACHE_TTL_MS = 15 * 60 * 1000;

const SERVER_TASTE_SNAPSHOT: UserTasteProfile = {
  hasPersonalization: false,
  topCategory: null,
  secondaryCategories: [],
  topTags: [],
  totalPlays: 0,
  totalDurationSec: 0,
  breakdown: [],
};

const getServerTasteSnapshot = () => SERVER_TASTE_SNAPSHOT;

interface CachedPersonalizedEntry {
  key: string;
  at: number;
  data: PersonalizedGridResponse;
}

const memoryGridCache = new Map<string, CachedPersonalizedEntry>();

function readCachedPersonalizedGrid(profileKey: string): PersonalizedGridResponse | null {
  if (!profileKey || typeof window === "undefined") return null;

  const now = Date.now();
  const inMem = memoryGridCache.get(profileKey);
  if (inMem && now - inMem.at < PERSONALIZED_CACHE_TTL_MS) {
    return inMem.data;
  }

  try {
    const raw = window.sessionStorage.getItem(PERSONALIZED_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedPersonalizedEntry;
    if (
      parsed &&
      parsed.key === profileKey &&
      typeof parsed.at === "number" &&
      now - parsed.at < PERSONALIZED_CACHE_TTL_MS &&
      Array.isArray(parsed.data?.tiles)
    ) {
      memoryGridCache.set(profileKey, parsed);
      return parsed.data;
    }
  } catch {
    // Ignore storage parse failures
  }
  return null;
}

function writeCachedPersonalizedGrid(
  profileKey: string,
  data: PersonalizedGridResponse
): void {
  if (!profileKey || typeof window === "undefined") return;
  const entry: CachedPersonalizedEntry = {
    key: profileKey,
    at: Date.now(),
    data,
  };
  memoryGridCache.set(profileKey, entry);
  try {
    window.sessionStorage.setItem(PERSONALIZED_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore sessionStorage quota failures
  }
}

function GridTile({
  game,
  span,
  eager = false,
  highFetch = false,
}: {
  game: { id: string; slug: string; title: string; thumb: string };
  span: number;
  eager?: boolean;
  highFetch?: boolean;
}) {
  return (
    <Link
      href={`/game/${game.slug}`}
      aria-label={`Play ${game.title}`}
      style={{ gridColumn: `span ${span}`, gridRow: `span ${span}` }}
      className="group relative overflow-hidden rounded-2xl bg-white/40 shadow-sm transition duration-200 hover:z-10 hover:-translate-y-1 hover:shadow-xl"
    >
      <Image
        src={game.thumb}
        alt={game.title}
        fill
        loading={eager ? "eager" : "lazy"}
        fetchPriority={highFetch ? "high" : undefined}
        sizes={`(max-width: 640px) ${span * 110}px, ${span * 117}px`}
        className="object-cover transition duration-300 group-hover:scale-110"
      />
      <span className="pointer-events-none absolute inset-0 flex items-end bg-linear-to-t from-black/80 via-black/10 to-transparent p-2 opacity-0 transition group-hover:opacity-100">
        <span
          className={`font-bold leading-tight text-white ${span > 1 ? "text-sm" : "text-[10px]"}`}
        >
          {game.title}
        </span>
      </span>
    </Link>
  );
}

export function HomeCatalogClient({ children }: { children: ReactNode }) {
  const searchParams = useSearchParams();
  const q = (searchParams.get("q") ?? "").trim();

  const [searchState, setSearchState] = useState<{
    query: string;
    results: SearchGame[];
  } | null>(null);

  const taste = useSyncExternalStore(
    subscribeActivity,
    getUserTasteProfile,
    getServerTasteSnapshot
  );

  const profileKey = useMemo(() => {
    if (!taste.hasPersonalization || !taste.topCategory) return "";
    return [
      taste.topCategory.toLowerCase(),
      taste.secondaryCategories.join(",").toLowerCase(),
      taste.topTags.join(",").toLowerCase(),
    ].join("|");
  }, [taste]);

  const [fetchedPersonalized, setFetchedPersonalized] = useState<{
    key: string;
    data: PersonalizedGridResponse;
  } | null>(null);

  const cachedPersonalized = profileKey
    ? readCachedPersonalizedGrid(profileKey)
    : null;

  const activePersonalized =
    cachedPersonalized ??
    (fetchedPersonalized?.key === profileKey ? fetchedPersonalized.data : null);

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

  useEffect(() => {
    if (q || !profileKey || !taste.topCategory) return;
    if (readCachedPersonalizedGrid(profileKey)) return;

    const controller = new AbortController();
    const params = new URLSearchParams({ category: taste.topCategory });
    if (taste.secondaryCategories.length > 0) {
      params.set("secondary", taste.secondaryCategories.join(","));
    }
    if (taste.topTags.length > 0) {
      params.set("tags", taste.topTags.join(","));
    }

    fetch(`/api/personalized?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? (res.json() as Promise<PersonalizedGridResponse>) : null))
      .then((data) => {
        if (!data || !Array.isArray(data.tiles) || data.tiles.length === 0) return;
        writeCachedPersonalizedGrid(profileKey, data);
        setFetchedPersonalized({ key: profileKey, data });
      })
      .catch(() => {
        // Keep default grid silently on abort or network failure
      });

    return () => controller.abort();
  }, [q, profileKey, taste.topCategory, taste.secondaryCategories, taste.topTags]);

  if (q) {
    const loading = searchState?.query !== q;
    const results = loading ? [] : searchState.results;

    return (
      <>
        <div className="col-[2/-1] flex min-h-(--cell) flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/95 px-4 py-3 text-sm shadow-sm">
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
          const span = results.length > 6 ? GRID_SPANS[i % GRID_SPANS.length] : 1;
          return (
            <GridTile
              key={game.id}
              game={game}
              span={span}
              eager={i < 6}
            />
          );
        })}
      </>
    );
  }

  if (activePersonalized && activePersonalized.tiles.length > 0) {
    return (
      <>
        {activePersonalized.tiles.map((game, i) => (
          <GridTile
            key={game.id}
            game={game}
            span={game.span}
            eager={i < 12}
            highFetch={i < 3}
          />
        ))}
      </>
    );
  }

  return <>{children}</>;
}
