import type { Metadata } from "next";
import { OG_IMAGE, SITE_NAME, siteUrl } from "@/lib/seo";
import { getGames } from "@/lib/games";
import { getBlogPosts } from "@/lib/blog";
import { BlogHeader } from "@/components/blog/BlogHeader";
import { BlogCard } from "@/components/blog/BlogCard";
import { Footer } from "@/components/Footer";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Blog — Free Browser Game Guides, Reviews & Top Lists",
  description:
    "Explore game guides, top multiplayer picks, Chromebook performance reviews, and browser gaming news on the official TataGamer Blog.",
  alternates: { canonical: "/blog" },
  openGraph: {
    type: "website",
    url: "/blog",
    siteName: SITE_NAME,
    title: `Blog & Game Guides | ${SITE_NAME}`,
    description:
      "Explore game guides, top multiplayer picks, Chromebook performance reviews, and browser gaming news on TataGamer.",
    images: [{ url: OG_IMAGE, width: 1024, height: 1024, alt: `${SITE_NAME} Blog` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `Blog & Game Guides | ${SITE_NAME}`,
    description: "Game guides, top lists, reviews, and browser gaming news on TataGamer.",
    images: [OG_IMAGE],
  },
};

export default async function BlogIndexPage() {
  const [posts, games] = await Promise.all([getBlogPosts(), getGames().catch(() => [])]);
  const popularGames = games
    .slice(0, 12)
    .map((g) => ({ id: g.id, slug: g.slug, title: g.title, thumb: g.thumb }));

  const featuredPost = posts.find((p) => p.featured) ?? posts[0];
  const restPosts = featuredPost ? posts.filter((p) => p.slug !== featuredPost.slug) : posts;

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl() },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${siteUrl()}/blog` },
    ],
  };

  const collectionLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: `${SITE_NAME} Blog`,
    description:
      "Game guides, top lists, reviews, and instant HTML5 browser gaming insights.",
    url: `${siteUrl()}/blog`,
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: siteUrl(),
      logo: `${siteUrl()}/logo.png`,
    },
    blogPost: posts.map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      url: `${siteUrl()}/blog/${p.slug}`,
      datePublished: p.publishedAt,
      dateModified: p.updatedAt,
      image: `${siteUrl()}${p.mainBanner}`,
    })),
  };

  return (
    <div className="mx-auto w-full max-w-375 px-4 sm:px-8 lg:px-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([breadcrumbLd, collectionLd]).replace(/</g, "\\u003c"),
        }}
      />

      <BlogHeader popularGames={popularGames} />

      <main className="pb-10 space-y-8">
        {/* Hero Intro Card */}
        <section className="rounded-[28px] bg-white/95 p-6 sm:p-8 shadow-[0_6px_14px_rgba(6,55,59,0.12)]">
          <span className="inline-block rounded-full bg-teal-50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-teal-700 mb-2">
            Editorial &amp; Player Guides
          </span>
          <h1 className="text-2xl sm:text-4xl font-black text-[#06373b] tracking-tight">
            {SITE_NAME} Blog: Guides, Reviews &amp; Curated Lists
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-zinc-600 max-w-3xl leading-relaxed">
            Honest gameplay guides, verified control breakdowns, and hand-picked browser game recommendations tested across desktop, Chromebook, and mobile devices.
          </p>
        </section>

        {/* Featured Article (1420x600 Main Banner) */}
        {featuredPost && (
          <section aria-label="Featured Article">
            <BlogCard post={featuredPost} featured priority />
          </section>
        )}

        {/* Remaining Articles Grid */}
        {restPosts.length > 0 && (
          <section aria-label="Latest Articles" className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-black text-[#06373b]">
              Latest Stories
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {restPosts.map((post, idx) => (
                <BlogCard key={post.slug} post={post} priority={idx < 3} />
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer totalGames={games.length} />
    </div>
  );
}
