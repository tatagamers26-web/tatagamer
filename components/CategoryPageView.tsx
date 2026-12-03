import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  categorySlug,
  getCategories,
  getCategoryCounts,
  getGames,
  slugToCategory,
} from "@/lib/games";
import {
  buildCategoryTitle,
  CAT_ICON,
  getCategoryEditorial,
  OG_IMAGE,
  SITE_NAME,
  siteUrl,
} from "@/lib/seo";
import { CATEGORY_PER_PAGE } from "@/lib/sitemap";
import { Icon } from "@/app/ui-icon";
import { SearchDialog } from "@/app/search-dialog";
import { AdLeaderboard } from "@/app/ad-unit";
import { GameCard } from "@/components/GameCard";
import { Footer } from "@/components/Footer";
import { T, TCat, TranslateStaticRegion } from "@/components/i18n/Trans";
import { LanguageSelector } from "@/components/i18n/LanguageSelector";

function pageHref(slug: string, page: number): string {
  return page <= 1 ? `/category/${slug}` : `/category/${slug}/page/${page}`;
}

function getPaginationNumbers(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) pages.push("ellipsis");
  for (let p = left; p <= right; p++) {
    pages.push(p);
  }
  if (right < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export async function buildCategoryMetadata(
  slug: string,
  page = 1
): Promise<Metadata> {
  const [categories, games] = await Promise.all([getCategories(), getGames()]);
  const category = slugToCategory(slug, categories);
  if (!category) return { title: "Category not found" };

  const count = games.filter((g) => g.category === category).length;
  const totalPages = Math.max(1, Math.ceil(count / CATEGORY_PER_PAGE));
  if (page < 1 || page > totalPages) return { title: "Page not found" };

  const url = pageHref(slug, page);
  const title = buildCategoryTitle(category, page);
  const pageSuffix = page > 1 ? ` Page ${page} of ${totalPages}.` : "";
  const description = `Play ${count.toLocaleString()} free ${category.toLowerCase()} games online on ${SITE_NAME}. No download, no install, no account needed. Instant browser play.${pageSuffix}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title: `${title} | ${SITE_NAME}`,
      description,
      siteName: SITE_NAME,
      images: [
        {
          url: OG_IMAGE,
          width: 1024,
          height: 1024,
          alt: `${category} Games on ${SITE_NAME}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description,
      images: [OG_IMAGE],
    },
  };
}

