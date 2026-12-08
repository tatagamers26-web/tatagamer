import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";

import {
  categorySlug,
  getCategories,
  getCategoryCounts,
  getGame,
  getGameBySlug,
  getGames,
  type Game,
} from "@/lib/games";
import {
  analyzeGameAttributes,
  buildGameDescription,
  buildGameTitle,
  CAT_ICON,
  SITE_NAME,
  siteUrl,
} from "@/lib/seo";
import { Icon } from "@/app/ui-icon";
import { GameContainer } from "@/components/GameContainer";
import { GameComments } from "@/components/GameComments";
import { GameCard } from "@/components/GameCard";
import { Footer } from "@/components/Footer";
import { SearchDialog } from "@/app/search-dialog";
import { AdUnit, AdLeaderboard } from "@/app/ad-unit";
import { T, TCat, TranslateStaticRegion, TransText } from "@/components/i18n/Trans";
import { LanguageSelector } from "@/components/i18n/LanguageSelector";

export const revalidate = 3600;

export async function generateStaticParams() {
  try {
    const games = await getGames();
    return games.slice(0, 50).map((g) => ({ slug: g.slug }));
  } catch {
    return [];
  }
}

const SIDEBAR = 17;
const RELATED_GRID = 12;

function getGameObjective(category: string): { main: string; brief: string } {
  const cat = category.trim().toLowerCase();
  switch (cat) {
    case "action":
      return {
        main: "dive into fast-paced challenges, overcome dangerous hurdles, and defeat opponents",
        brief: "experience fast-paced action, defeat opponents, and complete thrilling missions",
      };
    case "racing":
      return {
        main: "take the wheel, navigate challenging tracks, and race to beat the clock",
        brief: "speed through challenging tracks, dodge obstacles, and compete for first place",
      };
    case "puzzles":
    case "puzzle":
      return {
        main: "solve clever puzzles, exercise logic, and unlock increasingly challenging levels",
        brief: "solve engaging puzzles, test problem-solving skills, and complete each level",
      };
    case "adventure":
      return {
        main: "explore exciting worlds, overcome unexpected obstacles, and complete quests",
        brief: "embark on exciting quests, navigate dangerous obstacles, and reach new areas",
      };
    case "arcade":
      return {
        main: "enjoy classic fast-paced action, test quick reflexes, and set new high scores",
        brief: "test quick reflexes, avoid hazards, and achieve the highest score possible",
      };
    case "shooting":
      return {
        main: "test your aim, defeat incoming targets, and survive action-packed combat",
        brief: "aim with precision, eliminate hostile targets, and survive intense encounters",
      };
    case "hypercasual":
      return {
        main: "jump straight into quick, addictive gameplay, test timing, and beat high scores",
        brief: "enjoy instant, addictive gameplay and test timing to beat high scores",
      };
    case "sports":
    case "soccer":
      return {
        main: "showcase athletic skills, outsmart rivals, and score game-winning points",
        brief: "compete in athletic matchups, make decisive plays, and win the match",
      };
    case "fighting":
      return {
        main: "master combat moves, counter enemy attacks, and emerge victorious in battle",
        brief: "battle tough opponents, unleash combinations, and win the match",
      };
    case "cooking":
      return {
        main: "prepare delicious recipes, manage your kitchen efficiently, and serve customers",
        brief: "cook tasty dishes, follow recipe steps, and manage time to serve customers",
      };
    case "clicker":
      return {
        main: "tap to gather resources, unlock upgrades, and maximize progression",
        brief: "tap to collect resources, unlock powerful upgrades, and maximize progress",
      };
    case "multiplayer":
    case "2 player":
    case ".io":
      return {
        main: "compete against other players, climb leaderboards, and dominate the arena",
        brief: "challenge other players, test competitive skills, and climb the leaderboard",
      };
    case "3d":
      return {
        main: "navigate immersive 3D environments, conquer tricky obstacles, and complete missions",
        brief: "explore dynamic 3D environments, overcome obstacles, and achieve top results",
      };
    default:
      return {
        main: "test your skills, overcome tricky obstacles, and complete exciting challenges",
        brief: "test skills, complete engaging objectives, and aim for the top score",
      };
  }
}

