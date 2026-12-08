import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import { categorySlug, getGames, searchGames, type Game } from "@/lib/games";

export const BLOG_CATEGORIES = [
  "Game Guides",
  "Top Lists",
  "Game Reviews",
  "News & Updates",
] as const;

export type BlogCategory = (typeof BLOG_CATEGORIES)[number];

export interface BlogFaq {
  q: string;
  a: string;
}

export interface BlogGameSliderConfig {
  title: string;
  subtitle?: string;
  href: string;
  category?: string;
  keywords: string[];
}

export interface BlogPost {
  slug: string;
  title: string;
  metaTitle?: string;
  description: string;
  category: BlogCategory;
  publishedAt: string;
  updatedAt: string;
  author: string;
  authorRole: string;
  mainBanner: string;
  mainBannerAlt: string;
  banner1: string;
  banner1Alt: string;
  banner1Caption?: string;
  banner2: string;
  banner2Alt: string;
  banner2Caption?: string;
  featured: boolean;
  gameCategory?: string;
  gameKeywords: string[];
  slider1: BlogGameSliderConfig;
  slider2?: BlogGameSliderConfig;
  keyTakeaways: string[];
  tags: string[];
  faqs: BlogFaq[];
  content: string;
  readingMinutes: number;
  headings: { id: string; text: string; level: 2 | 3 }[];
}

export type MarkdownBlock =
  | { type: "heading"; level: 2 | 3; id: string; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "blockquote"; text: string }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "marker"; name: "banner-1" | "banner-2" | "games" | "games-1" | "games-2" };

const BLOG_DIR = path.join(process.cwd(), "content", "blog");

export function blogCategorySlug(category: string): string {
  return category
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function slugToBlogCategory(slug: string): BlogCategory | undefined {
  return BLOG_CATEGORIES.find((cat) => blogCategorySlug(cat) === slug.toLowerCase());
}

export function headingId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 64);
}

function normalizeCategory(raw: string | undefined): BlogCategory {
  const val = (raw ?? "").trim().toLowerCase();
  const match = BLOG_CATEGORIES.find((c) => c.toLowerCase() === val);
  return match ?? "Game Guides";
}

/**
 * Lightweight zero-dependency YAML-subset frontmatter parser for blog posts.
 * Supports scalar strings/booleans, string lists (`- item`), and `faqs` (`- q: ... / a: ...`).
 */
function parseFrontmatter(raw: string): { meta: Record<string, unknown>; body: string } {
  const normalized = raw.replace(/\r\n/g, "\n");
  if (!normalized.startsWith("---\n")) {
    return { meta: {}, body: normalized.trim() };
  }
  const endIdx = normalized.indexOf("\n---\n", 4);
  if (endIdx === -1) {
    return { meta: {}, body: normalized.trim() };
  }

  const fmText = normalized.slice(4, endIdx);
  const body = normalized.slice(endIdx + 5).trim();
  const meta: Record<string, unknown> = {};

  const lines = fmText.split("\n");
  let currentKey: string | null = null;
  let currentFaq: Partial<BlogFaq> | null = null;

  const stripQuotes = (v: string): string => {
    const t = v.trim();
    if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
      return t.slice(1, -1);
    }
    return t;
  };

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith("#")) continue;

    // Nested FAQ answer/question field inside `faqs:`
    if (currentKey === "faqs" && /^\s{2,}(q|a):\s*/.test(line)) {
      const m = line.match(/^\s+(q|a):\s*(.*)$/);
      if (m && currentFaq) {
        currentFaq[m[1] as "q" | "a"] = stripQuotes(m[2]);
      }
      continue;
    }

    // List item (`  - value` or `- q: ...`)
    if (/^\s*-\s+/.test(line) && currentKey) {
      const itemRaw = line.replace(/^\s*-\s+/, "").trim();
      const arr = Array.isArray(meta[currentKey]) ? (meta[currentKey] as unknown[]) : [];
      if (currentKey === "faqs") {
        const qMatch = itemRaw.match(/^q:\s*(.*)$/);
        if (qMatch) {
          currentFaq = { q: stripQuotes(qMatch[1]) };
          arr.push(currentFaq);
        }
      } else {
        arr.push(stripQuotes(itemRaw));
      }
      meta[currentKey] = arr;
      continue;
    }

    // Top-level key: value
    const kv = line.match(/^([a-zA-Z0-9_]+):\s*(.*)$/);
    if (kv) {
      currentKey = kv[1];
      currentFaq = null;
      const val = kv[2].trim();
      if (!val) {
        meta[currentKey] = [];
      } else if (val === "true") {
        meta[currentKey] = true;
      } else if (val === "false") {
        meta[currentKey] = false;
      } else {
        meta[currentKey] = stripQuotes(val);
      }
    }
  }

  return { meta, body };
}

/**
 * Parse markdown body into structured blocks while preserving `[[banner-1]]`,
 * `[[banner-2]]`, and `[[games]]` placement markers.
 */
