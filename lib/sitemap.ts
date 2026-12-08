import {
  categorySlug,
  getCatalogLastModified,
  getCategories,
  getGames,
  type Game,
} from "@/lib/games";
import { BLOG_CATEGORIES, blogCategorySlug, getBlogPosts } from "@/lib/blog";
import { siteUrl } from "@/lib/seo";

export const SITEMAP_SHARD_SIZE = 2500;
export const CATEGORY_PER_PAGE = 48;
const STATIC_LAST_MOD = "2026-12-01T00:00:00.000Z";

export interface SitemapEntry {
  url: string;
  lastModified: string;
  changeFrequency: "daily" | "weekly" | "monthly";
  priority: number;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function latestIso(dates: string[], fallback: string): string {
  let latest = fallback;
  for (const d of dates) {
    if (d && d > latest) latest = d;
  }
  return latest;
}

async function getShard0Entries(games: Game[]): Promise<SitemapEntry[]> {
  const base = siteUrl();
  const [categories, blogPosts] = await Promise.all([getCategories(), getBlogPosts()]);
  const catalogLastMod = getCatalogLastModified(games);

  const categoryLastMod = new Map<string, string>();
  const categoryCounts = new Map<string, number>();
  for (const g of games) {
    categoryCounts.set(g.category, (categoryCounts.get(g.category) ?? 0) + 1);
    const mod = g.updatedAt ?? g.createdAt ?? catalogLastMod;
    const prev = categoryLastMod.get(g.category);
    if (!prev || mod > prev) {
      categoryLastMod.set(g.category, mod);
    }
  }

  const latestBlogIso = latestIso(
    blogPosts.map((p) => new Date(`${p.updatedAt}T00:00:00Z`).toISOString()),
    STATIC_LAST_MOD
  );

  const entries: SitemapEntry[] = [
    { url: base, lastModified: catalogLastMod, changeFrequency: "daily", priority: 1.0 },
    { url: `${base}/popular-games`, lastModified: catalogLastMod, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/new-games`, lastModified: catalogLastMod, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/blog`, lastModified: latestBlogIso, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/about`, lastModified: STATIC_LAST_MOD, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/faq`, lastModified: STATIC_LAST_MOD, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/developers`, lastModified: STATIC_LAST_MOD, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/contact`, lastModified: STATIC_LAST_MOD, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/privacy`, lastModified: STATIC_LAST_MOD, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/terms`, lastModified: STATIC_LAST_MOD, changeFrequency: "monthly", priority: 0.5 },
    ...BLOG_CATEGORIES.map((c) => ({
      url: `${base}/blog/category/${blogCategorySlug(c)}`,
      lastModified: latestBlogIso,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...blogPosts.map((p) => ({
      url: `${base}/blog/${p.slug}`,
      lastModified: new Date(`${p.updatedAt}T00:00:00Z`).toISOString(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];

  for (const cat of categories) {
    const slug = categorySlug(cat);
    const count = categoryCounts.get(cat) ?? 0;
    const lastMod = categoryLastMod.get(cat) ?? catalogLastMod;
    entries.push({
      url: `${base}/category/${slug}`,
      lastModified: lastMod,
      changeFrequency: "daily",
      priority: 0.8,
    });

    const totalPages = Math.max(1, Math.ceil(count / CATEGORY_PER_PAGE));
    for (let page = 2; page <= totalPages; page++) {
      entries.push({
        url: `${base}/category/${slug}/page/${page}`,
        lastModified: lastMod,
        changeFrequency: "weekly",
        priority: 0.5,
      });
    }
  }

  return entries.slice(0, SITEMAP_SHARD_SIZE);
}

export async function getSitemapShardCount(): Promise<number> {
  const games = await getGames();
  const gameShards = Math.max(1, Math.ceil(games.length / SITEMAP_SHARD_SIZE));
  return 1 + gameShards;
}

export async function getSitemapIndexDescriptors(): Promise<
  { id: number; loc: string; lastModified: string }[]
> {
  const base = siteUrl();
  const games = await getGames();
  const shard0 = await getShard0Entries(games);
  const catalogLastMod = getCatalogLastModified(games);

  const descriptors: { id: number; loc: string; lastModified: string }[] = [
    {
      id: 0,
      loc: `${base}/sitemap/0.xml`,
      lastModified: latestIso(
        shard0.map((e) => e.lastModified),
        catalogLastMod
      ),
    },
  ];

  const gameShards = Math.max(1, Math.ceil(games.length / SITEMAP_SHARD_SIZE));
  for (let i = 0; i < gameShards; i++) {
    const slice = games.slice(i * SITEMAP_SHARD_SIZE, (i + 1) * SITEMAP_SHARD_SIZE);
    descriptors.push({
      id: i + 1,
      loc: `${base}/sitemap/${i + 1}.xml`,
      lastModified: latestIso(
        slice.map((g) => g.updatedAt ?? g.createdAt),
        catalogLastMod
      ),
    });
  }

  return descriptors;
}

const MAX_URLSET_ENTRIES = 50_000;

export async function getAllSitemapEntries(): Promise<SitemapEntry[]> {
  const base = siteUrl();
  const games = await getGames();
  const coreEntries = await getShard0Entries(games);
  const remaining = Math.max(0, MAX_URLSET_ENTRIES - coreEntries.length);

  const gameEntries: SitemapEntry[] = games.slice(0, remaining).map((g) => ({
    url: `${base}/game/${g.slug}`,
    lastModified: g.updatedAt ?? g.createdAt ?? STATIC_LAST_MOD,
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  return [...coreEntries, ...gameEntries];
}

export async function getSitemapShardEntries(shardId: number): Promise<SitemapEntry[] | null> {
  if (!Number.isInteger(shardId) || shardId < 0) return null;
  const games = await getGames();

  if (shardId === 0) {
    return getShard0Entries(games);
  }

  const gameShardIdx = shardId - 1;
  const start = gameShardIdx * SITEMAP_SHARD_SIZE;
  if (start >= games.length) return null;

  const base = siteUrl();
  const slice = games.slice(start, start + SITEMAP_SHARD_SIZE);
  return slice.map((g) => ({
    url: `${base}/game/${g.slug}`,
    lastModified: g.updatedAt ?? g.createdAt ?? STATIC_LAST_MOD,
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));
}

export function renderSitemapIndexXml(
  descriptors: { loc: string; lastModified: string }[]
): string {
  const items = descriptors
    .map(
      (d) =>
        `  <sitemap>\n    <loc>${escapeXml(d.loc)}</loc>\n    <lastmod>${escapeXml(d.lastModified)}</lastmod>\n  </sitemap>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</sitemapindex>\n`;
}

export function renderUrlSetXml(entries: SitemapEntry[]): string {
  const items = entries
    .map(
      (e) =>
        `  <url>\n    <loc>${escapeXml(e.url)}</loc>\n    <lastmod>${escapeXml(e.lastModified)}</lastmod>\n    <changefreq>${e.changeFrequency}</changefreq>\n    <priority>${e.priority.toFixed(1)}</priority>\n  </url>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>\n`;
}
