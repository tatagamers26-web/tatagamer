import { getSitemapShardEntries, renderUrlSetXml } from "@/lib/sitemap";

export const revalidate = 3600;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const match = id.match(/^(\d+)\.xml$/);
  if (!match) {
    return new Response("Not Found", { status: 404 });
  }

  const shardId = Number(match[1]);
  const entries = await getSitemapShardEntries(shardId);
  if (!entries) {
    return new Response("Not Found", { status: 404 });
  }

  const xml = renderUrlSetXml(entries);
  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
