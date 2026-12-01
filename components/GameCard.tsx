"use client";

import React, { useSyncExternalStore, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { isFavorite, toggleFavorite, subscribeFavorites } from "@/utils/storage";

export interface GameCardProps {
  id: string;
  title: string;
  slug: string;
  thumbnail: string;
  category?: string;
  priority?: boolean;
  span?: number;
  width?: number;
  height?: number;
  className?: string;
}

/**
 * GameCard Component
 *
 * Production-ready game card engineered for peak Core Web Vitals (zero CLS) & Poki micro-interactions:
 * - Lazy loaded below-the-fold images with `loading="lazy"`
 * - Explicit dimension bounds preventing Cumulative Layout Shift
 * - Smooth hover scale transition (`hover:scale-105 transition-transform duration-200`)
 * - Rounded modern aesthetic (`rounded-2xl`)
 * - One-click bookmark/favorite toggle with localStorage persistence via useSyncExternalStore
 */
const getServerFavSnapshot = () => false;

export function GameCard({
  id,
  title,
  slug,
  thumbnail,
  category,
  priority = false,
  span,
  width = 160,
  height = 160,
  className = "",
}: GameCardProps) {
  const getFavSnapshot = useCallback(() => isFavorite(id), [id]);
  const favorited = useSyncExternalStore(
    subscribeFavorites,
    getFavSnapshot,
    getServerFavSnapshot
  );

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(id);
  };

  const spanStyle = span
    ? { gridColumn: `span ${span}`, gridRow: `span ${span}` }
    : undefined;

  return (
    <Link
      href={`/game/${slug}`}
      style={spanStyle}
      aria-label={`Play ${title}`}
      className={`group relative block overflow-hidden rounded-2xl bg-white/40 shadow-sm transition-transform duration-200 hover:z-10 hover:scale-105 hover:shadow-xl ${className}`}
    >
      {/* Aspect-ratio clamped image wrapper to eliminate CLS */}
      <div className="relative h-full w-full aspect-square overflow-hidden bg-slate-800/10">
        <Image
          src={thumbnail}
          alt={title}
          width={width}
          height={height}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          sizes={span && span > 1 ? "(max-width: 640px) 200px, 320px" : "(max-width: 640px) 100px, 160px"}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
        />

        {/* Category Pill Tag (if provided) */}
        {category && (
          <span className="absolute top-2 left-2 z-10 rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-white backdrop-blur-sm opacity-90 transition-opacity group-hover:opacity-100">
            {category}
          </span>
        )}

        {/* Favorite Heart Button */}
        <button
          type="button"
          onClick={handleFavoriteClick}
          aria-label={favorited ? `Remove ${title} from favorites` : `Add ${title} to favorites`}
          className={`absolute top-2 right-2 z-20 flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-md transition-all duration-200 ${
            favorited
              ? "bg-rose-500 text-white scale-100 shadow-md"
              : "bg-black/40 text-white/80 opacity-0 group-hover:opacity-100 hover:bg-black/60 hover:text-white"
          }`}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5"
            fill={favorited ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
          </svg>
        </button>

        {/* Gradient Title Overlay on Hover */}
        <div className="pointer-events-none absolute inset-0 flex items-end bg-linear-to-t from-black/85 via-black/20 to-transparent p-2.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <div className="w-full truncate text-left">
            <p className={`font-bold leading-tight text-white drop-shadow-sm ${span && span > 1 ? "text-sm" : "text-xs"}`}>
              {title}
            </p>
            {category && (
              <p className="text-[10px] font-medium text-teal-300 truncate">
                {category}
              </p>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
export default GameCard;
