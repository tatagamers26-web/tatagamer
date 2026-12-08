import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OG_IMAGE, SITE_NAME, siteUrl } from "@/lib/seo";
import { getGames } from "@/lib/games";
import {
  BLOG_CATEGORIES,
  blogCategorySlug,
  getBlogPostsByCategory,
  slugToBlogCategory,
} from "@/lib/blog";
import { BlogHeader } from "@/components/blog/BlogHeader";
import { BlogCard } from "@/components/blog/BlogCard";
import { Footer } from "@/components/Footer";

export const revalidate = 3600;

export async function generateStaticParams() {
  return BLOG_CATEGORIES.map((c) => ({ category: blogCategorySlug(c) }));
}

interface BlogCategoryPageProps {
  params: Promise<{ category: string }>;
}

export async function generateMetadata({
  params,
}: BlogCategoryPageProps): Promise<Metadata> {
  const { category: slug } = await params;
  const category = slugToBlogCategory(slug);
  if (!category) return { title: "Blog Category Not Found" };

  return {
    title: `${category} — Blog & Browser Game Guides`,
    description: `Read ${category.toLowerCase()} from the ${SITE_NAME} editorial team. Tips, curated picks, and browser gaming guides.`,
    alternates: { canonical: `/blog/category/${slug}` },
    openGraph: {
      type: "website",
      url: `/blog/category/${slug}`,
      siteName: SITE_NAME,
      title: `${category} | ${SITE_NAME} Blog`,
      description: `Read ${category.toLowerCase()} from the ${SITE_NAME} editorial team.`,
      images: [{ url: OG_IMAGE, width: 1024, height: 1024, alt: `${category} on ${SITE_NAME} Blog` }],
    },
  };
}

export default async function BlogCategoryPage({ params }: BlogCategoryPageProps) {
  const { category: slug } = await params;
  const category = slugToBlogCategory(slug);
  if (!category) notFound();

  const [posts, games] = await Promise.all([
    getBlogPostsByCategory(category),
    getGames().catch(() => []),
  ]);

  const popularGames = games
    .slice(0, 12)
    .map((g) => ({ id: g.id, slug: g.slug, title: g.title, thumb: g.thumb }));

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl() },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${siteUrl()}/blog` },
      { "@type": "ListItem", position: 3, name: category, item: `${siteUrl()}/blog/category/${slug}` },
    ],
  };

  return (
    <div className="mx-auto w-full max-w-375 px-4 sm:px-8 lg:px-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbLd).replace(/</g, "\\u003c"),
        }}
      />

      <BlogHeader activeCategory={category} popularGames={popularGames} />

      <main className="pb-10 space-y-8">
        <section className="rounded-[28px] bg-white/95 p-6 sm:p-8 shadow-[0_6px_14px_rgba(6,55,59,0.12)]">
          <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-teal-700">
            <Link href="/" className="hover:underline">{SITE_NAME}</Link>
            <span aria-hidden="true">&rsaquo;</span>
            <Link href="/blog" className="hover:underline">Blog</Link>
            <span aria-hidden="true">&rsaquo;</span>
            <span className="text-[#06373b]">{category}</span>
          </nav>

          <h1 className="text-2xl sm:text-4xl font-black text-[#06373b] tracking-tight">
            {category}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-zinc-600">
            {posts.length} {posts.length === 1 ? "article" : "articles"} in {category}.
          </p>
        </section>

        {posts.length === 0 ? (
          <div className="rounded-[28px] bg-white p-10 text-center shadow-sm">
            <h2 className="text-xl font-extrabold text-[#06373b]">
              No articles in {category} yet
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              Explore our other guides and top browser game lists in the meantime.
            </p>
            <Link
              href="/blog"
              className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#009cff] px-5 py-2.5 text-xs font-extrabold text-white shadow hover:bg-sky-600 transition"
            >
              View All Articles &rarr;
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post, idx) => (
              <BlogCard key={post.slug} post={post} priority={idx < 3} />
            ))}
          </div>
        )}
      </main>

      <Footer totalGames={games.length} />
    </div>
  );
}
