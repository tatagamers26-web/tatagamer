import type { Metadata } from "next";
import { getCategories, getCategoryCounts, getGames } from "@/lib/games";
import { OG_IMAGE, SITE_NAME } from "@/lib/seo";
import { CollectionPageView } from "@/components/CollectionPageView";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Popular Games - Play Free Online",
  description: `Play the most popular free browser games on ${SITE_NAME}. Instant HTML5 and WebGL games with no downloads, no installs, and no account required.`,
  alternates: { canonical: "/popular-games" },
  openGraph: {
    type: "website",
    url: "/popular-games",
    title: `Popular Games - Play Free Online | ${SITE_NAME}`,
    description: `Play the most popular free browser games on ${SITE_NAME}.`,
    siteName: SITE_NAME,
    images: [{ url: OG_IMAGE, width: 1024, height: 1024, alt: `Popular Games on ${SITE_NAME}` }],
  },
};

export default async function PopularGamesPage() {
  const [games, categories] = await Promise.all([getGames(), getCategories()]);
  const categoryCounts = await getCategoryCounts(games);
  const popularGames = games.slice(0, 60);
  const searchPopular = games
    .slice(0, 12)
    .map((g) => ({ id: g.id, slug: g.slug, title: g.title, thumb: g.thumb }));

  return (
    <CollectionPageView
      title={`Popular Games on ${SITE_NAME}`}
      heading="Popular Games - Play Free Online"
      description={`Explore the top ${popularGames.length} most-played browser games on ${SITE_NAME}. Zero downloads, zero installs — click any title to play right away.`}
      breadcrumbLabel="Popular Games"
      canonicalPath="/popular-games"
      iconName="trophy"
      games={popularGames}
      totalCatalogCount={games.length}
      categories={categories}
      categoryCounts={categoryCounts}
      searchPopular={searchPopular}
    />
  );
}