export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i++;
      continue;
    }

    // Placement markers
    if (
      line === "[[banner-1]]" ||
      line === "[[banner-2]]" ||
      line === "[[games]]" ||
      line === "[[games-1]]" ||
      line === "[[games-2]]"
    ) {
      blocks.push({
        type: "marker",
        name: line.slice(2, -2) as "banner-1" | "banner-2" | "games" | "games-1" | "games-2",
      });
      i++;
      continue;
    }

    // Headings (## and ###)
    const hMatch = line.match(/^(#{2,3})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length as 2 | 3;
      const text = hMatch[2].trim();
      blocks.push({ type: "heading", level, id: headingId(text), text });
      i++;
      continue;
    }

    // Blockquote
    if (line.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push({ type: "blockquote", text: quoteLines.join(" ") });
      continue;
    }

    // Markdown table
    if (line.startsWith("|") && i + 1 < lines.length && /^\|[\s:|-]+\|/.test(lines[i + 1].trim())) {
      const parseRow = (row: string) =>
        row
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim());
      const headers = parseRow(line);
      i += 2; // skip header + separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    // Unordered or ordered list
    if (/^([-*]|\d+\.)\s+/.test(line)) {
      const ordered = /^\d+\.\s+/.test(line);
      const items: string[] = [];
      while (i < lines.length && /^([-*]|\d+\.)\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^([-*]|\d+\.)\s+/, ""));
        i++;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    // Paragraph (consume consecutive non-special lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        cur === "[[banner-1]]" ||
        cur === "[[banner-2]]" ||
        cur === "[[games]]" ||
        cur === "[[games-1]]" ||
        cur === "[[games-2]]" ||
        /^(#{2,3})\s+/.test(cur) ||
        cur.startsWith(">") ||
        cur.startsWith("|") ||
        /^([-*]|\d+\.)\s+/.test(cur)
      ) {
        break;
      }
      paraLines.push(cur);
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: "paragraph", text: paraLines.join(" ") });
    }
  }

  return blocks;
}

