"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

type WebMcpTextContent = {
  type: "text";
  text: string;
};

type WebMcpResult = {
  content: WebMcpTextContent[];
};

type WebMcpTool = {
  name: string;
  description: string;
  inputSchema: {
    type: "object";
    properties: Record<string, unknown>;
    required?: string[];
  };
  annotations?: {
    readOnlyHint?: boolean;
  };
  execute: (input: Record<string, unknown>) => Promise<WebMcpResult> | WebMcpResult;
};

type ModelContextApi = {
  registerTool: (tool: WebMcpTool) => unknown;
  unregisterTool?: (name: string) => unknown;
};

function getModelContext(): ModelContextApi | null {
  if (typeof navigator === "undefined") return null;
  const nav = navigator as Navigator & { modelContext?: ModelContextApi };
  if (!nav.modelContext || typeof nav.modelContext.registerTool !== "function") {
    return null;
  }
  return nav.modelContext;
}

function textResult(payload: unknown): WebMcpResult {
  return {
    content: [{ type: "text", text: JSON.stringify(payload) }],
  };
}

function isSafeInternalPath(path: string): boolean {
  return path.startsWith("/") && !path.startsWith("//") && !path.includes("://");
}

/**
 * Registers WebMCP tools with `navigator.modelContext` on page load so
 * in-browser AI agents can search games, browse categories, and open pages.
 */
export function WebMcpTools() {
  const router = useRouter();
  const routerRef = useRef(router);

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    const mc = getModelContext();
    if (!mc) return;

    const tools: WebMcpTool[] = [
      {
        name: "search_games",
        description:
          "Search TataGamer's catalog of free HTML5 and WebGL browser games by title, category, or keyword.",
        inputSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "Search term such as a game title, genre, or keyword (e.g. 'racing', 'puzzle', 'stickman').",
            },
            limit: {
              type: "number",
              description: "Maximum number of matching games to return (1-60, default 12).",
            },
          },
          required: ["query"],
        },
        annotations: { readOnlyHint: true },
        execute: async (input) => {
          const query = typeof input.query === "string" ? input.query.trim() : "";
          if (!query) {
            return textResult({ error: "A non-empty 'query' string is required.", games: [] });
          }

          const rawLimit = typeof input.limit === "number" ? input.limit : Number(input.limit);
          const limit =
            Number.isFinite(rawLimit) && rawLimit > 0
              ? Math.min(60, Math.floor(rawLimit))
              : 12;

          try {
            const res = await fetch(
              `/api/search?q=${encodeURIComponent(query)}&limit=${limit}`
            );
            if (!res.ok) {
              return textResult({ error: `Search failed with status ${res.status}.`, games: [] });
            }
            const hits = (await res.json()) as Array<{
              id: string;
              slug: string;
              title: string;
              thumb: string;
            }>;
            return textResult({
              query,
              count: hits.length,
              games: hits.map((g) => ({
                id: g.id,
                slug: g.slug,
                title: g.title,
                url: `/game/${g.slug}`,
                thumb: g.thumb,
              })),
            });
          } catch {
            return textResult({ error: "Failed to reach search API.", games: [] });
          }
        },
      },
      {
        name: "get_games_by_category",
        description:
          "List popular TataGamer browser games for a category such as Racing, Puzzles, Action, .IO, 2 Player, 3D, Arcade, Shooting, Sports, or Stickman.",
        inputSchema: {
          type: "object",
          properties: {
            category: {
              type: "string",
              description: "Category name (e.g. 'Racing', 'Puzzles', 'Action', '.IO', '2 Player').",
            },
            tags: {
              type: "string",
              description: "Optional comma-separated tags to prioritize matching games.",
            },
          },
          required: ["category"],
        },
        annotations: { readOnlyHint: true },
        execute: async (input) => {
          const category = typeof input.category === "string" ? input.category.trim() : "";
          if (!category) {
            return textResult({ error: "A non-empty 'category' string is required.", games: [] });
          }

          const params = new URLSearchParams({ category });
          if (typeof input.tags === "string" && input.tags.trim()) {
            params.set("tags", input.tags.trim());
          }

          try {
            const res = await fetch(`/api/personalized?${params.toString()}`);
            if (!res.ok) {
              return textResult({
                error: `Category lookup failed with status ${res.status}.`,
                games: [],
              });
            }
            const data = (await res.json()) as {
              category: string;
              categoryHref: string;
              matchedCount: number;
              tiles: Array<{
                id: string;
                slug: string;
                title: string;
                thumb: string;
                category: string;
              }>;
            };
            return textResult({
              category: data.category,
              categoryUrl: data.categoryHref,
              matchedCount: data.matchedCount,
              games: data.tiles.map((g) => ({
                id: g.id,
                slug: g.slug,
                title: g.title,
                category: g.category,
                url: `/game/${g.slug}`,
                thumb: g.thumb,
              })),
            });
          } catch {
            return textResult({ error: "Failed to fetch category games.", games: [] });
          }
        },
      },
      {
        name: "open_game_or_page",
        description:
          "Navigate the browser to a TataGamer game page (/game/<slug>), category page (/category/<slug>), or section (/popular-games, /new-games, /blog, /).",
        inputSchema: {
          type: "object",
          properties: {
            path: {
              type: "string",
              description: "Relative TataGamer path starting with '/', e.g. '/game/hero-rescue-puzzle' or '/category/racing'.",
            },
          },
          required: ["path"],
        },
        annotations: { readOnlyHint: false },
        execute: (input) => {
          const path = typeof input.path === "string" ? input.path.trim() : "";
          if (!isSafeInternalPath(path)) {
            return textResult({
              error: "Path must be a safe internal TataGamer route starting with '/'.",
            });
          }
          routerRef.current.push(path);
          return textResult({ navigatedTo: path });
        },
      },
    ];

    const registered: string[] = [];
    for (const tool of tools) {
      try {
        mc.unregisterTool?.(tool.name);
      } catch {
        // Ignore if not previously registered
      }
      try {
        Promise.resolve(mc.registerTool(tool)).catch(() => {});
        registered.push(tool.name);
      } catch {
        // Ignore browser-specific registration errors so UI never breaks
      }
    }

    return () => {
      for (const name of registered) {
        try {
          mc.unregisterTool?.(name);
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  return null;
}
