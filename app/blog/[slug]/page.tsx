import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SITE_NAME, siteUrl } from "@/lib/seo";
import { getGames } from "@/lib/games";
import {
  blogCategorySlug,
  getBlogPost,
  getBlogPosts,
  getBlogSlidersForPost,
} from "@/lib/blog";
import { BlogHeader } from "@/components/blog/BlogHeader";
import { BlogArticleBody } from "@/components/blog/BlogArticleBody";
import { BlogCard } from "@/components/blog/BlogCard";
import { AdLeaderboard, AdUnit } from "@/app/ad-unit";
import { Footer } from "@/components/Footer";
import { TranslateStaticRegion } from "@/components/i18n/Trans";

export const revalidate = 3600;

export async function generateStaticParams() {
  const posts = await getBlogPosts();
  return posts.map((p) => ({ slug: p.slug }));
}

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export async function generateMetadata({
  params,
}: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPost(slug);
  if (!post) return { title: "Article Not Found" };

  const url = `${siteUrl()}/blog/${post.slug}`;
  const ogImg = `${siteUrl()}${post.mainBanner}`;
  const seoTitle = post.metaTitle || post.title;
  const isDefaultOg = post.mainBanner === "/og-default.jpg";

  return {
    title: post.metaTitle ? { absolute: post.metaTitle } : post.title,
    description: post.description,
    keywords: post.tags,
    authors: [{ name: post.author }],
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      siteName: SITE_NAME,
      title: seoTitle,
      description: post.description,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [post.author],
      images: [
        {
          url: ogImg,
          width: isDefaultOg ? 1024 : 1420,
          height: isDefaultOg ? 1024 : 600,
          alt: post.mainBannerAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: seoTitle,
      description: post.description,
      images: [ogImg],
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = await getBlogPost(slug);
  if (!post) notFound();

  const [allPosts, games, { slider1Games, slider2Games }] = await Promise.all([
    getBlogPosts(),
    getGames().catch(() => []),
    getBlogSlidersForPost(post, 12),
  ]);

  const popularGames = games
    .slice(0, 12)
    .map((g) => ({ id: g.id, slug: g.slug, title: g.title, thumb: g.thumb }));

  const relatedPosts = allPosts.filter((p) => p.slug !== post.slug).slice(0, 3);
  const canonicalUrl = `${siteUrl()}/blog/${post.slug}`;
  const schemaImages = [post.mainBanner, post.banner1, post.banner2]
    .filter(Boolean)
    .map((src) => `${siteUrl()}${src}`);

  const articleLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    image: schemaImages,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: {
      "@type": "Organization",
      name: post.author,
      url: `${siteUrl()}/about`,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: siteUrl(),
      logo: {
        "@type": "ImageObject",
        url: `${siteUrl()}/logo.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl,
    },
    articleSection: post.category,
    keywords: post.tags.join(", "),
  };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl() },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${siteUrl()}/blog` },
      {
        "@type": "ListItem",
        position: 3,
        name: post.category,
        item: `${siteUrl()}/blog/category/${blogCategorySlug(post.category)}`,
      },
      { "@type": "ListItem", position: 4, name: post.title, item: canonicalUrl },
    ],
  };

  const jsonLdList: unknown[] = [articleLd, breadcrumbLd];
  if (post.faqs.length > 0) {
    jsonLdList.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: post.faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    });
  }

  return (
    <div className="mx-auto w-full max-w-375 px-4 sm:px-8 lg:px-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLdList).replace(/</g, "\\u003c"),
        }}
      />

      <BlogHeader activeCategory={post.category} popularGames={popularGames} />

      <main className="pb-10 space-y-10">
        {/* Main White Article Container (1420px max width with left/right breathing room) */}
        <article className="mx-auto w-full max-w-355 rounded-[28px] sm:rounded-4xl bg-white p-5 sm:p-8 lg:p-10 shadow-[0_8px_24px_rgba(6,55,59,0.14)]">
          <TranslateStaticRegion>
            {/* Header Block aligned cleanly to the 950px content rhythm */}
          <header className="mx-auto w-full max-w-237.5 mb-7 sm:mb-8">
            <nav
              aria-label="Breadcrumb"
              className="mb-4 flex flex-wrap items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-teal-700"
            >
              <Link href="/" className="hover:underline">{SITE_NAME}</Link>
              <span aria-hidden="true">&rsaquo;</span>
              <Link href="/blog" className="hover:underline">Blog</Link>
              <span aria-hidden="true">&rsaquo;</span>
              <Link href={`/blog/category/${blogCategorySlug(post.category)}`} className="hover:underline">
                {post.category}
              </Link>
            </nav>

            <div className="flex flex-wrap items-center gap-2.5 mb-3">
              <Link
                href={`/blog/category/${blogCategorySlug(post.category)}`}
                className="rounded-full bg-teal-50 border border-teal-100 px-3 py-1 text-xs font-extrabold text-teal-700 hover:bg-teal-100 transition"
              >
                {post.category}
              </Link>
              <span className="text-xs font-bold text-zinc-500">
                {post.readingMinutes} min read
              </span>
              <span aria-hidden="true" className="text-zinc-300">&bull;</span>
              <time dateTime={post.updatedAt} className="text-xs font-bold text-zinc-500">
                Updated {formatDate(post.updatedAt)}
              </time>
            </div>

            <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-black text-[#06373b] leading-[1.15] tracking-tight">
              {post.title}
            </h1>

            <p className="mt-3.5 text-base sm:text-lg text-zinc-600 leading-relaxed font-medium">
              {post.description}
            </p>

            {/* Author Row */}
            <div className="mt-5 flex items-center gap-3 pt-4 border-t border-zinc-100">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#06373b] text-sm font-black text-[#4fdfe8]">
                TG
              </div>
              <div>
                <div className="text-sm font-extrabold text-[#06373b]">{post.author}</div>
                <div className="text-xs font-medium text-zinc-500">{post.authorRole}</div>
              </div>
            </div>
          </header>

          {/* ── 1. MAIN BANNER (1420 × 600px, shown once custom banner is added) ── */}
          {post.mainBanner && post.mainBanner !== "/og-default.jpg" && (
            <figure className="mx-auto w-full max-w-355 mb-8 sm:mb-10">
              <div className="relative w-full aspect-1420/600 overflow-hidden rounded-[20px] sm:rounded-3xl bg-slate-900 border border-teal-100/80 shadow-[0_8px_20px_rgba(6,55,59,0.12)]">
                <Image
                  src={post.mainBanner}
                  alt={post.mainBannerAlt}
                  width={1420}
                  height={600}
                  preload
                  sizes="(max-width: 1500px) 100vw, 1420px"
                  className="h-full w-full object-cover"
                />
              </div>
            </figure>
          )}

          {/* ── 2. SYNCHRONIZED 950px CONTENT + 950×500 INNER BANNERS ─────── */}
          <div className="mx-auto w-full max-w-237.5">
            {/* Key Takeaways / Answer-First Box (GEO + AEO) */}
            {post.keyTakeaways.length > 0 && (
              <section
                aria-label="Key Takeaways"
                className="mb-8 rounded-[22px] border border-teal-100 bg-teal-50/70 p-5 sm:p-6"
              >
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-teal-800 mb-3">
                  Key Takeaways
                </h2>
                <ul className="space-y-2 text-sm sm:text-base font-medium text-[#06373b] list-disc pl-5 marker:text-teal-600">
                  {post.keyTakeaways.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </section>
            )}

            {/* Table of Contents (Jump Links) */}
            {post.headings.filter((h) => h.level === 2).length >= 2 && (
              <nav
                aria-label="Article Contents"
                className="mb-8 rounded-[20px] border border-zinc-100 bg-zinc-50/70 p-5"
              >
                <div className="text-xs font-extrabold uppercase tracking-wider text-zinc-500 mb-2.5">
                  In This Guide
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm font-bold text-[#06373b]">
                  {post.headings
                    .filter((h) => h.level === 2)
                    .map((h) => (
                      <li key={h.id}>
                        <a href={`#${h.id}`} className="hover:text-[#009cff] transition-colors">
                          &rarr; {h.text}
                        </a>
                      </li>
                    ))}
                </ul>
              </nav>
            )}

            {/* Synchronized Markdown Body + Dual Game Sliders + Inner Banners */}
            <BlogArticleBody
              post={post}
              slider1Games={slider1Games}
              slider2Games={slider2Games}
            />

            {/* Optional AdSense Medium Rectangle inside 950px column (hidden until slotId provided) */}
            <div className="my-8 flex justify-center">
              <AdUnit variant="medium-rect" />
            </div>

            {/* Post-Specific FAQ Section (AEO) */}
            {post.faqs.length > 0 && (
              <section
                aria-label="Frequently Asked Questions"
                className="mt-10 rounded-3xl border border-teal-100 bg-teal-50/40 p-5 sm:p-7"
              >
                <h2 className="text-xl sm:text-2xl font-black text-[#06373b] mb-4">
                  Frequently Asked Questions
                </h2>
                <div className="space-y-4">
                  {post.faqs.map((item, i) => (
                    <div
                      key={i}
                      className="rounded-2xl bg-white p-4 sm:p-5 border border-teal-100/70 shadow-xs"
                    >
                      <h3 className="text-base font-extrabold text-[#06373b]">{item.q}</h3>
                      <p className="mt-1.5 text-sm sm:text-base text-zinc-600 leading-relaxed">
                        {item.a}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Tags */}
            {post.tags.length > 0 && (
              <div className="mt-8 pt-6 border-t border-zinc-100 flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-zinc-400 mr-1">
                  Topics:
                </span>
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-bold text-[#06373b]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* E-E-A-T Author Box */}
            <section
              aria-label="About the Author"
              className="mt-8 rounded-3xl bg-slate-950 p-6 sm:p-7 text-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
            >
              <div className="flex items-start sm:items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-500/20 border border-teal-400/30 text-base font-black text-[#4fdfe8]">
                  TG
                </div>
                <div>
                  <div className="text-base font-extrabold text-white">{post.author}</div>
                  <p className="mt-1 text-xs sm:text-sm text-slate-400 max-w-xl leading-relaxed">
                    Our editorial curators test browser games across Windows, macOS, Chromebooks, and mobile devices to verify controls, safety, and loading speed.
                  </p>
                </div>
              </div>
              <Link
                href="/about"
                className="shrink-0 inline-flex items-center justify-center rounded-full bg-[#009cff] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-sky-600 transition"
              >
                Editorial Standards &rarr;
              </Link>
            </section>
          </div>
          </TranslateStaticRegion>
        </article>

        {/* Ad Leaderboard */}
        <AdLeaderboard />

        {/* Related Stories */}
        {relatedPosts.length > 0 && (
          <section aria-label="More Articles" className="mx-auto w-full max-w-355 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl sm:text-2xl font-black text-[#06373b]">
                More From {SITE_NAME} Blog
              </h2>
              <Link href="/blog" className="text-xs sm:text-sm font-extrabold text-[#06373b] hover:text-[#009cff] underline">
                All articles &rarr;
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedPosts.map((rel) => (
                <BlogCard key={rel.slug} post={rel} />
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer totalGames={games.length} />
    </div>
  );
}
