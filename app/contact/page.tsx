import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Icon } from "../ui-icon";
import { OG_IMAGE, SITE_NAME } from "@/lib/seo";
import { ContactClient } from "./contact-client";
import { T, TranslateStaticRegion } from "@/components/i18n/Trans";
import { LanguageSelector } from "@/components/i18n/LanguageSelector";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "We'd love to hear from you! Get in touch with the TataGamer team for support, developer publishing inquiries, press, or business partnerships.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: `Contact Us | ${SITE_NAME}`,
    description:
      "Get in touch with the TataGamer team for support, game publishing, press, or partnerships.",
    url: "/contact",
    siteName: SITE_NAME,
    type: "website",
    images: [{ url: OG_IMAGE, width: 1024, height: 1024, alt: `Contact ${SITE_NAME}` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `Contact Us | ${SITE_NAME}`,
    description: "Get in touch with the TataGamer team for support, publishing inquiries, or press.",
    images: [OG_IMAGE],
  },
};

export default function ContactPage() {
  return (
    <div className="mx-auto w-full max-w-[1854px] px-2.5">
      {/* Top Header Bar */}
      <header className="py-4 flex items-center justify-between mb-4">
        {/* Signature Brand Tile */}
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
          <Link
            href="/"
            aria-label="Home"
            className="grid h-7 w-7 place-items-center rounded-lg bg-zinc-100 text-teal-700 transition hover:bg-teal-100"
          >
            <Icon name="home" className="h-4 w-4" />
          </Link>
        </div>

        {/* Top Right Language + Social Links */}
        <div className="flex items-center gap-3 sm:gap-4">
          <LanguageSelector variant="pill" />
          <span className="hidden sm:inline-block text-xs font-extrabold tracking-wider uppercase text-[#06373b]">
            <T k="followUs" />
          </span>
          <div className="flex items-center gap-2">
            <a
              href="https://www.tiktok.com/@tatagamer"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="TikTok"
              className="w-9 h-9 flex items-center justify-center rounded-full bg-[#06373b] text-white hover:bg-[#009cff] hover:scale-110 active:scale-95 transition-all shadow-sm"
            >
              <Icon name="tiktok" className="w-4 h-4" />
            </a>
            <a
              href="https://www.instagram.com/tatagamer"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="w-9 h-9 flex items-center justify-center rounded-full bg-[#06373b] text-white hover:bg-[#009cff] hover:scale-110 active:scale-95 transition-all shadow-sm"
            >
              <Icon name="instagram" className="w-4 h-4" />
            </a>
            <a
              href="https://www.youtube.com/@tatagamer"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="YouTube"
              className="w-9 h-9 flex items-center justify-center rounded-full bg-[#06373b] text-white hover:bg-[#009cff] hover:scale-110 active:scale-95 transition-all shadow-sm"
            >
              <Icon name="youtube" className="w-4 h-4" />
            </a>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="py-8 sm:py-12">
        {/* Hero Banner Section */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          <h1 className="text-lg sm:text-2xl font-extrabold text-[#06373b] tracking-tight mb-3">
            <T k="contactHeading" />
          </h1>

          {/* Interactive Hero Email Display */}
          <ContactClient />
        </div>

        {/* 4 Info Bento Grid Cards */}
        <TranslateStaticRegion>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-16">
          {/* Card 1 */}
          <div className="bg-white rounded-3xl p-6 shadow-md hover:shadow-lg transition-all flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-base font-extrabold text-[#06373b]">
                Need quick help?
              </h2>
              <p className="text-sm sm:text-base text-zinc-500 mt-1">
                Find answers to common questions about gameplay, saving progress, and safety.
              </p>
            </div>
            <Link
              href="/faq"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#009cff] hover:underline"
            >
              <span>Check our FAQ</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>

          {/* Card 2 */}
          <div className="bg-white rounded-3xl p-6 shadow-md hover:shadow-lg transition-all flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-base font-extrabold text-[#06373b]">
                Get into the game.
              </h2>
              <p className="text-sm sm:text-base text-zinc-500 mt-1">
                Are you an independent developer or studio? Publish your HTML5 game on {SITE_NAME}.
              </p>
            </div>
            <Link
              href="/developers"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#009cff] hover:underline"
            >
              <span>Explore {SITE_NAME} for Developers</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>

          {/* Card 3 */}
          <div className="bg-white rounded-3xl p-6 shadow-md hover:shadow-lg transition-all flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-base font-extrabold text-[#06373b]">
                Level up.
              </h2>
              <p className="text-sm sm:text-base text-zinc-500 mt-1">
                Want to build the future of instant browser gaming with us?
              </p>
            </div>
            <Link
              href="/faq#partners-developers"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#009cff] hover:underline"
            >
              <span>Join our team</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>

          {/* Card 4 */}
          <div className="bg-white rounded-3xl p-6 shadow-md hover:shadow-lg transition-all flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-base font-extrabold text-[#06373b]">
                Spread the word.
              </h2>
              <p className="text-sm sm:text-base text-zinc-500 mt-1">
                For press kit requests, media inquiries, or brand sponsorship partnerships.
              </p>
            </div>
            <a
              href="mailto:press@tatagamer.com"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#009cff] hover:underline"
            >
              <span>Contact our press team</span>
              <span aria-hidden="true">&rarr;</span>
            </a>
          </div>
        </div>

        {/* Surprise Game CTA Bar */}
        <div className="text-center max-w-xl mx-auto py-10 px-6 rounded-[28px] bg-white/40 backdrop-blur-xs border border-white/40 shadow-sm">
          <h2 className="text-xl sm:text-2xl font-black text-[#06373b] mb-4">
            Ready for the next round?
          </h2>
          <Link
            href="/"
            className="inline-flex items-center justify-center px-8 py-3.5 rounded-full bg-[#009cff] text-white font-extrabold text-sm shadow-lg hover:bg-sky-600 hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            Play a surprise game
          </Link>
        </div>
        </TranslateStaticRegion>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
