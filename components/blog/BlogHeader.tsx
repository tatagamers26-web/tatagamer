import Image from "next/image";
import Link from "next/link";
import { SITE_NAME } from "@/lib/seo";
import { Icon } from "@/app/ui-icon";
import { SearchDialog, type SearchGame } from "@/app/search-dialog";
import { BLOG_CATEGORIES, blogCategorySlug } from "@/lib/blog";
import { T, TransText } from "@/components/i18n/Trans";
import { LanguageSelector } from "@/components/i18n/LanguageSelector";

interface BlogHeaderProps {
  activeCategory?: string;
  popularGames: SearchGame[];
}

export function BlogHeader({ activeCategory, popularGames }: BlogHeaderProps) {
  return (
    <header className="pt-4 pb-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Signature TataGamer Brand Card + Blog Title */}
        <div className="flex items-center gap-4">
          <div className="flex h-(--cell) w-(--cell) shrink-0 flex-col items-center justify-center gap-1.5 rounded-[20px] bg-white shadow-[0_6px_10px_rgba(6,55,59,0.18)]">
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
              <SearchDialog popular={popularGames} />
              <LanguageSelector variant="icon" />
            </div>
          </div>

          <div className="flex flex-col">
            <Link
              href="/blog"
              className="text-xl sm:text-2xl font-black text-[#06373b] tracking-tight hover:text-[#009cff] transition-colors"
            >
              <span translate="no">{SITE_NAME}</span> Blog
            </Link>
            <p className="text-xs sm:text-sm font-semibold text-[#06373b]/80">
              <T k="blogTagline" />
            </p>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/blog"
            className="hidden sm:inline-flex items-center px-4 py-2.5 rounded-full bg-white/90 text-[#06373b] font-bold text-xs shadow-sm hover:bg-white transition"
          >
            <T k="allArticles" />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#009cff] text-white font-extrabold text-xs shadow-md hover:bg-sky-600 transition hover:scale-105 active:scale-95"
          >
            <span><T k="playGames" /></span>
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
      </div>

      {/* Category Filter Strip (Poki Blog style) */}
      <nav aria-label="Blog Categories" className="flex flex-wrap items-center gap-2">
        <Link
          href="/blog"
          className={`px-4 py-2 rounded-full text-xs font-extrabold transition shadow-xs ${
            !activeCategory
              ? "bg-[#06373b] text-white"
              : "bg-white/90 text-[#06373b] hover:bg-white hover:text-[#009cff]"
          }`}
        >
          <T k="allStories" />
        </Link>
        {BLOG_CATEGORIES.map((cat) => {
          const slug = blogCategorySlug(cat);
          const isActive = activeCategory === cat;
          return (
            <Link
              key={cat}
              href={`/blog/category/${slug}`}
              className={`px-4 py-2 rounded-full text-xs font-extrabold transition shadow-xs ${
                isActive
                  ? "bg-[#06373b] text-white"
                  : "bg-white/90 text-[#06373b] hover:bg-white hover:text-[#009cff]"
              }`}
            >
              <TransText text={cat} />
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
