"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useI18n } from "@/components/i18n/LanguageProvider";

export interface SliderGameItem {
  id: string;
  slug: string;
  title: string;
  thumb: string;
  category?: string;
}

export type SliderThemeKey = "popular" | "new" | "together";

export interface SliderSectionData {
  id: string;
  title: string;
  href: string;
  theme: SliderThemeKey;
  games: SliderGameItem[];
}

interface ThemePalette {
  bg: string;
  facetPrimary: string;
  facetSecondary: string;
  facetHighlight: string;
}

const THEME_PALETTES: Record<SliderThemeKey, ThemePalette> = {
  popular: {
    bg: "#FFE042",
    facetPrimary: "#FFD11A",
    facetSecondary: "#FFC700",
    facetHighlight: "#FFE96E",
  },
  new: {
    bg: "#F3C1F5",
    facetPrimary: "#E7A4EA",
    facetSecondary: "#DC8CE0",
    facetHighlight: "#F8D7FA",
  },
  together: {
    bg: "#FFCAD2",
    facetPrimary: "#FFB2BE",
    facetSecondary: "#FF9EAD",
    facetHighlight: "#FFDEE3",
  },
};

function SectionIcon({ theme }: { theme: SliderThemeKey }) {
  if (theme === "popular") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5 sm:h-6 sm:w-6 shrink-0 text-[#002B50]"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 2.75c.6 3.1-1.35 5.15-2.6 6.4-.85.85-1.4 1.85-1.4 3.1a4 4 0 0 0 8 0c0-1.65-.85-3.1-2-4.25 2.75.75 5 3.35 5 6.5a7 7 0 1 1-14 0c0-3.35 2.05-6.6 5.2-9.55.6-.55 1.25-1.35 1.8-2.2Z" />
        <path d="M12 18.25a2.25 2.25 0 0 1-2.25-2.25c0-1.25.95-2.2 2.25-3.25 1.3 1.05 2.25 2 2.25 3.25A2.25 2.25 0 0 1 12 18.25Z" />
      </svg>
    );
  }

  if (theme === "new") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5 sm:h-6 sm:w-6 shrink-0 text-[#002B50]"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M10.5 3.5 12.2 8.3l4.8 1.7-4.8 1.7-1.7 4.8-1.7-4.8-4.8-1.7 4.8-1.7 1.7-4.8Z" />
        <path d="M18.5 13.5l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9.9-2.6Z" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5 sm:h-6 sm:w-6 shrink-0 text-[#002B50]"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.1}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="9" cy="9" r="4" />
      <path d="M3.5 19.5a5.5 5.5 0 0 1 11 0" />
      <circle cx="16.5" cy="10.5" r="3.25" />
      <path d="M16 15.6a4.75 4.75 0 0 1 4.5 3.9" />
    </svg>
  );
}

function FacetedBackdrop({ palette }: { palette: ThemePalette }) {
  return (
    <svg
      viewBox="0 0 1440 280"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
    >
      <polygon points="0,280 220,165 360,280" fill={palette.facetPrimary} opacity="0.55" />
      <polygon points="220,165 440,210 360,280" fill={palette.facetHighlight} opacity="0.5" />
      <polygon points="560,280 720,150 860,280" fill={palette.facetPrimary} opacity="0.65" />
      <polygon points="720,150 930,195 860,280" fill={palette.facetSecondary} opacity="0.45" />
      <polygon points="620,190 720,150 760,245" fill={palette.facetHighlight} opacity="0.4" />
      <polygon points="1040,280 1240,120 1440,255 1440,280" fill={palette.facetPrimary} opacity="0.6" />
      <polygon points="1180,0 1440,0 1440,145" fill={palette.facetHighlight} opacity="0.45" />
      <polygon points="90,0 260,0 165,95" fill={palette.facetHighlight} opacity="0.35" />
    </svg>
  );
}

