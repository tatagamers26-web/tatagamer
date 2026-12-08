import { getAllSitemapEntries, renderUrlSetXml } from "@/lib/sitemap";

export const revalidate = 3600;

export async function GET() {
  const entries = await getAllSitemapEntries();
  const xml = renderUrlSetXml(entries);
  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
