/**
 * TataGamer Player Retention & LocalStorage Utility
 *
 * Manages player state across sessions:
 * - "tatagamer_recent": Array of up to 10 unique recently played games.
 * - "tatagamer_favorites": Array of favorited game IDs.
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

const STORAGE_KEY_RECENT = "tatagamer_recent";
const STORAGE_KEY_FAVORITES = "tatagamer_favorites";
const MAX_RECENT_GAMES = 10;

const EMPTY_RECENT: RecentGame[] = [];
const EMPTY_FAVORITES: string[] = [];

let cachedRecentRaw: string | null = null;
let cachedRecentGames: RecentGame[] = EMPTY_RECENT;

let cachedFavoritesRaw: string | null = null;
let cachedFavorites: string[] = EMPTY_FAVORITES;

// Custom event names for real-time same-window updates
export const EVENT_RECENT_UPDATED = "tatagamer_recent_updated";
export const EVENT_FAVORITES_UPDATED = "tatagamer_favorites_updated";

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

