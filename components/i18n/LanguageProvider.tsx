"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  countryToLocale,
  DEFAULT_LOCALE,
  detectCountryFromTimezone,
  LOCALE_COOKIE_NAME,
  LOCALE_META,
  normalizeLocale,
  type Locale,
  type LocaleMeta,
} from "@/lib/i18n/config";
import {
  translateCategory,
  UI_DICTIONARIES,
  type UIStrings,
} from "@/lib/i18n/dictionaries";

const MANUAL_STORAGE_KEY = "tatagamer_locale_manual_v1";
const AUTO_STORAGE_KEY = "tatagamer_locale_auto_v1";
const AUTO_TTL_MS = 24 * 60 * 60 * 1000;
const TR_STORAGE_PREFIX = "tatagamer_tr_v1_";

interface CachedAutoEntry {
  locale: Locale;
  country: string | null;
  at: number;
}

interface LanguageContextValue {
  locale: Locale;
  meta: LocaleMeta;
  t: UIStrings;
  tc: (category: string) => string;
  isAuto: boolean;
  detectedCountry: string | null;
  setLocale: (next: Locale) => void;
  resetAutoLocale: () => Promise<void>;
  translateTexts: (texts: string[]) => Promise<Record<string, string>>;
  getCachedTranslation: (text: string) => string | undefined;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function setLocaleCookie(value: Locale | null): void {
  if (typeof document === "undefined") return;
  if (value === null) {
    document.cookie = `${LOCALE_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
    return;
  }
  document.cookie = `${LOCALE_COOKIE_NAME}=${value}; path=/; max-age=31536000; SameSite=Lax`;
}

function readAutoCache(): CachedAutoEntry | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedAutoEntry;
    const loc = normalizeLocale(parsed?.locale);
    if (loc && typeof parsed?.at === "number" && Date.now() - parsed.at < AUTO_TTL_MS) {
      return { locale: loc, country: parsed.country ?? null, at: parsed.at };
    }
  } catch {
    // Ignore storage parse failures
  }
  return null;
}

function writeAutoCache(locale: Locale, country: string | null): void {
  if (typeof window === "undefined") return;
  try {
    const entry: CachedAutoEntry = { locale, country, at: Date.now() };
    window.localStorage.setItem(AUTO_STORAGE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors
  }
}

async function detectAutoLocaleClient(): Promise<{ locale: Locale; country: string | null }> {
  let apiLocale: Locale | null = null;
  let apiCountry: string | null = null;
  let apiSource: string | null = null;

  try {
    const res = await fetch("/api/locale", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as {
        locale?: string;
        country?: string | null;
        source?: string;
      };
      apiLocale = normalizeLocale(data.locale);
      apiCountry = data.country ?? null;
      apiSource = data.source ?? null;
    }
  } catch {
    // Fallback cleanly to client timezone & navigator.languages
  }

  // 1. Server CDN/proxy country header takes highest auto-detection priority
  if (apiSource === "country" && apiLocale) {
    return { locale: apiLocale, country: apiCountry };
  }

  // 2. Timezone-to-country mapping (accurate even without Cloudflare headers)
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const tzCountry = detectCountryFromTimezone(tz);
    const tzLocale = countryToLocale(tzCountry);
    if (tzLocale) {
      return { locale: tzLocale, country: tzCountry };
    }
  } catch {
    // Ignore Intl errors
  }

  // 3. Server Accept-Language
  if (apiLocale && apiSource === "accept-language") {
    return { locale: apiLocale, country: apiCountry };
  }

  // 4. Browser navigator.languages
  if (typeof navigator !== "undefined") {
    const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const lang of langs) {
      const matched = normalizeLocale(lang);
      if (matched) return { locale: matched, country: apiCountry };
    }
  }

  return { locale: DEFAULT_LOCALE, country: apiCountry };
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);
  const [isAuto, setIsAuto] = useState<boolean>(true);
  const [detectedCountry, setDetectedCountry] = useState<string | null>(null);

  // In-memory translation cache keyed by `${locale}:${text}`
  const memoryCacheRef = useRef<Map<string, string>>(new Map());
  const sessionLoadedRef = useRef<Set<Locale>>(new Set());

  // Batch queue per locale
  const pendingQueueRef = useRef<{
    locale: Locale;
    texts: Set<string>;
    waiters: Array<(map: Record<string, string>) => void>;
    timer: number | null;
  } | null>(null);

  const ensureSessionCacheLoaded = useCallback((loc: Locale) => {
    if (loc === "en" || typeof window === "undefined") return;
    if (sessionLoadedRef.current.has(loc)) return;
    sessionLoadedRef.current.add(loc);
    try {
      const raw = window.sessionStorage.getItem(`${TR_STORAGE_PREFIX}${loc}`);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Record<string, string>;
      if (parsed && typeof parsed === "object") {
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof v === "string") {
            memoryCacheRef.current.set(`${loc}:${k}`, v);
          }
        }
      }
    } catch {
      // Ignore sessionStorage parse errors
    }
  }, []);

  const persistSessionCache = useCallback((loc: Locale) => {
    if (loc === "en" || typeof window === "undefined") return;
    try {
      const prefix = `${loc}:`;
      const out: Record<string, string> = {};
      let count = 0;
      for (const [k, v] of memoryCacheRef.current.entries()) {
        if (k.startsWith(prefix)) {
          out[k.slice(prefix.length)] = v;
          count += 1;
          if (count >= 600) break;
        }
      }
      window.sessionStorage.setItem(`${TR_STORAGE_PREFIX}${loc}`, JSON.stringify(out));
    } catch {
      // Ignore quota failures
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      // 1. Optional ?lang=xx URL query override
      try {
        const params = new URLSearchParams(window.location.search);
        const queryLang = normalizeLocale(params.get("lang"));
        if (queryLang) {
          if (!cancelled) {
            setLocaleState(queryLang);
            setIsAuto(false);
          }
          window.localStorage.setItem(MANUAL_STORAGE_KEY, queryLang);
          setLocaleCookie(queryLang);
          return;
        }
      } catch {
        // Ignore URL search issues
      }

      // 2. Manual selection stored in localStorage
      try {
        const manual = normalizeLocale(window.localStorage.getItem(MANUAL_STORAGE_KEY));
        if (manual) {
          if (!cancelled) {
            setLocaleState(manual);
            setIsAuto(false);
          }
          return;
        }
      } catch {
        // Ignore storage errors
      }

      // 3. Cached auto-detected locale
      const cachedAuto = readAutoCache();
      if (cachedAuto) {
        if (!cancelled) {
          setLocaleState(cachedAuto.locale);
          setDetectedCountry(cachedAuto.country);
          setIsAuto(true);
        }
        return;
      }

      // 4. Fresh location/country detection on first visit
      const detected = await detectAutoLocaleClient();
      writeAutoCache(detected.locale, detected.country);
      if (!cancelled) {
        setLocaleState(detected.locale);
        setDetectedCountry(detected.country);
        setIsAuto(true);
      }
    };

    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync <html lang> and <html dir>
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = locale;
    document.documentElement.dir = LOCALE_META[locale].dir;
    ensureSessionCacheLoaded(locale);
  }, [locale, ensureSessionCacheLoaded]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    setIsAuto(false);
    try {
      window.localStorage.setItem(MANUAL_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
    setLocaleCookie(next);
  }, []);

  const resetAutoLocale = useCallback(async () => {
    try {
      window.localStorage.removeItem(MANUAL_STORAGE_KEY);
      window.localStorage.removeItem(AUTO_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setLocaleCookie(null);
    const detected = await detectAutoLocaleClient();
    writeAutoCache(detected.locale, detected.country);
    setLocaleState(detected.locale);
    setDetectedCountry(detected.country);
    setIsAuto(true);
  }, []);

  const getCachedTranslation = useCallback(
    (text: string): string | undefined => {
      if (locale === "en") return text;
      ensureSessionCacheLoaded(locale);
      return memoryCacheRef.current.get(`${locale}:${text.trim()}`);
    },
    [locale, ensureSessionCacheLoaded]
  );

  const translateTexts = useCallback(
    async (rawTexts: string[]): Promise<Record<string, string>> => {
      const target = locale;
      if (target === "en") {
        const identity: Record<string, string> = {};
        for (const t of rawTexts) identity[t] = t;
        return identity;
      }

      ensureSessionCacheLoaded(target);

      const cleaned = Array.from(
        new Set(rawTexts.map((t) => t.trim()).filter((t) => t.length > 0))
      );
      if (cleaned.length === 0) return {};

      const resolved: Record<string, string> = {};
      const missing: string[] = [];

      for (const text of cleaned) {
        const cached = memoryCacheRef.current.get(`${target}:${text}`);
        if (cached !== undefined) {
          resolved[text] = cached;
        } else {
          missing.push(text);
        }
      }

      if (missing.length === 0) return resolved;

      const fetched = await new Promise<Record<string, string>>((resolvePromise) => {
        const flush = async (queueSnapshot: {
          locale: Locale;
          texts: Set<string>;
          waiters: Array<(map: Record<string, string>) => void>;
        }) => {
          const allTexts = Array.from(queueSnapshot.texts);
          const resultMap: Record<string, string> = {};

          // Process in chunks of 60
          for (let i = 0; i < allTexts.length; i += 60) {
            const slice = allTexts.slice(i, i + 60);
            try {
              const res = await fetch("/api/translate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ target: queueSnapshot.locale, texts: slice }),
              });
              if (res.ok) {
                const data = (await res.json()) as {
                  translations?: Record<string, string>;
                };
                if (data.translations) {
                  for (const [k, v] of Object.entries(data.translations)) {
                    resultMap[k] = v;
                    memoryCacheRef.current.set(`${queueSnapshot.locale}:${k}`, v);
                  }
                }
              }
            } catch {
              // Ignore translation fetch errors and fall back to English
            }
          }

          for (const item of allTexts) {
            if (!resultMap[item]) resultMap[item] = item;
          }

          persistSessionCache(queueSnapshot.locale);

          for (const waiter of queueSnapshot.waiters) {
            waiter(resultMap);
          }
        };

        const active = pendingQueueRef.current;
        if (!active || active.locale !== target) {
          if (active?.timer !== null && active?.timer !== undefined) {
            window.clearTimeout(active.timer);
            void flush(active);
          }
          const created = {
            locale: target,
            texts: new Set(missing),
            waiters: [resolvePromise],
            timer: null as number | null,
          };
          created.timer = window.setTimeout(() => {
            if (pendingQueueRef.current === created) {
              pendingQueueRef.current = null;
            }
            void flush(created);
          }, 35);
          pendingQueueRef.current = created;
        } else {
          for (const m of missing) active.texts.add(m);
          active.waiters.push(resolvePromise);
        }
      });

      for (const text of missing) {
        resolved[text] = fetched[text] ?? text;
      }

      return resolved;
    },
    [locale, ensureSessionCacheLoaded, persistSessionCache]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      locale,
      meta: LOCALE_META[locale],
      t: UI_DICTIONARIES[locale],
      tc: (cat: string) => translateCategory(cat, locale),
      isAuto,
      detectedCountry,
      setLocale,
      resetAutoLocale,
      translateTexts,
      getCachedTranslation,
    }),
    [
      locale,
      isAuto,
      detectedCountry,
      setLocale,
      resetAutoLocale,
      translateTexts,
      getCachedTranslation,
    ]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      locale: DEFAULT_LOCALE,
      meta: LOCALE_META[DEFAULT_LOCALE],
      t: UI_DICTIONARIES[DEFAULT_LOCALE],
      tc: (cat: string) => cat,
      isAuto: true,
      detectedCountry: null,
      setLocale: () => {},
      resetAutoLocale: async () => {},
      translateTexts: async (texts) => {
        const out: Record<string, string> = {};
        for (const t of texts) out[t] = t;
        return out;
      },
      getCachedTranslation: (text) => text,
    };
  }
  return ctx;
}