function loadAllPostsSync(): BlogPost[] {
  if (!fs.existsSync(BLOG_DIR)) return [];
  const files = fs.readdirSync(BLOG_DIR).filter((f) => f.endsWith(".md"));
  const posts: BlogPost[] = [];

  for (const file of files) {
    const raw = fs.readFileSync(path.join(BLOG_DIR, file), "utf8");
    const { meta, body } = parseFrontmatter(raw);
    const fallbackSlug = file.replace(/\.md$/, "");
    const slug = String(meta.slug ?? fallbackSlug).trim() || fallbackSlug;
    const title = String(meta.title ?? slug).trim();
    const description = String(meta.description ?? "").trim();
    const publishedAt = String(meta.publishedAt ?? "2026-11-25").trim();
    const updatedAt = String(meta.updatedAt ?? publishedAt).trim();

    const blocks = parseMarkdownBlocks(body);
    const headings = blocks
      .filter((b): b is Extract<MarkdownBlock, { type: "heading" }> => b.type === "heading")
      .map((h) => ({ id: h.id, text: h.text, level: h.level }));

    const words = body
      .replace(/\[\[(banner-1|banner-2|games|games-1|games-2)\]\]/g, "")
      .split(/\s+/)
      .filter(Boolean).length;
    const readingMinutes = Math.max(2, Math.ceil(words / 200));

    const faqsRaw = Array.isArray(meta.faqs) ? meta.faqs : [];
    const faqs: BlogFaq[] = faqsRaw
      .map((item) => {
        const f = item as Partial<BlogFaq>;
        return f?.q && f?.a ? { q: String(f.q), a: String(f.a) } : null;
      })
      .filter((f): f is BlogFaq => f !== null);

    const gameCategory = meta.gameCategory ? String(meta.gameCategory).trim() : undefined;
    const gameKeywords = Array.isArray(meta.gameKeywords) ? meta.gameKeywords.map(String) : [];

    const slider1Category = meta.slider1Category
      ? String(meta.slider1Category).trim()
      : gameCategory;
    const slider1Keywords = Array.isArray(meta.slider1Keywords)
      ? meta.slider1Keywords.map(String)
      : gameKeywords;
    const slider1: BlogGameSliderConfig = {
      title: meta.slider1Title
        ? String(meta.slider1Title).trim()
        : slider1Category
          ? `Top ${slider1Category} Games Featured in This Guide`
          : "Featured Browser Games",
      subtitle: meta.slider1Subtitle ? String(meta.slider1Subtitle).trim() : undefined,
      href: meta.slider1Href
        ? String(meta.slider1Href).trim()
        : slider1Category
          ? `/category/${categorySlug(slider1Category)}`
          : "/popular-games",
      category: slider1Category,
      keywords: slider1Keywords,
    };

    const hasSlider2 =
      Boolean(meta.slider2Title) ||
      Boolean(meta.slider2Category) ||
      (Array.isArray(meta.slider2Keywords) && meta.slider2Keywords.length > 0) ||
      blocks.some((b) => b.type === "marker" && b.name === "games-2");

    const slider2Category = meta.slider2Category ? String(meta.slider2Category).trim() : undefined;
    const slider2Keywords = Array.isArray(meta.slider2Keywords)
      ? meta.slider2Keywords.map(String)
      : [];
    const slider2: BlogGameSliderConfig | undefined = hasSlider2
      ? {
          title: meta.slider2Title
            ? String(meta.slider2Title).trim()
            : slider2Category
              ? `More ${slider2Category} Games to Try`
              : "More Instant-Play Games",
          subtitle: meta.slider2Subtitle ? String(meta.slider2Subtitle).trim() : undefined,
          href: meta.slider2Href
            ? String(meta.slider2Href).trim()
            : slider2Category
              ? `/category/${categorySlug(slider2Category)}`
              : "/",
          category: slider2Category,
          keywords: slider2Keywords,
        }
      : undefined;

    posts.push({
      slug,
      title,
      metaTitle: meta.metaTitle ? String(meta.metaTitle).trim() : undefined,
      description,
      category: normalizeCategory(meta.category as string | undefined),
      publishedAt,
      updatedAt,
      author: String(meta.author ?? "TataGamer Editorial Team").trim(),
      authorRole: String(meta.authorRole ?? "Browser Gaming Curators").trim(),
      mainBanner: meta.mainBanner ? String(meta.mainBanner).trim() : "/og-default.jpg",
      mainBannerAlt: String(meta.mainBannerAlt ?? title).trim(),
      banner1: typeof meta.banner1 === "string" ? meta.banner1.trim() : "",
      banner1Alt: String(meta.banner1Alt ?? `${title} gameplay highlight`).trim(),
      banner1Caption: meta.banner1Caption ? String(meta.banner1Caption).trim() : undefined,
      banner2: typeof meta.banner2 === "string" ? meta.banner2.trim() : "",
      banner2Alt: String(meta.banner2Alt ?? `${title} strategy highlight`).trim(),
      banner2Caption: meta.banner2Caption ? String(meta.banner2Caption).trim() : undefined,
      featured: Boolean(meta.featured),
      gameCategory,
      gameKeywords,
      slider1,
      slider2,
      keyTakeaways: Array.isArray(meta.keyTakeaways) ? meta.keyTakeaways.map(String) : [],
      tags: Array.isArray(meta.tags) ? meta.tags.map(String) : [],
      faqs,
      content: body,
      readingMinutes,
      headings,
    });
  }

  return posts.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export const getBlogPosts = cache(async (): Promise<BlogPost[]> => {
  return loadAllPostsSync();
});

export const getBlogPost = cache(async (slug: string): Promise<BlogPost | undefined> => {
  const posts = await getBlogPosts();
  return posts.find((p) => p.slug === slug);
});

export async function getBlogPostsByCategory(category: BlogCategory): Promise<BlogPost[]> {
  const posts = await getBlogPosts();
  return posts.filter((p) => p.category === category);
}

function pickGamesForConfig(
  games: Game[],
  config: BlogGameSliderConfig,
  limit: number,
  excludeIds: Set<string>
): Game[] {
  const picked: Game[] = [];
  const seen = new Set<string>(excludeIds);

  // Round-robin through keywords so every keyword contributes balanced hits
  const keywordPools = config.keywords.map((kw) => searchGames(games, kw));
  let addedInPass = true;
  while (picked.length < limit && addedInPass) {
    addedInPass = false;
    for (const pool of keywordPools) {
      if (picked.length >= limit) break;
      const next = pool.find((g) => !seen.has(g.id));
      if (next) {
        seen.add(next.id);
        picked.push(next);
        addedInPass = true;
      }
    }
  }

  if (picked.length < limit && config.category) {
    const catMatches = games.filter(
      (g) => g.category.toLowerCase() === config.category!.toLowerCase() && !seen.has(g.id)
    );
    for (const g of catMatches.slice(0, limit - picked.length)) {
      seen.add(g.id);
      picked.push(g);
    }
  }

  if (picked.length < limit) {
    for (const g of games) {
      if (!seen.has(g.id)) {
        seen.add(g.id);
        picked.push(g);
        if (picked.length >= limit) break;
      }
    }
  }

  return picked.slice(0, limit);
}

/**
 * Resolves live playable games from the GameMonetize catalog matching the article's
 * keywords or category, falling back cleanly if the feed rotates.
 */
export async function getEmbeddedGamesForPost(post: BlogPost, limit = 12): Promise<Game[]> {
  try {
    const games = await getGames();
    return pickGamesForConfig(games, post.slider1, limit, new Set<string>());
  } catch {
    return [];
  }
}

/**
 * Resolves two distinct, context-matched game slider lists for an article.
 */
export async function getBlogSlidersForPost(
  post: BlogPost,
  limit = 12
): Promise<{ slider1Games: Game[]; slider2Games: Game[] }> {
  try {
    const games = await getGames();
    const exclude = new Set<string>();
    const slider1Games = pickGamesForConfig(games, post.slider1, limit, exclude);
    for (const g of slider1Games) exclude.add(g.id);

    const slider2Games = post.slider2
      ? pickGamesForConfig(games, post.slider2, limit, exclude)
      : [];

    return { slider1Games, slider2Games };
  } catch {
    return { slider1Games: [], slider2Games: [] };
  }
}
