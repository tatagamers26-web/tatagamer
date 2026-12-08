import {
  categorySlug,
  getCategories,
  getCategoryCounts,
  getGameBySlug,
  getGames,
  searchGames,
  slugToCategory,
  type Game,
} from "@/lib/games";
import { getBlogPost, getBlogPosts } from "@/lib/blog";
import {
  HOMEPAGE_FAQS,
  SITE_DISAMBIGUATION,
  SITE_NAME,
  SITE_TAGLINE,
  siteUrl,
} from "@/lib/seo";

const CACHE_CONTROL = "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400";

function markdownResponse(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Vary: "Accept",
      "Cache-Control": CACHE_CONTROL,
    },
  });
}

function formatGameBullets(games: Game[], origin: string): string {
  return games
    .map((g) => `- [${g.title}](${origin}/game/${g.slug}) — ${g.category}`)
    .join("\n");
}

function renderStaticInfoPage(pathname: string, origin: string): string | null {
  const pages: Record<string, { title: string; summary: string[] }> = {
    "/about": {
      title: `About ${SITE_NAME}`,
      summary: [
        SITE_DISAMBIGUATION,
        `- **URL:** ${origin}/about`,
        `- **What we offer:** Instant-play HTML5 and WebGL browser games across 20+ categories with zero downloads, accounts, or gambling.`,
      ],
    },
    "/faq": {
      title: `${SITE_NAME} FAQ`,
      summary: [
        `Frequently asked questions about playing free HTML5 browser games on ${SITE_NAME}.`,
        `- **URL:** ${origin}/faq`,
        "",
        ...HOMEPAGE_FAQS.flatMap((faq) => [`### ${faq.q}`, faq.a, ""]),
      ],
    },
    "/developers": {
      title: `Game Developers — ${SITE_NAME}`,
      summary: [
        `Information for HTML5 and WebGL game studios looking to publish games on ${SITE_NAME}.`,
        `- **URL:** ${origin}/developers`,
        `- **Contact:** support@tatagamer.com`,
      ],
    },
    "/contact": {
      title: `Contact ${SITE_NAME}`,
      summary: [
        `Reach the ${SITE_NAME} support or press team.`,
        `- **URL:** ${origin}/contact`,
        `- **Support Email:** support@tatagamer.com`,
        `- **Press Email:** press@tatagamer.com`,
      ],
    },
    "/privacy": {
      title: `Privacy Policy — ${SITE_NAME}`,
      summary: [
        `Privacy practices, local storage usage for game saves, and cookie preferences on ${SITE_NAME}.`,
        `- **URL:** ${origin}/privacy`,
      ],
    },
    "/terms": {
      title: `Terms of Service — ${SITE_NAME}`,
      summary: [
        `Terms and conditions for using the ${SITE_NAME} free browser game portal.`,
        `- **URL:** ${origin}/terms`,
      ],
    },
  };

  const entry = pages[pathname];
  if (!entry) return null;

  return [
    `# ${entry.title}`,
    "",
    ...entry.summary,
    "",
    "## Navigation",
    `- [Home](${origin}/)`,
    `- [Popular Games](${origin}/popular-games)`,
    `- [New Games](${origin}/new-games)`,
    `- [Blog](${origin}/blog)`,
    `- [LLMs Summary](${origin}/llms.txt)`,
  ].join("\n");
}