function pickRelatedGames(current: Game, allGames: Game[], excludeIds: Set<string>, limit: number): Game[] {
  const currentTags = new Set(
    current.tags
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)
  );

  const candidates = allGames.filter((g) => g.category === current.category && g.id !== current.id);
  const scored = candidates.map((g, idx) => {
    const tags = g.tags
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    let overlap = 0;
    for (const t of tags) {
      if (currentTags.has(t)) overlap += 1;
    }
    const notInSidebar = excludeIds.has(g.id) ? 0 : 1;
    return { g, score: overlap * 10 + notInSidebar, idx };
  });

  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
  return scored.slice(0, limit).map((s) => s.g);
}

function formatUpdatedDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Recently updated";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

async function resolve(slug: string) {
  const bySlug = await getGameBySlug(slug);
  if (bySlug) return { game: bySlug, redirectTo: null as string | null };
  if (/^\d+$/.test(slug)) {
    const byId = await getGame(slug);
    if (byId) return { game: byId, redirectTo: `/game/${byId.slug}` };
  }
  return { game: undefined, redirectTo: null };
}

interface GamePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: GamePageProps): Promise<Metadata> {
  const { slug } = await params;
  const { game } = await resolve(slug);
  if (!game) return { title: "Game not found" };

  const title = buildGameTitle(game.title);
  const fullTitle = `${title} | ${SITE_NAME}`;
  const description = buildGameDescription(game);
  const url = `${siteUrl()}/game/${game.slug}`;

  return {
    title,
    description,
    keywords: [
      game.title,
      `${game.category} games`,
      "online games",
      "free browser games",
      ...game.tags.split(",").map((t) => t.trim()),
    ]
      .filter(Boolean)
      .slice(0, 12),
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title: fullTitle,
      description,
      siteName: SITE_NAME,
      images: [{ url: game.thumb, width: 512, height: 384, alt: `${game.title} thumbnail` }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [game.thumb],
    },
  };
}

