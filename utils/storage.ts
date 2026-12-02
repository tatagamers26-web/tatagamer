/**
 * TataGamer Player Retention & LocalStorage Utility
 *
 * Manages player state across sessions:
 * - "tatagamer_recent": Array of up to 10 unique recently played games.
 * - "tatagamer_favorites": Array of favorited game IDs.
 * - "tatagamer_activity_7d": Rolling 7-day play activity log for grid personalization.
 *
 * SSR-safe: All direct localStorage access guards against `window === "undefined"`.
 * React-friendly: Dispatches custom events for instantaneous single-page updates
 * and supports `useSyncExternalStore` for flicker-free, hydration-safe reactive subscriptions.
 */

export interface RecentGame {
  id: string;
  title: string;
  slug: string;
  thumbnail: string;
  category?: string;
  playedAt?: number;
}

export interface PlayActivityEvent {
  id: string;
  gameId: string;
  category: string;
  tags: string[];
  startedAt: number;
  durationSec: number;
}

export interface CategoryTasteScore {
  category: string;
  score: number;
  plays: number;
  durationSec: number;
  uniqueGames: number;
  lastPlayedAt: number;
}

export interface UserTasteProfile {
  hasPersonalization: boolean;
  topCategory: string | null;
  secondaryCategories: string[];
  topTags: string[];
  totalPlays: number;
  totalDurationSec: number;
  breakdown: CategoryTasteScore[];
}

const STORAGE_KEY_RECENT = "tatagamer_recent";
const STORAGE_KEY_FAVORITES = "tatagamer_favorites";
const STORAGE_KEY_ACTIVITY = "tatagamer_activity_7d";
const MAX_RECENT_GAMES = 10;
const MAX_ACTIVITY_EVENTS = 250;
const MAX_SESSION_DURATION_SEC = 1800; // Cap single-session weight at 30 mins
const DAY_MS = 24 * 60 * 60 * 1000;
export const ACTIVITY_WINDOW_MS = 7 * DAY_MS;

const EMPTY_RECENT: RecentGame[] = [];
const EMPTY_FAVORITES: string[] = [];
const EMPTY_ACTIVITY: PlayActivityEvent[] = [];
const EMPTY_TASTE: UserTasteProfile = {
  hasPersonalization: false,
  topCategory: null,
  secondaryCategories: [],
  topTags: [],
  totalPlays: 0,
  totalDurationSec: 0,
  breakdown: [],
};

let cachedRecentRaw: string | null = null;
let cachedRecentGames: RecentGame[] = EMPTY_RECENT;

let cachedFavoritesRaw: string | null = null;
let cachedFavorites: string[] = EMPTY_FAVORITES;

let cachedActivityRaw: string | null = null;
let cachedActivity: PlayActivityEvent[] = EMPTY_ACTIVITY;

let cachedTasteKey: string | null = null;
let cachedTasteProfile: UserTasteProfile = EMPTY_TASTE;

// Custom event names for real-time same-window updates
export const EVENT_RECENT_UPDATED = "tatagamer_recent_updated";
export const EVENT_FAVORITES_UPDATED = "tatagamer_favorites_updated";
export const EVENT_ACTIVITY_UPDATED = "tatagamer_activity_updated";

/**
 * Check if running in a browser environment with localStorage available.
 */
function isClient(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

/**
 * Dispatch an event to notify reactive hooks of storage mutations.
 */
function notifyChange(eventName: string) {
  if (isClient()) {
    window.dispatchEvent(new Event(eventName));
  }
}

/**
 * Retrieve the list of recently played games.
 * Caches the snapshot reference to guarantee referential equality across renders
 * for React's useSyncExternalStore (prevents infinite re-render loops).
 */
export function getRecentGames(): RecentGame[] {
  if (!isClient()) return EMPTY_RECENT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_RECENT);
    if (raw === cachedRecentRaw) {
      return cachedRecentGames;
    }
    cachedRecentRaw = raw;
    if (!raw) {
      cachedRecentGames = EMPTY_RECENT;
      return cachedRecentGames;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      cachedRecentGames = parsed.slice(0, MAX_RECENT_GAMES);
      return cachedRecentGames;
    }
    cachedRecentGames = EMPTY_RECENT;
    return cachedRecentGames;
  } catch (error) {
    console.warn("[storage] Failed to parse recent games from localStorage:", error);
    cachedRecentGames = EMPTY_RECENT;
    return cachedRecentGames;
  }
}

/**
 * Save a game to the "Recently Played" list.
 * Deduplicates by ID, places the newest game at index 0, and limits to 10 games.
 */