async function renderHomeMarkdown(origin: string, query: string): Promise<string> {
  const games = await getGames();

  if (query) {
    const matches = searchGames(games, query).slice(0, 24);
    return [
      `# ${SITE_NAME} — Search Results for "${query}"`,
      "",
      `> ${SITE_DISAMBIGUATION}`,
      "",
      `Found ${matches.length} matching games:`,
      "",
      matches.length > 0 ? formatGameBullets(matches, origin) : "_No matching games found._",
      "",
      `- [Back to Home](${origin}/)`,
    ].join("\n");
  }

  const [categories, counts] = await Promise.all([
    getCategories(),
    getCategoryCounts(games),
  ]);

  const topGames = games.slice(0, 24);
  const categoryLines = categories
    .map((cat) => `- [${cat}](${origin}/category/${categorySlug(cat)}) (${counts[cat] ?? 0} games)`)
    .join("\n");

  return [
    `# ${SITE_NAME} — ${SITE_TAGLINE}`,
    "",
    `> ${SITE_DISAMBIGUATION}`,
    "",
    `- **Canonical URL:** ${origin}/`,
    `- **Total Catalog Size:** ${games.length.toLocaleString("en-US")} free HTML5 & WebGL browser games`,
    `- **Key Discovery Endpoints:** [LLMs Summary](${origin}/llms.txt) | [XML Sitemap](${origin}/sitemap.xml)`,
    "",
    "## Key Pages",
    `- [Popular Games](${origin}/popular-games) — Top played browser games`,
    `- [New Games](${origin}/new-games) — Latest added HTML5 games`,
    `- [Blog & Guides](${origin}/blog) — Curated game guides and top lists`,
    `- [About](${origin}/about) | [FAQ](${origin}/faq) | [Developers](${origin}/developers) | [Contact](${origin}/contact) | [Privacy Policy](${origin}/privacy) | [Terms of Service](${origin}/terms)`,
    "",
    "## Top Popular Games",
    formatGameBullets(topGames, origin),
    "",
    "## Game Categories",
    categoryLines,
  ].join("\n");
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawPath = searchParams.get("path")?.trim() || "/";
  const pathname = rawPath === "/" ? "/" : rawPath.replace(/\/+$/, "");
  const query = searchParams.get("q")?.trim() ?? "";
  const origin = siteUrl();

  if (pathname === "/") {
    return markdownResponse(await renderHomeMarkdown(origin, query));
  }

  if (pathname === "/popular-games" || pathname === "/new-games") {
    const games = await getGames();
    const isNew = pathname === "/new-games";
    const list = isNew
      ? [...games].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30)
      : games.slice(0, 30);

    return markdownResponse(
      [
        `# ${isNew ? "New Games" : "Popular Games"} — ${SITE_NAME}`,
        "",
        `> ${SITE_DISAMBIGUATION}`,
        "",
        `- **Canonical URL:** ${origin}${pathname}`,
        "",
        formatGameBullets(list, origin),
      ].join("\n")
    );
  }

  const categoryMatch = pathname.match(/^\/category\/([^/]+)(?:\/page\/\d+)?$/);
  if (categoryMatch) {
    const slug = decodeURIComponent(categoryMatch[1]);
    const [games, categories] = await Promise.all([getGames(), getCategories()]);
    const categoryName = slugToCategory(slug, categories);

    if (!categoryName) {
      return markdownResponse(`# 404 — Category Not Found\n\n- [Home](${origin}/)`, 404);
    }

    const catGames = games.filter((g) => g.category === categoryName).slice(0, 30);
    return markdownResponse(
      [
        `# ${categoryName} Games — ${SITE_NAME}`,
        "",
        `> Play free ${categoryName} browser games instantly on ${SITE_NAME}. No downloads or accounts required.`,
        "",
        `- **Canonical URL:** ${origin}/category/${categorySlug(categoryName)}`,
        "",
        formatGameBullets(catGames, origin),
      ].join("\n")
    );
  }

  if (pathname.startsWith("/game/")) {
    const slug = decodeURIComponent(pathname.slice("/game/".length));
    const game = await getGameBySlug(slug);
    if (!game) {
      return markdownResponse(`# 404 — Game Not Found\n\n- [Home](${origin}/)`, 404);
    }

    return markdownResponse(
      [
        `# ${game.title}`,
        "",
        `- **Play URL:** ${origin}/game/${game.slug}`,
        `- **Category:** [${game.category}](${origin}/category/${categorySlug(game.category)})`,
        game.tags ? `- **Tags:** ${game.tags}` : "",
        "",
        "## Description",
        game.description || `Play ${game.title} free online on ${SITE_NAME}.`,
        "",
        game.instructions ? `## Controls & Instructions\n${game.instructions}` : "",
      ]
        .filter(Boolean)
        .join("\n")
    );
  }

  if (pathname === "/blog") {
    const posts = await getBlogPosts();
    return markdownResponse(
      [
        `# ${SITE_NAME} Blog & Game Guides`,
        "",
        `- **Canonical URL:** ${origin}/blog`,
        "",
        ...posts.map(
          (p) => `- [${p.title}](${origin}/blog/${p.slug}) (${p.category}) — ${p.description}`
        ),
      ].join("\n")
    );
  }

  if (pathname.startsWith("/blog/")) {
    const slug = decodeURIComponent(pathname.slice("/blog/".length));
    const post = await getBlogPost(slug);
    if (post) {
      const cleanedBody = post.content
        .replace(/\[\[(banner-1|banner-2|games|games-1|games-2)\]\]/g, "")
        .replace(/\n{3,}/g, "\n\n")
        .trim();

      return markdownResponse(
        [
          `# ${post.title}`,
          "",
          `- **Canonical URL:** ${origin}/blog/${post.slug}`,
          `- **Category:** ${post.category}`,
          `- **Published:** ${post.publishedAt}`,
          post.description ? `\n> ${post.description}` : "",
          "",
          post.keyTakeaways.length > 0
            ? `## Key Takeaways\n${post.keyTakeaways.map((k) => `- ${k}`).join("\n")}\n`
            : "",
          cleanedBody,
        ]
          .filter(Boolean)
          .join("\n")
      );
    }
  }

  const staticDoc = renderStaticInfoPage(pathname, origin);
  if (staticDoc) {
    return markdownResponse(staticDoc);
  }

  return markdownResponse(
    `# 404 — Page Not Found\n\nNo page exists at \`${pathname}\`.\n\n- [Home](${origin}/)\n- [LLMs Summary](${origin}/llms.txt)`,
    404
  );
}
