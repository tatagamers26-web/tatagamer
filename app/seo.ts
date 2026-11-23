export const SITE_NAME = "TataGamer";
export const SITE_TAGLINE = "Free online games on tata games-play now!";

/**
 * Absolute site origin, used for canonical URLs, sitemap and structured data.
 * Defaults to https://tatagamer.com for production indexing and SEO.
 */
export function siteUrl(): string {
  let raw = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://tatagamer.com").trim();
  if (!raw || (raw.includes("localhost") && process.env.NODE_ENV === "production")) {
    raw = "https://tatagamer.com";
  }
  if (!raw) {
    raw = "https://tatagamer.com";
  }
  if (!/^https?:\/\//i.test(raw)) {
    raw = `https://${raw}`;
  }
  try {
    const url = new URL(raw);
    return url.origin;
  } catch {
    return "https://tatagamer.com";
  }
}

export function isAllowCrawl(): boolean {
  const raw = (process.env.NEXT_PUBLIC_ALLOW_CRAWL ?? "true").toString().trim().toLowerCase();
  if (["false", "0", "no", "off"].includes(raw)) {
    return false;
  }
  return true;
}

export const CAT_ICON: Record<string, string> = {
  ".IO": "globe",
  "2 Player": "users3",
  "3D": "cube",
  Action: "bolt",
  Adventure: "compass",
  Arcade: "joystick",
  Bejeweled: "diamond",
  Boys: "person",
  Clicker: "pointer",
  Cooking: "pot",
  Fighting: "fist",
  Girls: "dress",
  Hypercasual: "sparkle",
  Multiplayer: "users4",
  Puzzles: "puzzle",
  Racing: "car",
  Shooting: "target",
  Soccer: "ball",
  Sports: "trophy",
  Stickman: "run",
  Other: "dice",
};
