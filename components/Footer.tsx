import Image from "next/image";
import Link from "next/link";
import { getCategoryCounts, getGames } from "@/lib/games";
import { T, TCat } from "@/components/i18n/Trans";
import { LanguageSelector } from "@/components/i18n/LanguageSelector";

interface CategoryPill {
  name: string;
  categoryKey: string;
  slug: string;
}

const CATEGORY_SILOS: CategoryPill[] = [
  { name: "Car Games", categoryKey: "Racing", slug: "racing" },
  { name: "2 Player Games", categoryKey: "2 Player", slug: "2-player" },
  { name: ".io Games", categoryKey: ".IO", slug: "io" },
  { name: "Action Games", categoryKey: "Action", slug: "action" },
  { name: "Puzzle Games", categoryKey: "Puzzles", slug: "puzzles" },
  { name: "Shooting Games", categoryKey: "Shooting", slug: "shooting" },
  { name: "Sports Games", categoryKey: "Sports", slug: "sports" },
  { name: "Girls Games", categoryKey: "Girls", slug: "girls" },
  { name: "Arcade Games", categoryKey: "Arcade", slug: "arcade" },
];

export interface FooterProps {
  className?: string;
  totalGames?: number;
  categoryCounts?: Record<string, number>;
}

/**
 * SEO-optimized Footer component for TataGamer.
 * Uses real database/feed category counts and real indexable links.
 */
