import { siteUrl } from "@/lib/seo";

const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
const MAX_URLS_PER_BATCH = 10000;

export interface IndexNowResult {
  ok: boolean;
  submitted: number;
  status?: number;
  skipped?: string;
}

/**
 * Submits newly added or updated canonical URLs to Bing/Copilot/ChatGPT via IndexNow.
 * Gracefully no-ops when INDEXNOW_KEY is not configured.
 */
export async function submitIndexNow(urls: string[]): Promise<IndexNowResult> {
  const key = process.env.INDEXNOW_KEY?.trim();
  if (!key) {
    return { ok: false, submitted: 0, skipped: "INDEXNOW_KEY not configured" };
  }

  const origin = siteUrl();
  const host = new URL(origin).host;

  const unique = [...new Set(urls.map((u) => u.trim()).filter(Boolean))].map((u) =>
    u.startsWith("http://") || u.startsWith("https://")
      ? u
      : `${origin}${u.startsWith("/") ? u : `/${u}`}`
  );

  if (unique.length === 0) {
    return { ok: true, submitted: 0 };
  }

  let submitted = 0;
  let lastStatus = 200;

  for (let i = 0; i < unique.length; i += MAX_URLS_PER_BATCH) {
    const batch = unique.slice(i, i + MAX_URLS_PER_BATCH);
    try {
      const res = await fetch(INDEXNOW_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          host,
          key,
          keyLocation: `${origin}/${key}.txt`,
          urlList: batch,
        }),
      });
      lastStatus = res.status;
      if (!res.ok) {
        return { ok: false, submitted, status: res.status };
      }
      submitted += batch.length;
    } catch {
      return { ok: false, submitted, status: 0 };
    }
  }

  return { ok: true, submitted, status: lastStatus };
}
