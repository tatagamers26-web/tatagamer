import type { MetadataRoute } from "next";

import { siteUrl, isAllowCrawl } from "@/lib/seo";

const DISALLOWED_PATHS = ["/api/", "/*?q=", "/*?page=", "/*?cat=", "/*?cat=*&page="];

const ALLOWED_BOTS = [
  "*",
  "Googlebot",
  "Bingbot",
  "Mediapartners-Google",
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "ClaudeBot",
  "anthropic-ai",
  "Google-Extended",
];

export default function robots(): MetadataRoute.Robots {
  const crawlAllow = isAllowCrawl();

  if (!crawlAllow) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  const origin = siteUrl();

  return {
    rules: ALLOWED_BOTS.map((userAgent) => ({
      userAgent,
      allow: "/",
      disallow: DISALLOWED_PATHS,
      other: {
        "Content-Signal": "search=yes, ai-input=yes, ai-train=no",
      },
    })),
    sitemap: `${origin}/sitemap.xml`,
    host: new URL(origin).host,
  };
}
