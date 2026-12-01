import type { Metadata } from "next";
import { getCategories, getCategoryCounts, getGames } from "@/lib/games";
import { OG_IMAGE, SITE_NAME } from "@/lib/seo";
import { CollectionPageView } from "@/components/CollectionPageView";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "New Games - Play Free Online",
  description: `Discover fresh new browser games added to ${SITE_NAME}. Play instant HTML5 and WebGL games free online with no downloads or sign-ups.`,
  alternates: { canonical: "/new-games" },
  openGraph: {
    type: "website",
    url: "/new-games",
    title: `New Games - Play Free Online | ${SITE_NAME}`,
    description: `Discover fresh new browser games on ${SITE_NAME}.`,
    siteName: SITE_NAME,
    images: [{ url: OG_IMAGE, width: 1024, height: 1024, alt: `New Games on ${SITE_NAME}` }],
  },
};

export default async function NewGamesPage() {
  const [games, categories] = await Promise.all([getGames(), getCategories()]);
  const categoryCounts = await getCategoryCounts(games);

  const popularIds = new Set(games.slice(0, 20).map((g) => g.id));
  const sortedByNewest = [...games].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const newGames = sortedByNewest.filter((g) => !popularIds.has(g.id)).slice(0, 60);

  const searchPopular = games
    .slice(0, 12)
    .map((g) => ({ id: g.id, slug: g.slug, title: g.title, thumb: g.thumb }));

  return (
    <CollectionPageView
      title={`New Games on ${SITE_NAME}`}
      heading="New Games - Play Free Online"
      description={`Browse ${newGames.length} fresh browser games on ${SITE_NAME}. Play instantly on desktop, Chromebook, tablet, or phone with no downloads.`}
      breadcrumbLabel="New Games"
      canonicalPath="/new-games"
      iconName="sparkle"
      games={newGames}
      totalCatalogCount={games.length}
      categories={categories}
      categoryCounts={categoryCounts}
      searchPopular={searchPopular}
    />
  );
}
