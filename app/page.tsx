
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import {
  getCategories,
  getCatalogLastModified,
  getCategoryCounts,
  getGames,
  categorySlug,
  type Game,
} from "@/lib/games";
import { SearchDialog } from "./search-dialog";
import { Icon } from "./ui-icon";
import {
  CAT_ICON,
  HOMEPAGE_FAQS,
  SITE_DISAMBIGUATION,
  SITE_NAME,
  siteUrl,
} from "@/lib/seo";
import { Footer } from "@/components/Footer";
import { RecentlyPlayed } from "@/components/RecentlyPlayed";
import { HomeCatalogClient } from "@/components/HomeCatalogClient";
import { T, TCat, TranslateStaticRegion } from "@/components/i18n/Trans";
import { LanguageSelector } from "@/components/i18n/LanguageSelector";
import {
  GameSliderSections,
  type SliderGameItem,
  type SliderSectionData,
} from "@/components/GameSliderSections";

import {
  buildBentoTiles,
  GRID_BIG_SLOTS,
  GRID_FEATURED_POOL,
  GRID_PER_PAGE,
} from "@/lib/grid";

export const revalidate = 3600;

const CELL = 100;
const GAP = 17;

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickFeatured(items: Game[], n: number, seedKey: string): Game[] {
  const copy = [...items];
  let state = hashSeed(seedKey) || 1;
  for (let i = copy.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}

function Tile({
  game,
  span,
  eager = false,
  highFetch = false,
}: {
  game: Game;
  span: number;
  eager?: boolean;
  highFetch?: boolean;
}) {
  return (
    <Link
      href={`/game/${game.slug}`}
      aria-label={`Play ${game.title}`}
      style={{ gridColumn: `span ${span}`, gridRow: `span ${span}` }}
      className="group relative overflow-hidden rounded-2xl bg-white/40 shadow-sm transition duration-200 hover:z-10 hover:-translate-y-1 hover:shadow-xl"
    >
      <Image
        src={game.thumb}
        alt={game.title}
        fill
        loading={eager ? "eager" : "lazy"}
        fetchPriority={highFetch ? "high" : undefined}
        sizes={`(max-width: 640px) ${span * 110}px, ${span * (CELL + GAP)}px`}
        className="object-cover transition duration-300 group-hover:scale-110"
      />
      <span className="pointer-events-none absolute inset-0 flex items-end bg-linear-to-t from-black/80 via-black/10 to-transparent p-2 opacity-0 transition group-hover:opacity-100">
        <span className={`font-bold leading-tight text-white ${span > 1 ? "text-sm" : "text-[10px]"}`}>
          {game.title}
        </span>
      </span>
    </Link>
  );
}

export default async function Home() {
  const [games, categories] = await Promise.all([getGames(), getCategories()]);
  const categoryCounts = await getCategoryCounts(games);
  const catalogLastMod = getCatalogLastModified(games);

  const featured = pickFeatured(
    games.slice(0, GRID_FEATURED_POOL),
    GRID_BIG_SLOTS,
    `${catalogLastMod}:${games.length}`
  );
  const featuredIds = new Set(featured.map((g) => g.id));
  const rest = games.filter((g) => !featuredIds.has(g.id));
  const pageGames = rest.slice(0, GRID_PER_PAGE);

  const tiles = buildBentoTiles(featured, pageGames);

  const searchPopular = games
    .slice(0, 12)
    .map((g) => ({ id: g.id, slug: g.slug, title: g.title, thumb: g.thumb }));

  const origin = siteUrl();
  const webPageLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${SITE_NAME} | Free Online Games - Play Now!`,
    description: SITE_DISAMBIGUATION,
    url: origin,
    dateModified: catalogLastMod,
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: ["h1", "main p", "#common-questions"],
    },
  };

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOMEPAGE_FAQS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  const gameListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Popular Free Browser Games on ${SITE_NAME}`,
    numberOfItems: games.length,
    itemListElement: games.slice(0, 12).map((g, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "VideoGame",
        name: g.title,
        url: `${origin}/game/${g.slug}`,
        image: g.thumb,
        genre: g.category,
        applicationCategory: "Game",
        operatingSystem: "Any (Web Browser)",
        isAccessibleForFree: true,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
    })),
  };

  const defaultTiles = tiles.map(({ game, span }, idx) => (
    <Tile
      key={game.id}
      game={game}
      span={span}
      eager
      highFetch={idx < 3}
    />
  ));

  const toSliderItems = (list: Game[]): SliderGameItem[] =>
    list.map((g) => ({
      id: g.id,
      slug: g.slug,
      title: g.title,
      thumb: g.thumb,
      category: g.category,
    }));

  const popularSliderList = games.slice(0, 20);
  const popularIds = new Set(popularSliderList.map((g) => g.id));
  const sortedNewest = [...games].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const filteredNew = sortedNewest.filter((g) => !popularIds.has(g.id)).slice(0, 20);
  const newSliderList = filteredNew.length > 0 ? filteredNew : sortedNewest.slice(0, 20);

  const playTogetherPool = [
    ...games.filter((g) => g.category === "2 Player"),
    ...games.filter((g) => g.category === "Multiplayer"),
    ...games.filter((g) => g.category === ".IO"),
  ];
  const seenTogether = new Set<string>();
  const playTogetherList: Game[] = [];
  for (const g of playTogetherPool) {
    if (seenTogether.has(g.id)) continue;
    seenTogether.add(g.id);
    playTogetherList.push(g);
    if (playTogetherList.length >= 20) break;
  }
  const resolvedPlayTogether =
    playTogetherList.length > 0 ? playTogetherList : games.slice(0, 20);

  const playTogetherHref = categories.includes("2 Player")
    ? `/category/${categorySlug("2 Player")}`
    : categories.includes("Multiplayer")
      ? `/category/${categorySlug("Multiplayer")}`
      : "/popular-games";

  const sliderSections: SliderSectionData[] = [
    {
      id: "popular-games",
      title: "Popular Games",
      href: "/popular-games",
      theme: "popular",
      games: toSliderItems(popularSliderList),
    },
    {
      id: "new-games",
      title: "New Games",
      href: "/new-games",
      theme: "new",
      games: toSliderItems(newSliderList),
    },
    {
      id: "play-together",
      title: "Play together",
      href: playTogetherHref,
      theme: "together",
      games: toSliderItems(resolvedPlayTogether),
    },
  ];

  return (
    <div className="w-full">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([webPageLd, faqLd, gameListLd]).replace(/</g, "\\u003c"),
        }}
      />

      <main className="w-full">
        <div className="mx-auto w-full max-w-[1854px] px-2.5">
          <div className="poki-grid">
            {/* Brand card */}
            <div className="flex h-(--cell) w-(--cell) flex-col items-center justify-center gap-1.5 rounded-[20px] bg-white shadow-[0_6px_10px_rgba(6,55,59,0.18)]">
              <Link
                href="/"
                className="group flex flex-col items-center justify-center"
                aria-label={SITE_NAME}
              >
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

            <Suspense fallback={defaultTiles}>
              <HomeCatalogClient>{defaultTiles}</HomeCatalogClient>
            </Suspense>

            {categories.map((c) => (
              <Link key={c} href={`/category/${categorySlug(c)}`} className="group">
                <span
                  className="flex h-(--cell) flex-col items-center justify-center gap-1.5 rounded-[20px] bg-white px-1 text-center shadow-[0_6px_10px_rgba(6,55,59,0.18)] transition duration-200 group-hover:-translate-y-1 group-hover:shadow-[0_10px_16px_rgba(6,55,59,0.24)]"
                >
                  <Icon
                    name={CAT_ICON[c] ?? "joystick"}
                    className="h-8 w-8 text-teal-950"
                  />
                  <span className="text-[11px] font-bold uppercase leading-tight text-teal-600">
                    <TCat name={c} />
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Poki-style colored horizontal slider sections */}
        <GameSliderSections sections={sliderSections} />

        {/* Full width prose, category navigation, and footer section aligned with grid */}
        <div className="mx-auto flex w-full max-w-[1854px] flex-col gap-(--grid-gap) px-2.5 my-(--grid-gap) pb-8">
          <RecentlyPlayed />

          {/* Editorial content */}
          <article className="w-full rounded-3xl bg-white p-5 sm:p-8 shadow-sm">
            <TranslateStaticRegion>
              <h1 className="text-2xl font-bold text-teal-950">
                Free Online Games on <span translate="no">{SITE_NAME}</span> - Play Now!
              </h1>

              <div className="mt-4 space-y-4 text-base leading-relaxed text-zinc-600">
                <p>
                  Every game here runs straight in your browser. Nothing to download, nothing to
                  install, no account to create. Just pick a game, wait a second or two, and play.
                  It works the same on a phone, a tablet, a school laptop or a desktop.
                </p>

                <p className="rounded-xl border border-teal-100 bg-teal-50/70 px-4 py-3 text-sm font-medium text-teal-950">
                  {SITE_DISAMBIGUATION}
                </p>

                <h2 className="pt-3 text-lg font-bold text-teal-950">How {SITE_NAME} works</h2>
                <p>
                  The homepage refreshes its featured games from our {games.length.toLocaleString()}-game
                  catalogue automatically, keeping top picks easy to reach. Below them sits the rest
                  of the catalogue in popularity order, newest and most-played first. Use the category
                  boxes to narrow things down, or the search box if you already know what you want. It
                  matches both game titles and tags, so searching &ldquo;zombie&rdquo; finds games that
                  never mention it in the title.
                </p>

                <h2 className="pt-3 text-lg font-bold text-teal-950">What you&apos;ll find here</h2>
                <ul className="space-y-2 pl-5">
                  <li className="list-disc">
                    <strong className="text-teal-950">Racing and driving:</strong> street
                    circuits, stunt ramps, parking challenges and truck simulators.
                  </li>
                  <li className="list-disc">
                    <strong className="text-teal-950">Puzzles:</strong> match-3, jigsaws, block
                    stacking and logic games for when you want to slow down and think.
                  </li>
                  <li className="list-disc">
                    <strong className="text-teal-950">Action and shooting:</strong> platformers,
                    survival runs, target practice and boss fights.
                  </li>
                  <li className="list-disc">
                    <strong className="text-teal-950">2 Player:</strong> split-keyboard games
                    you can play with someone next to you, no second device needed.
                  </li>
                  <li className="list-disc">
                    <strong className="text-teal-950">.IO and multiplayer:</strong> grow,
                    outlast and outmanoeuvre other players in real time.
                  </li>
                  <li className="list-disc">
                    <strong className="text-teal-950">Hypercasual:</strong> one-button games
                    that take five seconds to learn and a while to put down.
                  </li>
                </ul>

                <h2 className="pt-3 text-lg font-bold text-teal-950">Playing on a phone</h2>
                <p>
                  Most of the catalogue is built for touch, so tapping and swiping is all you need.
                  Games that expect arrow keys or WASD will say so in their instructions on the play
                  page, so those are worth saving for a laptop. Turning your phone sideways helps
                  on anything that scrolls horizontally, and every game runs full-screen if you want
                  the controls out of the way.
                </p>

                <section id="common-questions" className="pt-3 space-y-3">
                  <h2 className="text-lg font-bold text-teal-950">Common questions</h2>
                  {HOMEPAGE_FAQS.map((item) => (
                    <p key={item.q}>
                      <strong className="text-teal-950">{item.q}</strong> {item.a}
                    </p>
                  ))}
                </section>
              </div>
            </TranslateStaticRegion>
          </article>

          <nav className="w-full rounded-3xl bg-white p-5 shadow-sm">
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
              <Link href="/" className="font-semibold text-teal-700 hover:underline">
                <T k="allGames" /> ({games.length.toLocaleString()})
              </Link>
              <Link href="/blog" className="font-semibold text-[#009cff] hover:underline">
                <T k="footerBlogGuides" />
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
      </main>
    </div>
  );
}
