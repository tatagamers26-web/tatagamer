import { categorySlug, getGames, type Game } from "@/lib/games";
import {
  buildBentoTiles,
  GRID_BIG_SLOTS,
  GRID_PER_PAGE,
} from "@/lib/grid";

export interface PersonalizedTile {
  id: string;
  slug: string;
  title: string;
  thumb: string;
  category: string;
  span: number;
}

export interface PersonalizedGridResponse {
  category: string;
  categoryHref: string;
  matchedCount: number;
  tiles: PersonalizedTile[];
}

function parseCsvParam(raw: string | null, maxItems: number): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(",")) {
    const clean = part.trim().toLowerCase();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= maxItems) break;
  }
  return out;
}

function rankCategoryGames(games: Game[], preferredTags: string[]): Game[] {
  if (preferredTags.length === 0) return games;

  return games
    .map((game, index) => {
      const haystack = `${game.title} ${game.tags}`.toLowerCase();
      let tagHits = 0;
      for (const tag of preferredTags) {
        if (haystack.includes(tag)) tagHits += 1;
      }
      // Gentle deterministic boost for tag affinity while preserving popularity order.
      return { game, score: index - tagHits * 15, index };
    })
    .sort((a, b) => (a.score !== b.score ? a.score - b.score : a.index - b.index))
    .map((entry) => entry.game);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawCategory = searchParams.get("category")?.trim() ?? "";

  if (!rawCategory) {
    return Response.json(
      {
        category: "",
        categoryHref: "/",
        matchedCount: 0,
        tiles: [],
      } satisfies PersonalizedGridResponse,
      { status: 400 }
    );
  }

  const secondaryCategories = parseCsvParam(searchParams.get("secondary"), 3);
  const preferredTags = parseCsvParam(searchParams.get("tags"), 8);
  const totalNeeded = GRID_BIG_SLOTS + GRID_PER_PAGE;

  const allGames = await getGames();
  const primaryLower = rawCategory.toLowerCase();

  const rawPrimary = allGames.filter(
    (g) => g.category.toLowerCase() === primaryLower
  );

  if (rawPrimary.length === 0) {
    return Response.json(
      {
        category: rawCategory,
        categoryHref: `/category/${categorySlug(rawCategory)}`,
        matchedCount: 0,
        tiles: [],
      } satisfies PersonalizedGridResponse,
      {
        headers: {
          "Cache-Control": "public, max-age=300, s-maxage=1800",
        },
      }
    );
  }

  const canonicalCategory = rawPrimary[0].category;
  const rankedPrimary = rankCategoryGames(rawPrimary, preferredTags);

  const selected: Game[] = [];
  const seenIds = new Set<string>();

  const pushUnique = (list: Game[]) => {
    for (const g of list) {
      if (seenIds.has(g.id)) continue;
      seenIds.add(g.id);
      selected.push(g);
      if (selected.length >= totalNeeded) return true;
    }
    return false;
  };

  if (!pushUnique(rankedPrimary)) {
    for (const secLower of secondaryCategories) {
      if (secLower === primaryLower) continue;
      const secGames = allGames.filter((g) => g.category.toLowerCase() === secLower);
      if (pushUnique(secGames)) break;
    }
  }

  if (selected.length < totalNeeded) {
    pushUnique(allGames);
  }

  const featured = selected.slice(0, GRID_BIG_SLOTS);
  const standard = selected.slice(GRID_BIG_SLOTS, totalNeeded);
  const tiles: PersonalizedTile[] = buildBentoTiles(featured, standard).map(
    ({ game, span }) => ({
      id: game.id,
      slug: game.slug,
      title: game.title,
      thumb: game.thumb,
      category: game.category,
      span,
    })
  );

  return Response.json(
    {
      category: canonicalCategory,
      categoryHref: `/category/${categorySlug(canonicalCategory)}`,
      matchedCount: rawPrimary.length,
      tiles,
    } satisfies PersonalizedGridResponse,
    {
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=1800",
      },
    }
  );
}