export function saveRecentGame(game: {
  id: string;
  title: string;
  slug: string;
  thumbnail: string;
  category?: string;
}): void {
  if (!isClient() || !game || !game.id) return;
  try {
    const existing = getRecentGames();
    // Filter out previous entry if already exists (deduplication)
    const filtered = existing.filter((item) => item.id !== game.id);
    const updated: RecentGame[] = [
      {
        id: game.id,
        title: game.title,
        slug: game.slug,
        thumbnail: game.thumbnail,
        category: game.category,
        playedAt: Date.now(),
      },
      ...filtered,
    ].slice(0, MAX_RECENT_GAMES);

    const serialized = JSON.stringify(updated);
    cachedRecentRaw = serialized;
    cachedRecentGames = updated;
    window.localStorage.setItem(STORAGE_KEY_RECENT, serialized);
    notifyChange(EVENT_RECENT_UPDATED);
  } catch (error) {
    console.warn("[storage] Failed to save recent game to localStorage:", error);
  }
}

/**
 * Retrieve all favorited game IDs with snapshot caching.
 */
export function getFavorites(): string[] {
  if (!isClient()) return EMPTY_FAVORITES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_FAVORITES);
    if (raw === cachedFavoritesRaw) {
      return cachedFavorites;
    }
    cachedFavoritesRaw = raw;
    if (!raw) {
      cachedFavorites = EMPTY_FAVORITES;
      return cachedFavorites;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      cachedFavorites = parsed.map(String);
      return cachedFavorites;
    }
    cachedFavorites = EMPTY_FAVORITES;
    return cachedFavorites;
  } catch (error) {
    console.warn("[storage] Failed to parse favorites from localStorage:", error);
    cachedFavorites = EMPTY_FAVORITES;
    return cachedFavorites;
  }
}

/**
 * Toggle a game ID in favorites (add if missing, remove if present).
 * Returns true if now favorited, false if unfavorited.
 */
export function toggleFavorite(gameId: string): boolean {
  if (!isClient() || !gameId) return false;
  try {
    const favorites = new Set(getFavorites());
    let isNowFav = false;

    if (favorites.has(gameId)) {
      favorites.delete(gameId);
      isNowFav = false;
    } else {
      favorites.add(gameId);
      isNowFav = true;
    }

    const updated = Array.from(favorites);
    const serialized = JSON.stringify(updated);
    cachedFavoritesRaw = serialized;
    cachedFavorites = updated;
    window.localStorage.setItem(STORAGE_KEY_FAVORITES, serialized);
    notifyChange(EVENT_FAVORITES_UPDATED);
    return isNowFav;
  } catch (error) {
    console.warn("[storage] Failed to toggle favorite in localStorage:", error);
    return false;
  }
}

/**
 * Check if a specific game is currently favorited.
 */
export function isFavorite(gameId: string): boolean {
  if (!isClient() || !gameId) return false;
  const favorites = getFavorites();
  return favorites.includes(gameId);
}

/**
 * Subscription helper for React's useSyncExternalStore (Recent games)
 */
export function subscribeRecent(callback: () => void): () => void {
  if (!isClient()) return () => {};
  window.addEventListener(EVENT_RECENT_UPDATED, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT_RECENT_UPDATED, callback);
    window.removeEventListener("storage", callback);
  };
}

/**
 * Subscription helper for React's useSyncExternalStore (Favorites)
 */
export function subscribeFavorites(callback: () => void): () => void {
  if (!isClient()) return () => {};
  window.addEventListener(EVENT_FAVORITES_UPDATED, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT_FAVORITES_UPDATED, callback);
    window.removeEventListener("storage", callback);
  };
}

function normalizeTagsList(rawTags?: string | string[]): string[] {
  const list = Array.isArray(rawTags)
    ? rawTags
    : typeof rawTags === "string"
      ? rawTags.split(",")
      : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of list) {
    const clean = String(t).trim().toLowerCase();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= 8) break;
  }
  return out;
}

function filterValidActivityEvents(
  rawList: unknown,
  now = Date.now()
): PlayActivityEvent[] {
  if (!Array.isArray(rawList)) return EMPTY_ACTIVITY;
  const cutoff = now - ACTIVITY_WINDOW_MS;
  const out: PlayActivityEvent[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Partial<PlayActivityEvent>;
    const id = typeof obj.id === "string" ? obj.id : "";
    const gameId = typeof obj.gameId === "string" ? obj.gameId : "";
    const category = typeof obj.category === "string" ? obj.category.trim() : "";
    const startedAt = typeof obj.startedAt === "number" && Number.isFinite(obj.startedAt)
      ? obj.startedAt
      : 0;
    const durationSec = typeof obj.durationSec === "number" && Number.isFinite(obj.durationSec)
      ? Math.max(0, Math.min(MAX_SESSION_DURATION_SEC, Math.floor(obj.durationSec)))
      : 0;
    if (!id || !gameId || !category || startedAt < cutoff) continue;
    out.push({
      id,
      gameId,
      category,
      tags: normalizeTagsList(obj.tags),
      startedAt,
      durationSec,
    });
  }
  return out.slice(0, MAX_ACTIVITY_EVENTS);
}

