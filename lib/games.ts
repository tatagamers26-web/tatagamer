export type Game = {
  id: string;
  slug: string;
  title: string;
  description: string;
  instructions: string;
  url: string;
  category: string;
  tags: string;
  thumb: string;
  width: string;
  height: string;
  createdAt: string;
  updatedAt: string;
};

// Most-played catalog (10,001 games by default). Safe for server RAM and performance.
// Configure via GAMES_AMOUNT env var if needed.
const AMOUNT = process.env.GAMES_AMOUNT || "10000";
const FEED =
  `https://rss.gamemonetize.com/rssfeed.php?format=json&category=All&type=html5&popularity=mostplayed&company=All&amount=${AMOUNT}`;
const TTL = 60 * 60 * 1000;
const DEFAULT_TIMESTAMP = "2026-12-01T00:00:00.000Z";

/** Build a canonical URL-safe slug for a category name. */
export function categorySlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/^\./g, "")         // ".IO" → "IO"
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Convert a URL slug back to the category name stored in the feed.
 *  "2-player" → "2 Player", "io" → ".IO", etc. */
export function slugToCategory(slug: string, categories: string[]): string | undefined {
  const normalized = slug.toLowerCase().replace(/-/g, " ");
  return categories.find(
    (c) =>
      c.toLowerCase() === normalized ||
      c.toLowerCase().replace(/^\./, "") === normalized ||   // ".IO" → "io"
      c.toLowerCase().replace(/\s+/g, "-") === slug.toLowerCase()
  );
}

/** URL-safe slug from a game title. Falls back to the id when a title has no
 *  usable characters (a few feed titles are pure punctuation or CJK). */
export function slugify(title: string, id: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/g, "");
  return base || `game-${id}`;
}

// Feed titles arrive HTML-escaped ("Tom &amp; Jerry Run"). JSX renders text
// literally, so decode once here rather than at every render site.
const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'", "#34": '"',
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code: string) => {
    const named = ENTITIES[code.toLowerCase()];
    if (named) return named;
    if (code[0] === "#") {
      const n = code[1]?.toLowerCase() === "x"
        ? parseInt(code.slice(2), 16)
        : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : match;
    }
    return match;
  });
}

function parseIsoTimestamp(raw: unknown): string | null {
  if (typeof raw !== "string" && typeof raw !== "number") return null;
  const val = String(raw).trim();
  if (!val) return null;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

/**
 * Orders matches so obvious title hits beat tag-only hits. Without this,
 * searching "subway" surfaced "Bike Race Rush" above "Subway Surfers" because
 * both match on tags. Array#sort is stable, so the feed's most-played order is
 * preserved inside each band.
 */
export function searchGames(games: Game[], query: string): Game[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const band = (g: Game) => {
    const title = g.title.toLowerCase();
    if (title === q) return 0;
    if (title.startsWith(q)) return 1;
    if (title.includes(q)) return 2;
    return 3;
  };
  return games
    .filter((g) => `${g.title} ${g.tags}`.toLowerCase().includes(q))
    .map((g) => ({ g, b: band(g) }))
    .sort((a, b) => a.b - b.b)
    .map(({ g }) => g);
}

// Feed is an external trust boundary: validate shape, drop entries without a
// usable id/https url/https thumb, coerce the rest to strings.
export function normalize(raw: unknown, fallbackTimestamp = DEFAULT_TIMESTAMP): Game[] {
  if (!Array.isArray(raw)) throw new Error("Feed returned non-array");
  const games: Game[] = [];
  const taken = new Set<string>();
  for (const r of raw as Record<string, unknown>[]) {
    const id = String(r?.id ?? "").trim();
    const url = String(r?.url ?? "");
    const thumb = String(r?.thumb ?? "");
    if (!id || !url.startsWith("https://") || !thumb.startsWith("https://")) continue;
    const title = decodeEntities(String(r.title ?? "").trim()) || "Untitled";
    // Titles repeat across the catalogue, so disambiguate with the id.
    let slug = slugify(title, id);
    if (taken.has(slug)) slug = `${slug}-${id}`;
    taken.add(slug);

    const createdAt =
      parseIsoTimestamp(r.createdAt ?? r.created_at ?? r.date ?? r.pubDate) ??
      fallbackTimestamp;
    const updatedAt =
      parseIsoTimestamp(r.updatedAt ?? r.updated_at ?? r.modified ?? r.date ?? r.pubDate) ??
      createdAt;

    games.push({
      id,
      slug,
      title,
      description: decodeEntities(String(r.description ?? "")),
      instructions: decodeEntities(String(r.instructions ?? "")),
      url,
      category: String(r.category ?? "").trim() || "Other",
      tags: String(r.tags ?? ""),
      thumb,
      width: String(r.width ?? "800"),
      height: String(r.height ?? "600"),
      createdAt,
      updatedAt,
    });
  }
  if (games.length === 0) throw new Error("Feed empty after validation");
  return games;
}

type KnownRecord = {
  sig: string;
  createdAt: string;
  updatedAt: string;
};

let cache: { games: Game[]; at: number; syncedAt: string } | null = null;
let inflight: Promise<Game[]> | null = null;
const knownGames = new Map<string, KnownRecord>();

function gameSignature(g: Game): string {
  return `${g.title}|${g.description}|${g.instructions}|${g.url}|${g.thumb}|${g.category}`;
}

async function notifyIndexNow(urls: string[]): Promise<void> {
  if (!process.env.INDEXNOW_KEY || urls.length === 0) return;
  try {
    const { submitIndexNow } = await import("./indexnow");
    await submitIndexNow(urls);
  } catch {
    // Non-blocking best-effort indexing ping
  }
}

async function fetchFeedWithRetry(url: string, attempts = 3): Promise<Response> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      if (res.ok) return res;
      lastError = new Error(`Feed failed: ${res.status}`);
    } catch (err) {
      lastError = err;
    }
    if (i < attempts - 1) {
      await new Promise((r) => setTimeout(r, 750 * (i + 1)));
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Feed failed");
}