export async function Footer({
  className = "",
  totalGames,
  categoryCounts,
}: FooterProps) {
  const currentYear = 2026;
  const discordInvite = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL?.trim();

  let resolvedTotal = totalGames;
  let resolvedCounts = categoryCounts;

  if (typeof resolvedTotal !== "number" || !resolvedCounts) {
    try {
      const games = await getGames();
      if (typeof resolvedTotal !== "number") resolvedTotal = games.length;
      if (!resolvedCounts) resolvedCounts = await getCategoryCounts(games);
    } catch {
      resolvedCounts = resolvedCounts ?? {};
    }
  }

  return (
    <footer
      className={`col-span-full relative w-full max-w-[1854px] mx-auto mt-10 pb-8 text-slate-400 ${className}`}
      aria-label="Site Footer"
    >
      <div className="rounded-[28px] sm:rounded-4xl border border-slate-800/80 bg-slate-950 p-6 sm:p-10 md:p-12 shadow-2xl shadow-black/40 backdrop-blur-md">

        {/* ── Tier 1: SEO Keyword & Category Silo (Top Section) ──────────── */}
        <section aria-label="Game Categories & SEO Silo" className="pb-8 border-b border-slate-800/80">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-teal-400 flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
                <T k="footerPopularCategories" />
              </h2>
              {typeof resolvedTotal === "number" && resolvedTotal > 0 && (
                <span className="text-xs font-semibold text-slate-400">
                  <strong className="text-slate-200 font-bold">{resolvedTotal.toLocaleString()}</strong>{" "}
                  <T k="footerFreeOnlineTitles" />
                </span>
              )}
            </div>

            {/* Keyword Category Pills with live counts */}
            <nav aria-label="Category Link Cloud" className="flex flex-wrap gap-2 sm:gap-2.5">
              {CATEGORY_SILOS.map((cat) => {
                const count = resolvedCounts?.[cat.categoryKey];
                return (
                  <Link
                    key={cat.slug}
                    href={`/category/${cat.slug}`}
                    className="group inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-300 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-500/50 hover:bg-slate-850 hover:text-white"
                  >
                    <span>
                      <TCat name={cat.categoryKey} />
                    </span>
                    {typeof count === "number" && count > 0 && (
                      <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-teal-400 transition-colors group-hover:bg-teal-500/20 group-hover:text-teal-300">
                        {count.toLocaleString()}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Keyword-Rich SEO Paragraph */}
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-400/90 max-w-4xl">
              <T k="footerSeoBlurb" />
            </p>
          </div>
        </section>

        {/* ── Tier 2: 4-Column Navigation (Middle Section) ──────────────── */}
        <section aria-label="Footer Navigation" className="py-8 sm:py-10 border-b border-slate-800/80">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">

            {/* Column 1: Brand & Socials */}
            <div className="flex flex-col gap-4">
              <Link href="/" className="group inline-flex items-center gap-3" aria-label="TataGamer Home">
                <Image
                  src="/logo.png"
                  alt="TataGamer Logo"
                  width={322}
                  height={318}
                  className="h-10 sm:h-12 w-auto object-contain transition-transform group-hover:scale-105"
                />
                <span className="text-2xl font-black tracking-tight text-white group-hover:text-teal-400 transition-colors">
                  TataGamer
                </span>
              </Link>

              <p className="text-sm font-medium text-slate-400 leading-relaxed">
                Let the world play. Thousands of free HTML5 &amp; WebGL browser games for everyone.
              </p>

              {/* Social Media Links */}
              <div className="flex items-center gap-2.5 pt-2">
                {/* YouTube */}
                <a
                  href="https://www.youtube.com/@tatagamer"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TataGamer on YouTube"
                  className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-red-600 hover:border-red-600 hover:scale-110 active:scale-95 transition-all shadow-sm"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                </a>

                {/* Instagram */}
                <a
                  href="https://www.instagram.com/tatagamer"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TataGamer on Instagram"
                  className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-pink-600 hover:border-pink-600 hover:scale-110 active:scale-95 transition-all shadow-sm"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zm0 10.162a3.999 3.999 0 1 1 0-7.998 3.999 3.999 0 0 1 0 7.998zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
                  </svg>
                </a>

                {/* TikTok */}
                <a
                  href="https://www.tiktok.com/@tatagamer"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TataGamer on TikTok"
                  className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-cyan-600 hover:border-cyan-600 hover:scale-110 active:scale-95 transition-all shadow-sm"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
                  </svg>
                </a>

                {/* Discord (rendered only when real invite URL is configured) */}
                {discordInvite && (
                  <a
                    href={discordInvite}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="TataGamer Discord Community"
                    className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-indigo-600 hover:border-indigo-600 hover:scale-110 active:scale-95 transition-all shadow-sm"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
                    </svg>
                  </a>
                )}

                {/* X / Twitter */}
                <a
                  href="https://x.com/tatagamer"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TataGamer on X"
                  className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 hover:border-slate-700 hover:scale-110 active:scale-95 transition-all shadow-sm"
                >
                  <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
              </div>
            </div>

            {/* Column 2: Top Categories */}
            <div className="flex flex-col gap-3">
              <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white">
                <T k="footerColExplore" />
              </h3>
              <ul className="flex flex-col gap-2.5 text-sm font-medium">
                <li>
                  <Link href="/category/racing" className="hover:text-teal-400 transition-colors flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-orange-400" />
                    <TCat name="Racing" />
                  </Link>
                </li>
                <li>
                  <Link href="/category/2-player" className="hover:text-teal-400 transition-colors flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                    <TCat name="2 Player" />
                  </Link>
                </li>
                <li>
                  <Link href="/category/io" className="hover:text-teal-400 transition-colors flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
                    <TCat name=".IO" />
                  </Link>
                </li>
                <li>
                  <Link href="/category/action" className="hover:text-teal-400 transition-colors flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                    <TCat name="Action" />
                  </Link>
                </li>
                <li>
                  <Link href="/category/puzzles" className="hover:text-teal-400 transition-colors flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    <TCat name="Puzzles" />
                  </Link>
                </li>
                <li>
                  <Link href="/" className="font-semibold text-teal-400 hover:text-teal-300 transition-colors flex items-center gap-1.5 pt-1">
                    <span><T k="footerViewAllGames" /></span>
                    <span aria-hidden="true">&rarr;</span>
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 3: Developers & Partners */}
            <div className="flex flex-col gap-3">
              <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white">
                <T k="footerColDevPartners" />
              </h3>
              <ul className="flex flex-col gap-2.5 text-sm font-medium">
                <li>
                  <Link href="/developers" className="hover:text-teal-400 transition-colors">
                    <T k="footerSubmitGame" />
                  </Link>
                </li>
                <li>
                  <Link href="/developers#technical-specs" className="hover:text-teal-400 transition-colors">
                    <T k="footerHtml5Specs" />
                  </Link>
                </li>
                <li>
                  <Link href="/blog" className="hover:text-teal-400 transition-colors">
                    <T k="footerBlogGuides" />
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-teal-400 transition-colors">
                    <T k="footerAdvertising" />
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="hover:text-teal-400 transition-colors">
                    <T k="footerAboutUs" />
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 4: Support & Legal */}
            <div className="flex flex-col gap-3">
              <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white">
                <T k="footerColSupportLegal" />
              </h3>
              <ul className="flex flex-col gap-2.5 text-sm font-medium">
                <li>
                  <Link href="/faq" className="hover:text-teal-400 transition-colors">
                    <T k="footerHelpFaq" />
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-teal-400 transition-colors">
                    <T k="footerContactUs" />
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="hover:text-teal-400 transition-colors">
                    <T k="footerPrivacyPolicy" />
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-teal-400 transition-colors">
                    <T k="footerTermsService" />
                  </Link>
                </li>
                <li>
                  <Link href="/privacy#cookie-settings" className="hover:text-teal-400 transition-colors">
                    <T k="footerCookieSettings" />
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* ── Tier 3: Bottom Copyright Strip (Bottom Section) ── */}
        <section aria-label="Copyright and Platform Info" className="pt-6 sm:pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-medium text-slate-400">
          <div>
            &copy; {currentYear} <span className="text-slate-200 font-semibold" translate="no">TataGamer</span>. <T k="footerRights" />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-slate-400">
            <span><T k="footerPlatformInfo" /></span>
            <LanguageSelector variant="footer" />
          </div>
        </section>

      </div>
    </footer>
  );
}

export default Footer;
