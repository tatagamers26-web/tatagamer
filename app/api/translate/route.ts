import { isSupportedLocale, type Locale } from "@/lib/i18n/config";

export const runtime = "nodejs";

const MAX_CACHE_ENTRIES = 8000;
const MAX_BATCH_TEXTS = 80;
const MAX_TEXT_LENGTH = 4000;
const MAX_CHUNK_CHARS = 3200;
const SEP_TOKEN = "\n[[[TG_SEP]]]\n";
const SEP_RE = /\s*\[\[\[TG_?SEP\]\]\]\s*/i;

const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_REQUESTS = 80;
const MAX_TRACKED_IPS = 500;

const translationCache = new Map<string, string>();
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function getCache(key: string): string | undefined {
  const val = translationCache.get(key);
  if (val !== undefined) {
    // Refresh LRU position
    translationCache.delete(key);
    translationCache.set(key, val);
  }
  return val;
}

function setCache(key: string, value: string): void {
  if (translationCache.has(key)) {
    translationCache.delete(key);
  } else if (translationCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = translationCache.keys().next().value;
    if (oldest) translationCache.delete(oldest);
  }
  translationCache.set(key, value);
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now >= entry.resetAt) {
    if (rateLimitMap.size >= MAX_TRACKED_IPS) {
      for (const [k, v] of rateLimitMap.entries()) {
        if (now >= v.resetAt) rateLimitMap.delete(k);
      }
      if (rateLimitMap.size >= MAX_TRACKED_IPS) {
        const oldest = rateLimitMap.keys().next().value;
        if (oldest) rateLimitMap.delete(oldest);
      }
    }
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  if (entry.count >= RATE_MAX_REQUESTS) return true;
  entry.count += 1;
  return false;
}

async function fetchGoogleTranslate(text: string, target: Locale): Promise<string | null> {
  const url =
    `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(
      target
    )}&dt=t&q=${encodeURIComponent(text)}`;

  const res = await fetch(url, {
    signal: AbortSignal.timeout(8000),
    headers: {
      "User-Agent": "Mozilla/5.0",
    },
  });

  if (!res.ok) return null;
  const data = (await res.json()) as unknown;
  if (!Array.isArray(data) || !Array.isArray(data[0])) return null;

  let out = "";
  for (const seg of data[0] as unknown[]) {
    if (Array.isArray(seg) && typeof seg[0] === "string") {
      out += seg[0];
    }
  }
  return out || null;
}

async function translateChunk(items: string[], target: Locale): Promise<string[]> {
  if (items.length === 1) {
    const single = await fetchGoogleTranslate(items[0], target);
    return [single ?? items[0]];
  }

  const joined = items.join(SEP_TOKEN);
  const translated = await fetchGoogleTranslate(joined, target);
  if (translated) {
    const parts = translated.split(SEP_RE);
    if (parts.length === items.length) {
      return parts.map((p, idx) => p.trim() || items[idx]);
    }
  }

  // Fallback to individual translation if separator count changed
  const fallbackResults = await Promise.all(
    items.map(async (item) => (await fetchGoogleTranslate(item, target)) ?? item)
  );
  return fallbackResults;
}

interface TranslateRequest {
  target?: unknown;
  texts?: unknown;
}

export async function POST(request: Request) {
  let body: TranslateRequest;
  try {
    body = (await request.json()) as TranslateRequest;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const targetRaw = typeof body.target === "string" ? body.target.trim().toLowerCase() : "";
  if (!isSupportedLocale(targetRaw) || targetRaw === "en") {
    return Response.json({ translations: {} });
  }
  const target: Locale = targetRaw;

  if (!Array.isArray(body.texts)) {
    return Response.json({ error: "texts must be an array" }, { status: 400 });
  }

  const uniqueTexts: string[] = [];
  const seen = new Set<string>();
  for (const item of body.texts) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed || trimmed.length > MAX_TEXT_LENGTH || seen.has(trimmed)) continue;
    seen.add(trimmed);
    uniqueTexts.push(trimmed);
    if (uniqueTexts.length >= MAX_BATCH_TEXTS) break;
  }

  const translations: Record<string, string> = {};
  const missing: string[] = [];

  for (const text of uniqueTexts) {
    const cached = getCache(`${target}:${text}`);
    if (cached !== undefined) {
      translations[text] = cached;
    } else {
      missing.push(text);
    }
  }

  if (missing.length === 0) {
    return Response.json({ translations });
  }

  if (isRateLimited(getClientIp(request))) {
    for (const text of missing) {
      translations[text] = text;
    }
    return Response.json({ translations, rateLimited: true });
  }

  // Split missing strings into chunks under MAX_CHUNK_CHARS
  const chunks: string[][] = [];
  let currentChunk: string[] = [];
  let currentLen = 0;

  for (const text of missing) {
    const nextLen = currentLen + text.length + SEP_TOKEN.length;
    if (currentChunk.length > 0 && nextLen > MAX_CHUNK_CHARS) {
      chunks.push(currentChunk);
      currentChunk = [text];
      currentLen = text.length;
    } else {
      currentChunk.push(text);
      currentLen = nextLen;
    }
  }
  if (currentChunk.length > 0) chunks.push(currentChunk);

  try {
    for (const chunk of chunks) {
      const results = await translateChunk(chunk, target);
      chunk.forEach((orig, i) => {
        const resText = results[i] || orig;
        translations[orig] = resText;
        setCache(`${target}:${orig}`, resText);
      });
    }
  } catch (err) {
    console.error("Translation API error:", err);
    for (const text of missing) {
      if (!translations[text]) translations[text] = text;
    }
  }

  return Response.json({ translations });
}