function SliderRow({ section }: { section: SliderSectionData }) {
  const { t } = useI18n();
  const trackRef = useRef<HTMLDivElement>(null);

  const localizedTitle =
    section.theme === "popular"
      ? t.popularGames
      : section.theme === "new"
        ? t.newGames
        : section.theme === "together"
          ? t.playTogether
          : section.title;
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
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  const palette = THEME_PALETTES[section.theme];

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
  }, [updateScrollButtons, section.games.length]);

  const scrollByStep = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.78));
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
    // Reset `moved` after click event phase completes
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

  if (section.games.length === 0) return null;

  return (
    <section
      aria-labelledby={`slider-heading-${section.id}`}
      style={{ backgroundColor: palette.bg }}
      className="relative w-full overflow-hidden py-5 sm:py-7"
    >
      <FacetedBackdrop palette={palette} />

      <div className="relative z-10 mx-auto w-full max-w-[1854px] px-3 sm:px-5">
        {/* Header Bar */}
        <div className="mb-3.5 sm:mb-4 flex items-center justify-between gap-3">
          <Link
            href={section.href}
            id={`slider-heading-${section.id}`}
            className="group inline-flex items-center gap-2 text-[#002B50] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002B50] rounded-lg"
          >
            <SectionIcon theme={section.theme} />
            <h2 className="text-[18px] sm:text-[22px] font-extrabold tracking-[-0.02em] leading-tight">
              {localizedTitle}
            </h2>
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-[#002B50]/80 transition-transform duration-200 group-hover:translate-x-0.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          </Link>

          {/* Circular Slider Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollByStep(-1)}
              disabled={!canScrollLeft}
              aria-label={`Previous ${section.title}`}
              className="flex h-8 w-8 sm:h-9 sm:w-9 cursor-pointer items-center justify-center rounded-full bg-white text-[#009CFF] shadow-[0_3px_10px_rgba(0,43,80,0.14)] transition-all duration-150 hover:scale-105 hover:shadow-[0_5px_14px_rgba(0,43,80,0.2)] active:scale-95 disabled:cursor-default disabled:opacity-45 disabled:hover:scale-100"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4 sm:h-4.5 sm:w-4.5"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.8}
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
              aria-label={`Next ${section.title}`}
              className="flex h-8 w-8 sm:h-9 sm:w-9 cursor-pointer items-center justify-center rounded-full bg-white text-[#009CFF] shadow-[0_3px_10px_rgba(0,43,80,0.14)] transition-all duration-150 hover:scale-105 hover:shadow-[0_5px_14px_rgba(0,43,80,0.2)] active:scale-95 disabled:cursor-default disabled:opacity-45 disabled:hover:scale-100"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4 sm:h-4.5 sm:w-4.5"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>
        </div>

        {/* Horizontal Slider Track */}
        <div
          ref={trackRef}
          onScroll={updateScrollButtons}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={endDrag}
          onClickCapture={handleClickCapture}
          className={`flex gap-3 sm:gap-4 overflow-x-auto py-2 -my-2 px-0.5 [-ms-overflow-style:none] scrollbar-none [&::-webkit-scrollbar]:hidden ${
            isDragging ? "cursor-grabbing select-none" : "scroll-smooth"
          }`}
        >
          {section.games.map((game) => (
            <Link
              key={game.id}
              href={`/game/${game.slug}`}
              draggable={false}
              aria-label={`Play ${game.title}`}
              className="group relative shrink-0 w-31 sm:w-36 md:w-38.5 lg:w-40.5 aspect-square overflow-hidden rounded-2xl sm:rounded-[18px] bg-white/50 shadow-[0_6px_14px_rgba(0,43,80,0.16)] transition-all duration-200 hover:z-10 hover:-translate-y-1 hover:scale-[1.03] hover:shadow-[0_12px_22px_rgba(0,43,80,0.25)]"
            >
              <Image
                src={game.thumb}
                alt={game.title}
                fill
                loading="lazy"
                draggable={false}
                sizes="(max-width: 640px) 124px, (max-width: 1024px) 154px, 162px"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="pointer-events-none absolute inset-0 flex items-end bg-linear-to-t from-black/80 via-black/15 to-transparent p-2.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                <span className="w-full truncate text-left text-xs font-bold leading-tight text-white drop-shadow-sm">
                  {game.title}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function GameSliderSections({ sections }: { sections: SliderSectionData[] }) {
  if (!sections || sections.length === 0) return null;

  return (
    <div className="flex w-full flex-col">
      {sections.map((section) => (
        <SliderRow key={section.id} section={section} />
      ))}
    </div>
  );
}

export default GameSliderSections;
