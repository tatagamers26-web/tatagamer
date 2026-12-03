"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Image from "next/image";
import {
  saveRecentGame,
  startPlaySession,
  updatePlaySessionDuration,
} from "@/utils/storage";
import { useI18n } from "@/components/i18n/LanguageProvider";

export interface GameContainerProps {
  id?: string;
  slug?: string;
  url: string;
  title: string;
  thumb?: string;
  category?: string;
  tags?: string;
  className?: string;
}

const BLOCKED_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  " ",
  "Spacebar",
  "Tab",
]);

/**
 * GameContainer Component
 *
 * Poki-grade interactive HTML5 game container:
 * - Keyboard Event Isolation: Blocks default browser window scrolling when Arrow keys, Space, or Tab are pressed.
 * - Strict Iframe Sandboxing & Feature Policy Permissions.
 * - HTML5 Fullscreen API with cross-browser compatibility and floating action button.
 * - Responsive 16:9 aspect ratio (`aspect-video`) adapting seamlessly to mobile and desktop.
 * - Lightweight loading state and skeleton spinner until the iframe loads.
 */
export function GameContainer({
  id,
  slug,
  url,
  title,
  thumb,
  category,
  tags,
  className = "",
}: GameContainerProps) {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isHoveredOrFocused, setIsHoveredOrFocused] = useState<boolean>(false);

  // Automatically record this game in Recently Played and 7-day activity tracker
  useEffect(() => {
    if (!id || !slug) return;

    saveRecentGame({
      id,
      title,
      slug,
      thumbnail: thumb || "",
      category,
    });

    const sessionId = startPlaySession({ id, category, tags });
    if (!sessionId) return;

    let accumulatedMs = 0;
    let visibleSince: number | null =
      document.visibilityState === "visible" ? Date.now() : null;

    const flushDuration = () => {
      const now = Date.now();
      if (visibleSince !== null) {
        accumulatedMs += Math.max(0, now - visibleSince);
        visibleSince = document.visibilityState === "visible" ? now : null;
      }
      const sec = Math.floor(accumulatedMs / 1000);
      if (sec > 0) {
        updatePlaySessionDuration(sessionId, sec);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        if (visibleSince === null) visibleSince = Date.now();
      } else {
        flushDuration();
      }
    };

    const intervalId = window.setInterval(flushDuration, 15_000);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", flushDuration);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", flushDuration);
      flushDuration();
    };
  }, [id, slug, title, thumb, category, tags]);

  // Sync fullscreen state with native browser events
  useEffect(() => {
    const handleFullscreenChange = () => {
      const activeFsElement =
        document.fullscreenElement ||
        (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement;
      setIsFullscreen(Boolean(activeFsElement && containerRef.current && activeFsElement === containerRef.current));
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
    };
  }, []);

  // Keyboard Event Isolation: Prevent window scrolling during game interaction
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // If the user is currently interacting with or hovering over the game container
      if (!isHoveredOrFocused && !isFullscreen) return;

      if (BLOCKED_KEYS.has(e.key)) {
        // Prevent browser scrolling while allowing game iframe to process key
        e.preventDefault();
      }
    };

    window.addEventListener("keydown", handleKeyDown, { passive: false });
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isHoveredOrFocused, isFullscreen]);

  // Fullscreen toggle handler with cross-browser fallback
  const toggleFullscreen = useCallback(async () => {
    const container = containerRef.current;
    if (!container) return;

    try {
      if (!isFullscreen) {
        if (container.requestFullscreen) {
          await container.requestFullscreen();
        } else {
          const webkitContainer = container as unknown as {
            webkitRequestFullscreen?: () => Promise<void>;
          };
          if (webkitContainer.webkitRequestFullscreen) {
            await webkitContainer.webkitRequestFullscreen();
          }
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else {
          const webkitDoc = document as unknown as {
            webkitExitFullscreen?: () => Promise<void>;
          };
          if (webkitDoc.webkitExitFullscreen) {
            await webkitDoc.webkitExitFullscreen();
          }
        }
      }
    } catch (err) {
      console.warn("[GameContainer] Fullscreen request error:", err);
    }
  }, [isFullscreen]);

  const handleIframeLoad = () => {
    setIsLoading(false);
  };

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onMouseEnter={() => setIsHoveredOrFocused(true)}
      onMouseLeave={() => setIsHoveredOrFocused(false)}
      onFocus={() => setIsHoveredOrFocused(true)}
      onBlur={() => setIsHoveredOrFocused(false)}
      className={`group relative w-full overflow-hidden bg-slate-950 outline-none transition-all duration-300 ${
        isFullscreen
          ? "fixed inset-0 z-999999 h-screen w-screen rounded-none"
          : "aspect-video max-h-[85vh] rounded-3xl shadow-[0_8px_24px_rgba(6,55,59,0.18)]"
      } ${className}`}
      aria-label={`Interactive player for ${title}`}
    >
      {/* Loading Skeleton / Spinner */}
      {isLoading && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-900/95 text-white backdrop-blur-sm transition-opacity duration-300">
          {thumb && (
            <div className="relative mb-4 h-20 w-20 overflow-hidden rounded-2xl border-2 border-white/20 shadow-xl sm:h-24 sm:w-24">
              <Image
                src={thumb}
                alt={title}
                fill
                sizes="96px"
                className="object-cover opacity-80"
                loading="eager"
              />
            </div>
          )}

          {/* Minimalist Spinner */}
          <div className="flex items-center gap-3">
            <div className="h-6 w-6 animate-spin rounded-full border-3 border-teal-400 border-t-transparent" />
            <span className="text-sm font-semibold tracking-wide text-zinc-200">
              {t.loadingGame} {title}
            </span>
          </div>

          <p className="mt-2 text-xs text-zinc-400">Powered by TataGamer</p>
        </div>
      )}

      {/* HTML5 Game Iframe */}
      <iframe
        ref={iframeRef}
        src={url}
        title={title}
        onLoad={handleIframeLoad}
        allow="autoplay; fullscreen; pointer-lock"
        sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms"
        className="h-full w-full border-0 bg-black"
      />

      {/* Floating Action Controls */}
      <div className="pointer-events-none absolute bottom-3 right-3 z-30 flex items-center gap-2">
        {/* Fullscreen Toggle Button */}
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? t.exitFullscreen : t.fullscreen}
          className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-slate-900/80 px-3.5 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition-all duration-200 hover:scale-105 hover:bg-slate-900 hover:text-teal-400 active:scale-95"
        >
          {isFullscreen ? (
            <>
              {/* Compress Icon */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 14h6v6" />
                <path d="M20 10h-6V4" />
                <path d="M14 10l7-7" />
                <path d="M3 21l7-7" />
              </svg>
              <span className="hidden sm:inline">{t.exitFullscreen}</span>
            </>
          ) : (
            <>
              {/* Expand Icon */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M15 3h6v6" />
                <path d="M9 21H3v-6" />
                <path d="M21 3l-7 7" />
                <path d="M3 21l7-7" />
              </svg>
              <span className="hidden sm:inline">{t.fullscreen}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
export default GameContainer;