export async function CategoryPageView({
  slug,
  page = 1,
}: {
  slug: string;
  page?: number;
}) {
  const [categories, games] = await Promise.all([getCategories(), getGames()]);
  const category = slugToCategory(slug, categories);
  if (!category) notFound();

  const categoryCounts = await getCategoryCounts(games);
  const categoryGames = games.filter((g) => g.category === category);
  const count = categoryGames.length;
  const totalPages = Math.max(1, Math.ceil(count / CATEGORY_PER_PAGE));

  if (!Number.isInteger(page) || page < 1 || page > totalPages) {
    notFound();
  }

  const start = (page - 1) * CATEGORY_PER_PAGE;
  const pageGames = categoryGames.slice(start, start + CATEGORY_PER_PAGE);

  const searchPopular = games
    .slice(0, 12)
    .map((g) => ({ id: g.id, slug: g.slug, title: g.title, thumb: g.thumb }));

  const origin = siteUrl();
  const breadcrumbElements: Record<string, unknown>[] = [
    { "@type": "ListItem", position: 1, name: "Home", item: origin },
    {
      "@type": "ListItem",
      position: 2,
      name: `${category} Games`,
      item: `${origin}/category/${slug}`,
    },
  ];
  if (page > 1) {
    breadcrumbElements.push({
      "@type": "ListItem",
      position: 3,
      name: `Page ${page}`,
      item: `${origin}/category/${slug}/page/${page}`,
    });
  }

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbElements,
  };

  const itemListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: page > 1 ? `Free ${category} Games — Page ${page}` : `Free ${category} Games`,
    description: `Showing ${pageGames.length} of ${count} free ${category.toLowerCase()} games on ${SITE_NAME}`,
    numberOfItems: pageGames.length,
    itemListElement: pageGames.map((g, i) => ({
      "@type": "ListItem",
      position: start + i + 1,
      name: g.title,
      url: `${origin}/game/${g.slug}`,
      image: g.thumb,
    })),
  };

  const catIcon = CAT_ICON[category] ?? "joystick";
  const editorial = getCategoryEditorial(category, count);
  const pageNumbers = getPaginationNumbers(page, totalPages);

  return (
    <div className="mx-auto w-full max-w-[1854px] px-2.5">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([breadcrumbLd, itemListLd]).replace(/</g, "\\u003c"),
        }}
      />

      <main>
        <div className="poki-grid">
          {/* Brand card */}
          <div className="relative">
            <div className="fixed top-(--grid-gap) z-30 flex h-(--cell) w-(--cell) flex-col items-center justify-center gap-1.5 rounded-[20px] bg-white shadow-[0_6px_10px_rgba(6,55,59,0.18)]">
              <Link href="/" className="group flex flex-col items-center justify-center" aria-label={SITE_NAME}>
                <Image
                  src="/logo.png"
                  alt={SITE_NAME}
                  width={322}
                  height={318}
                  className="h-11 sm:h-12 w-auto object-contain transition-transform group-hover:scale-105"
                  preload
                />
              </Link>
              <div className="flex gap-1">
                <Link href="/" aria-label="Home" className="grid h-6 w-6 sm:h-7 sm:w-7 place-items-center rounded-lg bg-zinc-100 text-teal-700 transition hover:bg-teal-100">
                  <Icon name="home" className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </Link>
                <SearchDialog popular={searchPopular} />
                <LanguageSelector variant="icon" />
              </div>
            </div>
          </div>

          {/* Category pills */}
          {categories.map((c) => {
            const active = c === category;
            return (
              <Link key={c} href={`/category/${categorySlug(c)}`} className="group">
                <span
                  className={`flex h-(--cell) flex-col items-center justify-center gap-1.5 rounded-[20px] px-1 text-center shadow-[0_6px_10px_rgba(6,55,59,0.18)] transition duration-200 group-hover:-translate-y-1 group-hover:shadow-[0_10px_16px_rgba(6,55,59,0.24)] ${
                    active ? "bg-teal-500" : "bg-white"
                  }`}
                >
                  <Icon name={CAT_ICON[c] ?? "joystick"} className={`h-8 w-8 ${active ? "text-white" : "text-teal-950"}`} />
                  <span className={`text-[11px] font-bold uppercase leading-tight ${active ? "text-white" : "text-teal-600"}`}>
                    <TCat name={c} />
                  </span>
                </span>
              </Link>
            );
          })}

          {/* Full-width content area */}
          <div className="col-span-full flex flex-col gap-(--grid-gap) w-full my-(--grid-gap) pb-8">
            {/* Hero strip */}
            <div className="w-full rounded-3xl bg-white p-5 sm:p-8 shadow-sm">
              <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-teal-600">
                <Link href="/" className="hover:underline" translate="no">{SITE_NAME}</Link>
                <span aria-hidden="true">›</span>
                {page > 1 ? (
                  <>
                    <Link href={`/category/${slug}`} className="hover:underline"><TCat name={category} /></Link>
                    <span aria-hidden="true">›</span>
                    <span className="text-teal-950">Page {page}</span>
                  </>
                ) : (
                  <span className="text-teal-950"><TCat name={category} /></span>
                )}
              </nav>

              <TranslateStaticRegion>
                <div className="flex items-center gap-3 mb-2">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-100 text-teal-600">
                    <Icon name={catIcon} className="h-7 w-7" />
                  </span>
                  <h1 className="text-2xl font-bold text-teal-950">
                    {page > 1
                      ? `Free ${category} Games - Page ${page} of ${totalPages}`
                      : `Free ${category} Games - Play Now Online`}
                  </h1>
                </div>
                <p className="text-base leading-relaxed text-zinc-600">
                  Showing {start + 1}–{start + pageGames.length} of {count.toLocaleString()} free{" "}
                  {category.toLowerCase()} games you can play instantly in your browser. No download,
                  no account, no install needed. Works on desktop, Chromebook, tablet, and phone.
                </p>
              </TranslateStaticRegion>
            </div>

            {/* Game grid (48 games max per page) */}
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-(--grid-gap)">
              {pageGames.map((g, idx) => (
                <GameCard
                  key={g.id}
                  id={g.id}
                  title={g.title}
                  slug={g.slug}
                  thumbnail={g.thumb}
                  category={g.category}
                  priority={idx < 12}
                />
              ))}
            </div>

            {/* Visible crawlable pagination */}
            {totalPages > 1 && (
              <nav
                aria-label="Pagination"
                className="flex flex-wrap items-center justify-center gap-2 rounded-3xl bg-white px-4 py-4 shadow-sm"
              >
                {page > 1 ? (
                  <Link
                    href={pageHref(slug, page - 1)}
                    rel="prev"
                    className="rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs sm:text-sm font-bold text-teal-950 transition hover:border-teal-400 hover:bg-teal-50"
                  >
                    &larr; Previous
                  </Link>
                ) : (
                  <span
                    aria-disabled="true"
                    className="rounded-xl border border-zinc-100 bg-zinc-50/50 px-3.5 py-2 text-xs sm:text-sm font-bold text-zinc-400"
                  >
                    &larr; Previous
                  </span>
                )}

                {pageNumbers.map((item, idx) =>
                  item === "ellipsis" ? (
                    <span key={`e-${idx}`} className="px-2 text-sm font-bold text-zinc-400">
                      &hellip;
                    </span>
                  ) : item === page ? (
                    <span
                      key={item}
                      aria-current="page"
                      className="grid min-w-9 place-items-center rounded-xl bg-teal-600 px-3 py-2 text-xs sm:text-sm font-extrabold text-white shadow-xs"
                    >
                      {item}
                    </span>
                  ) : (
                    <Link
                      key={item}
                      href={pageHref(slug, item)}
                      className="grid min-w-9 place-items-center rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-teal-950 transition hover:border-teal-400 hover:bg-teal-50"
                    >
                      {item}
                    </Link>
                  )
                )}

                {page < totalPages ? (
                  <Link
                    href={pageHref(slug, page + 1)}
                    rel="next"
                    className="rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs sm:text-sm font-bold text-teal-950 transition hover:border-teal-400 hover:bg-teal-50"
                  >
                    Next &rarr;
                  </Link>
                ) : (
                  <span
                    aria-disabled="true"
                    className="rounded-xl border border-zinc-100 bg-zinc-50/50 px-3.5 py-2 text-xs sm:text-sm font-bold text-zinc-400"
                  >
                    Next &rarr;
                  </span>
                )}
              </nav>
            )}

            <AdLeaderboard />

            {/* Editorial SEO article (120–180 words tailored to category) */}
            <article className="w-full rounded-3xl bg-white p-5 sm:p-8 shadow-sm">
              <TranslateStaticRegion>
                <h2 className="text-xl font-bold text-teal-950 mb-4">
                  About {category} Games on <span translate="no">{SITE_NAME}</span>
                </h2>
                <div className="space-y-3 text-base leading-relaxed text-zinc-600">
                  <p>{editorial.lead}</p>
                  <p>
                    {editorial.body}{" "}
                    <Link href="/" className="font-semibold text-teal-700 hover:underline">
                      Return to the full games catalogue
                    </Link>
                    .
                  </p>
                </div>
              </TranslateStaticRegion>
            </article>

            {/* Category nav with real counts */}
            <nav aria-label="All Game Categories" className="w-full rounded-3xl bg-white p-5 shadow-sm">
              <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                <Link href="/" className="font-semibold text-teal-700 hover:underline">
                  <T k="allGames" /> ({games.length.toLocaleString()})
                </Link>
                {categories.map((c) => (
                  <Link key={c} href={`/category/${categorySlug(c)}`} className="text-teal-700 hover:underline">
                    <TCat name={c} /> ({(categoryCounts[c] ?? 0).toLocaleString()})
                  </Link>
                ))}
              </div>
            </nav>

            <Footer totalGames={games.length} categoryCounts={categoryCounts} />
          </div>
        </div>
      </main>
    </div>
  );
}
