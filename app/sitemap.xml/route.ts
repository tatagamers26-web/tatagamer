import { getSitemapIndexDescriptors, renderSitemapIndexXml } from "@/lib/sitemap";

export const revalidate = 3600;

export async function GET() {
  const descriptors = await getSitemapIndexDescriptors();
  const xml = renderSitemapIndexXml(descriptors);
  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
