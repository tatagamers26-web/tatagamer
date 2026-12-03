import Image from "next/image";
import Link from "next/link";
import { categorySlug, type Game } from "@/lib/games";
import { CAT_ICON, SITE_NAME, siteUrl } from "@/lib/seo";
import { Icon } from "@/app/ui-icon";
import { SearchDialog, type SearchGame } from "@/app/search-dialog";
import { AdLeaderboard } from "@/app/ad-unit";
import { GameCard } from "@/components/GameCard";
import { Footer } from "@/components/Footer";
import { T, TCat, TranslateStaticRegion } from "@/components/i18n/Trans";
import { LanguageSelector } from "@/components/i18n/LanguageSelector";

interface CollectionPageViewProps {
  title: string;
  heading: string;
  description: string;
  breadcrumbLabel: string;
  canonicalPath: string;
  iconName: string;
  games: Game[];
  totalCatalogCount: number;
  categories: string[];
  categoryCounts: Record<string, number>;
  searchPopular: SearchGame[];
}

export async function CollectionPageView({
  title,
  heading,
  description,
  breadcrumbLabel,
  canonicalPath,
  iconName,
  games,
  totalCatalogCount,
  categories,
  categoryCounts,
  searchPopular,
}: CollectionPageViewProps) {
  const origin = siteUrl();

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: origin },
      {
        "@type": "ListItem",
        position: 2,
        name: breadcrumbLabel,
        item: `${origin}${canonicalPath}`,
      },
    ],
  };

  const itemListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: title,
    description,
    numberOfItems: games.length,
    itemListElement: games.map((g, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: g.title,
      url: `${origin}/game/${g.slug}`,
      image: g.thumb,
    })),
  };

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
          <div className="flex h-(--cell) w-(--cell) flex-col items-center justify-center gap-1.5 rounded-[20px] bg-white shadow-[0_6px_10px_rgba(6,55,59,0.18)]">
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
              <Link
                href="/"
                aria-label="Home"
                className="grid h-6 w-6 sm:h-7 sm:w-7 place-items-center rounded-lg bg-zinc-100 text-teal-700 transition hover:bg-teal-100"
              >
                <Icon name="home" className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </Link>
              <SearchDialog popular={searchPopular} />
              <LanguageSelector variant="icon" />
            </div>
          </div>

          {/* Category pills */}
          {categories.map((c) => (
            <Link key={c} href={`/category/${categorySlug(c)}`} className="group">
              <span className="flex h-(--cell) flex-col items-center justify-center gap-1.5 rounded-[20px] bg-white px-1 text-center shadow-[0_6px_10px_rgba(6,55,59,0.18)] transition duration-200 group-hover:-translate-y-1 group-hover:shadow-[0_10px_16px_rgba(6,55,59,0.24)]">
                <Icon name={CAT_ICON[c] ?? "joystick"} className="h-8 w-8 text-teal-950" />
                <span className="text-[11px] font-bold uppercase leading-tight text-teal-600">
                  <TCat name={c} />
                </span>
              </span>
            </Link>
          ))}

          {/* Full-width content area */}
          <div className="col-span-full flex flex-col gap-(--grid-gap) w-full my-(--grid-gap) pb-8">
            <div className="w-full rounded-3xl bg-white p-5 sm:p-8 shadow-sm">
              <TranslateStaticRegion>
                <nav
                  aria-label="Breadcrumb"
                  className="mb-3 flex flex-wrap items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-teal-600"
                >
                  <Link href="/" className="hover:underline" translate="no">
                    {SITE_NAME}
                  </Link>
                  <span aria-hidden="true">›</span>
                  <span className="text-teal-950">{breadcrumbLabel}</span>
                </nav>

                <div className="mb-2 flex items-center gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-100 text-teal-600">
                    <Icon name={iconName} className="h-7 w-7" />
                  </span>
                  <h1 className="text-2xl font-bold text-teal-950">{heading}</h1>
                </div>
                <p className="text-base leading-relaxed text-zinc-600">{description}</p>
              </TranslateStaticRegion>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-(--grid-gap)">
              {games.map((g, idx) => (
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

            <AdLeaderboard />

            <nav aria-label="All Game Categories" className="w-full rounded-3xl bg-white p-5 shadow-sm">
              <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                <Link href="/" className="font-semibold text-teal-700 hover:underline">
                  <T k="allGames" /> ({totalCatalogCount.toLocaleString()})
                </Link>
                {categories.map((c) => (
                  <Link
                    key={c}
                    href={`/category/${categorySlug(c)}`}
                    className="text-teal-700 hover:underline"
                  >
                    <TCat name={c} /> ({(categoryCounts[c] ?? 0).toLocaleString()})
                  </Link>
                ))}
              </div>
            </nav>

            <Footer totalGames={totalCatalogCount} categoryCounts={categoryCounts} />
          </div>
        </div>
      </main>
    </div>
  );
}
