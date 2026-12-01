"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    adsbygoogle?: Record<string, unknown>[];
  }
}

type AdVariant =
  | "leaderboard"     // 728×90
  | "mobile-banner"   // 320×100
  | "medium-rect"     // 300×250
  | "large-rect"      // 336×280
  | "skyscraper"      // 160×600
  | "half-page";      // 300×600

const SIZES: Record<AdVariant, { w: number; h: number; label: string }> = {
  "leaderboard": { w: 728, h: 90, label: "728 × 90 — Leaderboard" },
  "mobile-banner": { w: 320, h: 100, label: "320 × 100 — Mobile Banner" },
  "medium-rect": { w: 300, h: 250, label: "300 × 250 — Medium Rectangle" },
  "large-rect": { w: 336, h: 280, label: "336 × 280 — Large Rectangle" },
  "skyscraper": { w: 160, h: 600, label: "160 × 600 — Wide Skyscraper" },
  "half-page": { w: 300, h: 600, label: "300 × 600 — Half Page" },
};

interface AdUnitProps {
  variant: AdVariant;
  /** Google AdSense Slot ID (from your AdSense Dashboard) */
  slotId?: string;
  /** When true the placeholder fills its parent container (use for grid rail slots). */
  fill?: boolean;
  className?: string;
}

export function AdUnit({ variant, slotId, fill = false, className = "" }: AdUnitProps) {
  const { w, h } = SIZES[variant];

  useEffect(() => {
    if (slotId && typeof window !== "undefined") {
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch (err) {
        console.error("AdSense error:", err);
      }
    }
  }, [slotId]);

  // If no slotId is provided yet (e.g. before AdSense approval), return null
  // to avoid showing dummy dashed placeholder boxes to Google reviewers.
  if (!slotId) {
    return null;
  }

  return (
    <div
      aria-label="Advertisement"
      className={`ad-unit flex overflow-hidden rounded-xl ${fill ? "w-full h-full shrink-0" : "shrink-0"} ${className}`}
      style={fill ? {} : { width: w, height: h, maxWidth: "100%" }}
    >
      <ins
        className="adsbygoogle"
        style={{ display: "block", width: fill ? "100%" : w, height: fill ? "100%" : h }}
        data-ad-client="ca-pub-5036627158328757"
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}

/**
 * Responsive horizontal banner.
 * Shows 728×90 leaderboard on md+ screens and 320×100 mobile banner on phones.
 */
export function AdLeaderboard({ slotId, className = "" }: { slotId?: string; className?: string }) {
  if (!slotId) {
    return null;
  }

  return (
    <div className={`flex justify-center w-full ${className}`}>
      <AdUnit variant="leaderboard" slotId={slotId} className="hidden md:flex" />
      <AdUnit variant="mobile-banner" slotId={slotId} className="flex md:hidden" />
    </div>
  );
}