export default async function GamePage({ params }: GamePageProps) {
  const { slug } = await params;
  const { game, redirectTo } = await resolve(slug);
  if (redirectTo) permanentRedirect(redirectTo);
  if (!game) notFound();

  const [games, categories] = await Promise.all([getGames(), getCategories()]);
  const categoryCounts = await getCategoryCounts(games);
  const sameCategory = games.filter((g) => g.category === game.category && g.id !== game.id);
  const sidebar = sameCategory.slice(0, SIDEBAR);
  const sidebarIds = new Set(sidebar.map((g) => g.id));
  const relatedGames = pickRelatedGames(game, games, sidebarIds, RELATED_GRID);

  const searchPopular = games
    .slice(0, 12)
    .map((g) => ({ id: g.id, slug: g.slug, title: g.title, thumb: g.thumb }));

  const attrs = analyzeGameAttributes(game);
  const objective = getGameObjective(game.category);
  const tagList = game.tags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 10);

  const cleanDesc = game.description.replace(/\s+/g, " ").trim();
  const introSummary =
    cleanDesc.length > 40
      ? `${cleanDesc} Play ${game.title} directly in your browser on ${SITE_NAME} for free — no downloads, installs, or sign-up needed.`
      : `${game.title} is a free ${attrs.genreLabel} browser game where players ${objective.brief}. Launch it instantly on ${SITE_NAME} with zero downloads or registration.`;

  const faqs = [
    {
      q: `What is ${game.title}?`,
      a:
        cleanDesc.length > 30
          ? `${game.title} is a free online ${attrs.genreLabel} game on ${SITE_NAME}. ${cleanDesc}`
          : `${game.title} is an online ${attrs.genreLabel} browser game where players ${objective.brief}.`,
    },
    {
      q: `How do I play ${game.title}?`,
      a: game.instructions.trim()
        ? `${game.instructions.trim()} Supported inputs include ${attrs.controlsSummary.toLowerCase()}.`
        : `Click play to launch ${game.title} inside your browser on ${SITE_NAME}, then use ${attrs.controlsSummary.toLowerCase()} to follow the on-screen objectives.`,
    },
    {
      q: `Can I play ${game.title} on mobile or Chromebook?`,
      a: attrs.supportsTouch
        ? `Yes. ${game.title} supports touch controls and runs directly in mobile browsers on iOS and Android, as well as Chromebooks, Windows PC, and macOS.`
        : `${game.title} is built primarily for desktop and Chromebook play using ${attrs.controlsSummary.toLowerCase()}. For the smoothest experience, launch it on a laptop or desktop browser.`,
    },
    {
      q: `Is ${game.title} single player or multiplayer?`,
      a:
        attrs.playMode === "MultiPlayer"
          ? `${game.title} supports ${attrs.playModeLabel.toLowerCase()} gameplay so you can compete with or play alongside others right in your browser.`
          : `${game.title} is a ${attrs.playModeLabel.toLowerCase()} ${attrs.genreLabel} game you can enjoy at your own pace with local progress saved in your browser.`,
    },
    {
      q: `Is ${game.title} free and safe without downloads?`,
      a: `Yes. ${game.title} is 100% free to play on ${SITE_NAME} inside a sandboxed HTML5/WebGL browser frame with no .exe/.apk downloads, no accounts, and no real-money wagering.`,
    },
  ];

  const origin = siteUrl();
  const catSlug = categorySlug(game.category);
  const categoryLookup = new Map(categories.map((c) => [c.toLowerCase(), categorySlug(c)]));

  const videoGameLd = {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: game.title,
    description: cleanDesc || introSummary,
    url: `${origin}/game/${game.slug}`,
    image: game.thumb,
    genre: game.category,
    keywords: game.tags,
    playMode: attrs.playMode,
    gamePlatform: attrs.supportsTouch
      ? ["Web Browser", "Desktop", "Chromebook", "Mobile"]
      : ["Web Browser", "Desktop", "Chromebook"],
    applicationCategory: "Game",
    operatingSystem: "Any (Web Browser)",
    dateModified: game.updatedAt,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    isAccessibleForFree: true,
  };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: origin },
      {
        "@type": "ListItem",
        position: 2,
        name: `${game.category} Games`,
        item: `${origin}/category/${catSlug}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: game.title,
        item: `${origin}/game/${game.slug}`,
      },
    ],
  };

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <div className="mx-auto w-full max-w-[1854px] px-2.5">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([videoGameLd, breadcrumbLd, faqLd]).replace(/</g, "\\u003c"),
        }}
      />

      <main className="poki-grid">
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

        {/* Game player + right-side ad */}
        <div className="game-player flex items-start gap-(--grid-gap)">
          <div className="flex-1 min-w-0 self-stretch">
            <GameContainer
              id={game.id}
              slug={game.slug}
              url={game.url}
              title={game.title}
              thumb={game.thumb}
              category={game.category}
              tags={game.tags}
            />
          </div>

          <div className="hidden xl:flex shrink-0 flex-col items-center justify-center h-full">
            <AdUnit variant="skyscraper" />
          </div>
        </div>

        {/* Below-player leaderboard */}
        <div className="ad-below-player">
          <AdLeaderboard />
        </div>

        {/* Left skyscraper ad */}
        <div className="ad-skyscraper">
          <AdUnit variant="skyscraper" />
        </div>

        {/* Sidebar thumbnails (same-category) */}
        {sidebar.map((g, idx) => (
          <Link
            key={g.id}
            href={`/game/${g.slug}`}
            title={g.title}
            className="group relative overflow-hidden rounded-2xl shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
          >
            <Image
              src={g.thumb}
              alt={g.title}
              fill
              sizes="120px"
              loading={idx < 6 ? "eager" : "lazy"}
              fetchPriority={idx < 3 ? "high" : undefined}
              className="object-cover transition duration-300 group-hover:scale-110"
            />
          </Link>
        ))}

        {/* Category pills */}
        {categories.map((c) => (
          <Link key={c} href={`/category/${categorySlug(c)}`} className="group">
            <span
              className={`flex h-(--cell) flex-col items-center justify-center gap-1.5 rounded-[20px] px-1 text-center shadow-[0_6px_10px_rgba(6,55,59,0.18)] transition duration-200 group-hover:-translate-y-1 group-hover:shadow-[0_10px_16px_rgba(6,55,59,0.24)] ${c === game.category ? "bg-teal-500" : "bg-white"
                }`}
            >
              <Icon
                name={CAT_ICON[c] ?? "joystick"}
                className={`h-8 w-8 ${c === game.category ? "text-white" : "text-teal-950"}`}
              />
              <span
                className={`text-[11px] font-bold uppercase leading-tight ${c === game.category ? "text-white" : "text-teal-600"
                  }`}
              >
                <TCat name={c} />
              </span>
            </span>
          </Link>
        ))}

        {/* Full-width article + specs + related games + footer */}
        <div className="col-span-full flex flex-col gap-(--grid-gap) w-full my-(--grid-gap) pb-8">
          <article className="w-full rounded-3xl bg-white p-5 sm:p-8 shadow-sm">
            {/* Breadcrumb navigation */}
            <nav
              aria-label="Breadcrumb"
              className="mb-3 flex flex-wrap items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-teal-600"
            >
              <Link href="/" className="hover:underline">
                <T k="home" />
              </Link>
              <span aria-hidden="true">›</span>
              <Link href={`/category/${catSlug}`} className="hover:underline">
                <TCat name={game.category} />
              </Link>
              <span aria-hidden="true">›</span>
              <span className="text-teal-950" translate="no">{game.title}</span>
            </nav>

            <h1 className="text-2xl sm:text-3xl font-bold text-teal-950">
              <span translate="no">{game.title}</span> &mdash; <T k="playFreeOnline" />
            </h1>

            {/* Answer-first intro summary */}
            <p className="mt-3 text-base sm:text-lg leading-relaxed text-zinc-700 font-medium">
              <TransText text={introSummary} />
            </p>

            <div className="mt-6 space-y-6 text-base leading-relaxed text-zinc-600">
              <section>
                <h2 className="text-xl font-bold text-teal-950 mb-2">
                  <T k="aboutGamePrefix" /> <span translate="no">{game.title}</span>
                </h2>
                <p>
                  <TransText
                    text={`${game.title} is an instant-play ${attrs.genreLabel} browser game where players ${objective.main}. Designed as a ${attrs.playModeLabel.toLowerCase()} experience, it loads directly inside your browser window with responsive ${attrs.controlsSummary.toLowerCase()} support.`}
                  />
                </p>
              </section>

              {/* Controls & Technical Specs Table */}
              <section>
                <h2 className="text-xl font-bold text-teal-950 mb-3">
                  <T k="controlsAndSpecs" />
                </h2>
                <div className="overflow-x-auto rounded-2xl border border-teal-100">
                  <table className="w-full border-collapse text-left text-sm sm:text-base">
                    <tbody className="divide-y divide-zinc-100">
                      <tr className="bg-teal-50/40">
                        <th className="w-44 px-4 py-3 font-bold text-teal-950"><T k="categoryLabel" /></th>
                        <td className="px-4 py-3">
                          <Link
                            href={`/category/${catSlug}`}
                            className="font-semibold text-teal-700 hover:underline"
                          >
                            <TCat name={game.category} />
                          </Link>
                        </td>
                      </tr>
                      <tr>
                        <th className="px-4 py-3 font-bold text-teal-950"><T k="playModeLabel" /></th>
                        <td className="px-4 py-3"><TransText text={attrs.playModeLabel} /></td>
                      </tr>
                      <tr className="bg-teal-50/40">
                        <th className="px-4 py-3 font-bold text-teal-950"><T k="inputControlsLabel" /></th>
                        <td className="px-4 py-3"><TransText text={attrs.controlsSummary} /></td>
                      </tr>
                      <tr>
                        <th className="px-4 py-3 font-bold text-teal-950"><T k="deviceSupportLabel" /></th>
                        <td className="px-4 py-3"><TransText text={attrs.devicesSummary} /></td>
                      </tr>
                      <tr className="bg-teal-50/40">
                        <th className="px-4 py-3 font-bold text-teal-950"><T k="technologyLabel" /></th>
                        <td className="px-4 py-3" translate="no">{attrs.technology}</td>
                      </tr>
                      <tr>
                        <th className="px-4 py-3 font-bold text-teal-950"><T k="nativeAspectLabel" /></th>
                        <td className="px-4 py-3">
                          <span translate="no">{game.width} &times; {game.height}</span> (<T k="fullscreenSupported" />)
                        </td>
                      </tr>
                      <tr className="bg-teal-50/40">
                        <th className="px-4 py-3 font-bold text-teal-950"><T k="priceAccessLabel" /></th>
                        <td className="px-4 py-3"><T k="freeNoDownload" /></td>
                      </tr>
                      <tr>
                        <th className="px-4 py-3 font-bold text-teal-950"><T k="catalogUpdatedLabel" /></th>
                        <td className="px-4 py-3">{formatUpdatedDate(game.updatedAt)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <figure className="flex justify-center py-2">
                <Image
                  src={game.thumb}
                  alt={`${game.title} gameplay`}
                  width={260}
                  height={195}
                  className="rounded-2xl shadow-[0_6px_10px_rgba(6,55,59,0.18)]"
                />
              </figure>

              {/* AD SLOT 3: Medium Rectangle inside article */}
              <div className="flex justify-center py-1">
                <AdUnit variant="medium-rect" />
              </div>

              {/* How to Play */}
              <section>
                <h2 className="text-xl font-bold text-teal-950 mb-2">
                  <T k="howToPlayPrefix" /> <span translate="no">{game.title}</span>
                </h2>
                {game.instructions ? (
                  <div className="mb-3 rounded-2xl bg-amber-50/60 p-4 sm:p-5 border border-amber-100 text-zinc-700 leading-relaxed">
                    <h3 className="text-sm font-extrabold uppercase tracking-wider text-amber-900 mb-1.5">
                      <T k="officialInstructions" />
                    </h3>
                    <p className="whitespace-pre-line">
                      <TransText text={game.instructions} />
                    </p>
                  </div>
                ) : null}
                <TranslateStaticRegion>
                  <ul className="space-y-2 pl-5 list-disc">
                    <li>Click Play inside the game window above to start <span translate="no">{game.title}</span> in your browser.</li>
                    {attrs.supportsTouch && (
                      <li>
                        <strong className="text-teal-950">Touch (Mobile &amp; Tablet):</strong> Tap,
                        drag, or swipe directly on the screen to control gameplay.
                      </li>
                    )}
                    {attrs.supportsMouse && (
                      <li>
                        <strong className="text-teal-950">Mouse:</strong> Click, aim, or drag with
                        your pointer to interact with menus and objects.
                      </li>
                    )}
                    {attrs.supportsKeyboard && (
                      <li>
                        <strong className="text-teal-950">Keyboard:</strong> Use Arrow keys or W/A/S/D
                        for movement and Spacebar/Enter for actions when supported.
                      </li>
                    )}
                    <li>Use the Fullscreen button at the bottom-right of the player for wider visibility.</li>
                  </ul>
                </TranslateStaticRegion>
              </section>

              {/* Dynamic Per-Game FAQs */}
              <section>
                <h2 className="text-xl font-bold text-teal-950 mb-3">
                  <T k="faqHeading" />
                </h2>
                <div className="space-y-3">
                  {faqs.map((item) => (
                    <div key={item.q} className="rounded-2xl border border-zinc-100 bg-zinc-50/60 p-4">
                      <h3 className="font-bold text-teal-950"><TransText text={item.q} /></h3>
                      <p className="mt-1 text-zinc-600"><TransText text={item.a} /></p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Related Category Games (internal linking) */}
              {relatedGames.length > 0 && (
                <section>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h2 className="text-xl font-bold text-teal-950">
                      <T k="relatedPrefix" /> <TCat name={game.category} />
                    </h2>
                    <Link
                      href={`/category/${catSlug}`}
                      className="text-sm font-bold text-teal-700 hover:underline"
                    >
                      <T k="viewAll" /> ({categoryCounts[game.category]?.toLocaleString() ?? ""}) &rarr;
                    </Link>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                    {relatedGames.map((rg) => (
                      <GameCard
                        key={rg.id}
                        id={rg.id}
                        title={rg.title}
                        slug={rg.slug}
                        thumbnail={rg.thumb}
                        category={rg.category}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* Category & Tag Pills */}
              {(tagList.length > 0 || game.category) && (
                <div className="pt-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-2">
                    <T k="exploreGenreTags" />
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/category/${catSlug}`}
                      className="rounded-lg bg-teal-50 border border-teal-200 px-3 py-1 text-xs font-bold text-teal-800 hover:bg-teal-100 transition-colors"
                    >
                      <TCat name={game.category} />
                    </Link>
                    {tagList.map((tag) => {
                      const matchedCatSlug = categoryLookup.get(tag.toLowerCase());
                      const href = matchedCatSlug
                        ? `/category/${matchedCatSlug}`
                        : `/?q=${encodeURIComponent(tag)}`;
                      return (
                        <Link
                          key={tag}
                          href={href}
                          rel={matchedCatSlug ? undefined : "nofollow"}
                          className="rounded-lg bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-700 hover:bg-teal-100 hover:text-teal-900 transition-colors"
                        >
                          #{tag}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </article>

          <GameComments gameId={game.id} gameSlug={game.slug} gameTitle={game.title} />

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

          <AdLeaderboard />

          <Footer totalGames={games.length} categoryCounts={categoryCounts} />
        </div>
      </main>
    </div>
  );
}