/**
 * Retrieve play activity events within the rolling 7-day window.
 * Cached by raw string for useSyncExternalStore referential stability.
 */
export function getPlayActivity(): PlayActivityEvent[] {
  if (!isClient()) return EMPTY_ACTIVITY;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_ACTIVITY);
    if (raw === cachedActivityRaw) {
      return cachedActivity;
    }
    cachedActivityRaw = raw;
    if (!raw) {
      cachedActivity = EMPTY_ACTIVITY;
      return cachedActivity;
    }
    const parsed = JSON.parse(raw);
    const valid = filterValidActivityEvents(parsed, Date.now());
    cachedActivity = valid.length > 0 ? valid : EMPTY_ACTIVITY;
    return cachedActivity;
  } catch (error) {
    console.warn("[storage] Failed to parse 7-day activity from localStorage:", error);
    cachedActivity = EMPTY_ACTIVITY;
    return cachedActivity;
  }
}

function writePlayActivity(events: PlayActivityEvent[]): void {
  if (!isClient()) return;
  try {
    const valid = filterValidActivityEvents(events, Date.now()).slice(0, MAX_ACTIVITY_EVENTS);
    const serialized = JSON.stringify(valid);
    cachedActivityRaw = serialized;
    cachedActivity = valid.length > 0 ? valid : EMPTY_ACTIVITY;
    window.localStorage.setItem(STORAGE_KEY_ACTIVITY, serialized);
    notifyChange(EVENT_ACTIVITY_UPDATED);
  } catch (error) {
    console.warn("[storage] Failed to write 7-day activity to localStorage:", error);
  }
}

/**
 * Start a new 7-day play activity session when the user opens a game.
 * Returns the generated session ID so active play duration can be updated.
 */
export function startPlaySession(game: {
  id: string;
  category?: string;
  tags?: string;
}): string | null {
  if (!isClient() || !game?.id) return null;
  const category = (game.category ?? "").trim();
  if (!category) return null;

  const now = Date.now();
  const existing = getPlayActivity();
  const sessionId = `${now}-${Math.random().toString(36).slice(2, 8)}`;
  const nextEvent: PlayActivityEvent = {
    id: sessionId,
    gameId: game.id,
    category,
    tags: normalizeTagsList(game.tags),
    startedAt: now,
    durationSec: 0,
  };

  writePlayActivity([nextEvent, ...existing]);
  return sessionId;
}

/**
 * Update active play duration (in seconds) for an existing session.
 */
export function updatePlaySessionDuration(sessionId: string, durationSec: number): void {
  if (!isClient() || !sessionId) return;
  const clamped = Math.max(0, Math.min(MAX_SESSION_DURATION_SEC, Math.floor(durationSec)));
  if (clamped <= 0) return;

  const existing = getPlayActivity();
  let changed = false;
  const updated = existing.map((ev) => {
    if (ev.id !== sessionId) return ev;
    if (clamped <= ev.durationSec) return ev;
    changed = true;
    return { ...ev, durationSec: clamped };
  });

  if (changed) {
    writePlayActivity(updated);
  }
}

/**
 * Clear all tracked 7-day activity (resets personalized homepage back to default).
 */
export function clearPlayActivity(): void {
  if (!isClient()) return;
  try {
    cachedActivityRaw = null;
    cachedActivity = EMPTY_ACTIVITY;
    window.localStorage.removeItem(STORAGE_KEY_ACTIVITY);
    notifyChange(EVENT_ACTIVITY_UPDATED);
  } catch (error) {
    console.warn("[storage] Failed to clear 7-day activity:", error);
  }
}

/**
 * Analyze rolling 7-day play activity (plus recent/favorites signals) to determine
 * the user's dominant category, secondary preferences, and top tags.
 */
