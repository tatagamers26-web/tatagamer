"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Game } from "@/lib/games";
import { GameCard } from "@/components/GameCard";
import { TransText } from "@/components/i18n/Trans";

export interface BlogGameSliderProps {
  games: Game[];
  title: string;
  subtitle?: string;
  href?: string;
  badge?: string;
  variant?: "sky" | "teal";
}

export function BlogGameSlider({
  games,
  title,
  subtitle,
  href = "/",
  badge = "Play Instantly",
  variant = "sky",
}: BlogGameSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    scrollLeft: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(games.length > 4);
  const [isDragging, setIsDragging] = useState(false);

  const updateScrollButtons = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(maxScroll - el.scrollLeft > 4);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    updateScrollButtons();

    const ro = new ResizeObserver(() => updateScrollButtons());
    ro.observe(el);
    return () => ro.disconnect();
  }, [updateScrollButtons, games.length]);

  const scrollByStep = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(240, Math.round(el.clientWidth * 0.78));
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const el = trackRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state.active) return;
    const el = trackRef.current;
    if (!el) return;
    const delta = e.clientX - state.startX;
    if (Math.abs(delta) > 6 && !state.moved) {
      state.moved = true;
      setIsDragging(true);
    }
    if (state.moved) {
      el.scrollLeft = state.scrollLeft - delta;
    }
  };

  const endDrag = () => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setIsDragging(false);
    window.setTimeout(() => {
      dragStateRef.current.moved = false;
    }, 0);
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragStateRef.current.moved) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  if (!games.length) return null;

  const isTeal = variant === "teal";
  const containerStyles = isTeal
    ? "border-teal-100 bg-teal-50/70"
    : "border-sky-100 bg-sky-50/75";
  const badgeStyles = isTeal
    ? "bg-teal-600/10 text-teal-800"
    : "bg-[#009cff]/10 text-[#009cff]";
  const linkStyles = isTeal ? "text-teal-700" : "text-[#009cff]";
  const buttonColor = isTeal ? "text-teal-700" : "text-[#009cff]";

  return (
    <aside
      aria-label={title}
      data-no-translate
      className={`my-8 w-full rounded-3xl border p-4 sm:p-6 ${containerStyles}`}
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span
            className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider ${badgeStyles}`}
          >
            <TransText text={badge} />
          </span>
          <h3 className="mt-1.5 text-lg sm:text-xl font-black text-[#06373b] leading-snug">
            <TransText text={title} />
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-xs sm:text-sm font-medium text-zinc-600">
              <TransText text={subtitle} />
            </p>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href={href}
            className={`text-xs font-extrabold hover:underline ${linkStyles}`}
          >
            <TransText text="Browse all" /> &rarr;
          </Link>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollByStep(-1)}
              disabled={!canScrollLeft}
              aria-label={`Previous ${title}`}
              className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white ${buttonColor} shadow-xs border border-black/5 transition-all duration-150 hover:scale-105 active:scale-95 disabled:cursor-default disabled:opacity-40 disabled:hover:scale-100`}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.6}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => scrollByStep(1)}
              disabled={!canScrollRight}
              aria-label={`Next ${title}`}
              className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white ${buttonColor} shadow-xs border border-black/5 transition-all duration-150 hover:scale-105 active:scale-95 disabled:cursor-default disabled:opacity-40 disabled:hover:scale-100`}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.6}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div
        ref={trackRef}
        onScroll={updateScrollButtons}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={endDrag}
        onClickCapture={handleClickCapture}
        className={`flex gap-3 sm:gap-3.5 overflow-x-auto py-1.5 -my-1.5 px-0.5 [-ms-overflow-style:none] scrollbar-none [&::-webkit-scrollbar]:hidden ${
          isDragging ? "cursor-grabbing select-none" : "scroll-smooth"
        }`}
      >
        {games.map((g) => (
          <div key={g.id} className="shrink-0 w-31 sm:w-35 md:w-37 flex flex-col">
            <GameCard
              id={g.id}
              title={g.title}
              slug={g.slug}
              thumbnail={g.thumb}
              category={g.category}
              className="w-full"
            />
            <Link
              href={`/game/${g.slug}`}
              className="mt-1.5 truncate px-0.5 text-xs font-bold text-[#06373b] hover:text-[#009cff] transition-colors"
            >
              {g.title}
            </Link>
          </div>
        ))}
      </div>
    </aside>
  );
}
