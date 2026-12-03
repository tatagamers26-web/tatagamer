"use client";

import { useSyncExternalStore, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { getRecentGames, subscribeRecent, type RecentGame } from "@/utils/storage";
import { useI18n } from "@/components/i18n/LanguageProvider";

const emptyRecentGames: RecentGame[] = [];
const getServerRecentSnapshot = () => emptyRecentGames;

/**
 * RecentlyPlayed Component
 *
 * Poki-style swipeable/scrollable carousel row displayed near the top of the homepage
 * when the player has game history in localStorage.
 *
 * Implemented using `useSyncExternalStore` for 100% hydration-safe client rendering:
 * - Server snapshot returns an empty array (no hydration mismatch)
 * - Client snapshot reads `tatagamer_recent` from localStorage (cached for referential equality)
 * - Seamlessly re-renders on cross-tab storage events and local save events
 */
export function RecentlyPlayed() {
  const { t } = useI18n();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const games = useSyncExternalStore(
    subscribeRecent,
    getRecentGames,
    getServerRecentSnapshot
  );

  // If no recent games exist, gracefully hide the section
  if (!games || games.length === 0) {
    return null;
  }

  const scroll = (direction: "left" | "right") => {
    if (!scrollContainerRef.current) return;
    const scrollAmount = direction === "left" ? -320 : 320;
    scrollContainerRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
  };

  return (
    <section
      aria-label="Recently Played Games"
      className="w-full rounded-3xl bg-white p-4 sm:p-6 shadow-sm"
    >
      {/* Header bar with controls */}
      <div className="mb-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* History / Clock Icon */}
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </div>
          <p className="text-sm sm:text-base font-bold text-teal-950">
            {t.recentlyPlayed}
          </p>
          <span className="rounded-full bg-teal-100 px-2 py-0.5 text-xs font-semibold text-teal-800">
            {games.length}
          </span>
        </div>

        {/* Carousel Scroll Navigation Buttons */}
        <div className="hidden sm:flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scroll("left")}
            aria-label={t.scrollLeft}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-teal-100 bg-white text-teal-800 shadow-sm transition hover:bg-teal-50 active:scale-95"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => scroll("right")}
            aria-label={t.scrollRight}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-teal-100 bg-white text-teal-800 shadow-sm transition hover:bg-teal-50 active:scale-95"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        </div>
      </div>

      {/* Horizontal Swipeable Carousel */}
      <div
        ref={scrollContainerRef}
        className="flex gap-3 overflow-x-auto pb-1.5 pt-1 scroll-smooth [-ms-overflow-style:none] scrollbar-none [&::-webkit-scrollbar]:hidden"
      >
        {games.map((game) => (
          <Link
            key={game.id}
            href={`/game/${game.slug}`}
            className="group relative shrink-0 w-28 sm:w-32 overflow-hidden rounded-xl bg-zinc-100 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
          >
            <div className="relative aspect-square w-full overflow-hidden bg-slate-900">
              <Image
                src={game.thumbnail}
                alt={game.title}
                width={128}
                height={128}
                loading="lazy"
                sizes="(max-width: 640px) 112px, 128px"
                className="h-full w-full object-cover transition duration-300 group-hover:scale-110"
              />
              {/* Play Badge */}
              <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 transition group-hover:opacity-100">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-teal-500 text-white shadow-md">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="ml-0.5 h-4 w-4 fill-current"
                    viewBox="0 0 24 24"
                  >
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
              </div>
            </div>

            {/* Title Bar */}
            <div className="bg-white p-2">
              <p className="truncate text-xs font-bold text-teal-950 group-hover:text-teal-600">
                {game.title}
              </p>
              {game.category && (
                <p className="truncate text-[10px] text-zinc-500">
                  {game.category}
                </p>
              )}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
export default RecentlyPlayed;