export function analyzePlayActivity(
  events: PlayActivityEvent[],
  recentGames: RecentGame[],
  favorites: string[],
  now = Date.now()
): UserTasteProfile {
  const cutoff = now - ACTIVITY_WINDOW_MS;
  let sourceEvents = events.filter((e) => e.startedAt >= cutoff && e.category);

  // Seamless fallback for existing users who already played games before 7-day tracking existed
  if (sourceEvents.length === 0 && recentGames.length > 0) {
    sourceEvents = recentGames
      .filter((g) => Boolean(g.category) && (g.playedAt ?? 0) >= cutoff)
      .map((g, idx) => ({
        id: `recent-${g.id}-${idx}`,
        gameId: g.id,
        category: g.category!.trim(),
        tags: [],
        startedAt: g.playedAt ?? now,
        durationSec: 30,
      }));
  }

  if (sourceEvents.length === 0) {
    return EMPTY_TASTE;
  }

  const favSet = new Set(favorites);
  const categoryStats = new Map<
    string,
    {
      category: string;
      score: number;
      plays: number;
      durationSec: number;
      gameIds: Set<string>;
      lastPlayedAt: number;
    }
  >();
  const tagScores = new Map<string, number>();

  let totalPlays = 0;
  let totalDurationSec = 0;

  for (const ev of sourceEvents) {
    const ageDays = Math.max(0, (now - ev.startedAt) / DAY_MS);
    const recencyWeight = Math.max(0.4, 1 - (ageDays / 7) * 0.6);
    const durationBonus = Math.min(Math.max(0, ev.durationSec) / 60, 5);
    const favBonus = favSet.has(ev.gameId) ? 1.5 : 0;
    const weight = (1 + durationBonus + favBonus) * recencyWeight;

    totalPlays += 1;
    totalDurationSec += ev.durationSec;

    const key = ev.category.toLowerCase();
    const existing = categoryStats.get(key);
    if (existing) {
      existing.score += weight;
      existing.plays += 1;
      existing.durationSec += ev.durationSec;
      existing.gameIds.add(ev.gameId);
      if (ev.startedAt > existing.lastPlayedAt) {
        existing.lastPlayedAt = ev.startedAt;
      }
    } else {
      categoryStats.set(key, {
        category: ev.category,
        score: weight,
        plays: 1,
        durationSec: ev.durationSec,
        gameIds: new Set([ev.gameId]),
        lastPlayedAt: ev.startedAt,
      });
    }

    for (const tag of ev.tags) {
      tagScores.set(tag, (tagScores.get(tag) ?? 0) + weight);
    }
  }

  const breakdown: CategoryTasteScore[] = Array.from(categoryStats.values())
    .map((item) => ({
      category: item.category,
      score: Number(item.score.toFixed(2)),
      plays: item.plays,
      durationSec: item.durationSec,
      uniqueGames: item.gameIds.size,
      lastPlayedAt: item.lastPlayedAt,
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.plays !== a.plays) return b.plays - a.plays;
      return b.lastPlayedAt - a.lastPlayedAt;
    });

  if (breakdown.length === 0) {
    return EMPTY_TASTE;
  }

  const topTags = Array.from(tagScores.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([tag]) => tag);

  return {
    hasPersonalization: true,
    topCategory: breakdown[0].category,
    secondaryCategories: breakdown.slice(1, 4).map((b) => b.category),
    topTags,
    totalPlays,
    totalDurationSec,
    breakdown,
  };
}

/**
 * Cached snapshot of the user's 7-day taste profile for useSyncExternalStore.
 */
export function getUserTasteProfile(): UserTasteProfile {
  if (!isClient()) return EMPTY_TASTE;
  try {
    const rawAct = window.localStorage.getItem(STORAGE_KEY_ACTIVITY) ?? "";
    const rawFav = window.localStorage.getItem(STORAGE_KEY_FAVORITES) ?? "";
    const rawRec = window.localStorage.getItem(STORAGE_KEY_RECENT) ?? "";
    const cacheKey = `${rawAct}||${rawFav}||${rawRec}`;

    if (cacheKey === cachedTasteKey) {
      return cachedTasteProfile;
    }

    cachedTasteKey = cacheKey;
    const profile = analyzePlayActivity(
      getPlayActivity(),
      getRecentGames(),
      getFavorites(),
      Date.now()
    );
    cachedTasteProfile = profile;
    return cachedTasteProfile;
  } catch {
    return EMPTY_TASTE;
  }
}

/**
 * Subscription helper for React's useSyncExternalStore (7-day personalization profile)
 */
export function subscribeActivity(callback: () => void): () => void {
  if (!isClient()) return () => {};
  window.addEventListener(EVENT_ACTIVITY_UPDATED, callback);
  window.addEventListener(EVENT_FAVORITES_UPDATED, callback);
  window.addEventListener(EVENT_RECENT_UPDATED, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT_ACTIVITY_UPDATED, callback);
    window.removeEventListener(EVENT_FAVORITES_UPDATED, callback);
    window.removeEventListener(EVENT_RECENT_UPDATED, callback);
    window.removeEventListener("storage", callback);
  };
}