async function fetchGames(): Promise<Game[]> {
  // Do not pass `cache: "no-store"` so Next.js ISR static caching works cleanly;
  // catalog freshness is managed by module-level TTL + route `revalidate = 3600`.
  const feedResponse = await fetchFeedWithRetry(FEED);
  const syncIso = new Date().toISOString();
  const parsed = normalize(await feedResponse.json(), syncIso);

  const hadPrevious = knownGames.size > 0;
  const changedUrls: string[] = [];
  const touchedCategories = new Set<string>();

  const enriched = parsed.map((g) => {
    const sig = gameSignature(g);
    const prev = knownGames.get(g.id);
    if (!prev) {
      knownGames.set(g.id, { sig, createdAt: g.createdAt, updatedAt: g.updatedAt });
      if (hadPrevious) {
        changedUrls.push(`/game/${g.slug}`);
        touchedCategories.add(`/category/${categorySlug(g.category)}`);
      }
      return g;
    }

    if (prev.sig === sig) {
      return { ...g, createdAt: prev.createdAt, updatedAt: prev.updatedAt };
    }

    const updatedAt = syncIso;
    knownGames.set(g.id, { sig, createdAt: prev.createdAt, updatedAt });
    changedUrls.push(`/game/${g.slug}`);
    touchedCategories.add(`/category/${categorySlug(g.category)}`);
    return { ...g, createdAt: prev.createdAt, updatedAt };
  });

  cache = { games: enriched, at: Date.now(), syncedAt: syncIso };

  if (hadPrevious && changedUrls.length > 0) {
    void notifyIndexNow(["/", ...touchedCategories, ...changedUrls]);
  }

  return enriched;
}

export function getGames(): Promise<Game[]> {
  if (cache && Date.now() - cache.at < TTL) return Promise.resolve(cache.games);
  if (!inflight) {
    inflight = fetchGames()
      .catch((err) => {
        if (cache) return cache.games; // stale beats broken
        throw err;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export async function getGame(id: string): Promise<Game | undefined> {
  return (await getGames()).find((g) => g.id === id);
}

export async function getGameBySlug(slug: string): Promise<Game | undefined> {
  return (await getGames()).find((g) => g.slug === slug);
}

export async function getCategories(): Promise<string[]> {
  return [...new Set((await getGames()).map((g) => g.category))].sort();
}

export async function getCategoryCounts(gamesList?: Game[]): Promise<Record<string, number>> {
  const games = gamesList ?? (await getGames());
  const counts: Record<string, number> = {};
  for (const g of games) {
    counts[g.category] = (counts[g.category] ?? 0) + 1;
  }
  return counts;
}

export function getCatalogLastModified(games: Game[]): string {
  if (cache?.syncedAt) return cache.syncedAt;
  let latest = DEFAULT_TIMESTAMP;
  for (const g of games) {
    if (g.updatedAt > latest) latest = g.updatedAt;
  }
  return latest;
}
