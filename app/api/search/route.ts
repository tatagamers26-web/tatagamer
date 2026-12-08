import { getGames, searchGames } from "@/lib/games";

const DEFAULT_LIMIT = 24;
const MAX_LIMIT = 60;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() ?? "";
  if (!q) return Response.json([]);

  const rawLimit = Number(searchParams.get("limit"));
  const limit = Number.isFinite(rawLimit) && rawLimit > 0
    ? Math.min(MAX_LIMIT, Math.floor(rawLimit))
    : DEFAULT_LIMIT;

  try {
    const hits = searchGames(await getGames(), q)
      .slice(0, limit)
      .map((g) => ({ id: g.id, slug: g.slug, title: g.title, thumb: g.thumb }));

    return Response.json(hits);
  } catch {
    return Response.json([]);
  }
}
