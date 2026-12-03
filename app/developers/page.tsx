import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Icon } from "@/app/ui-icon";
import { OG_IMAGE, SITE_NAME, siteUrl } from "@/lib/seo";
import { TranslateStaticRegion } from "@/components/i18n/Trans";
import { LanguageSelector } from "@/components/i18n/LanguageSelector";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Developers — Publish HTML5 & WebGL Browser Games",
  description:
    "Submit your HTML5 or WebGL game to TataGamer. Reach browser gamers worldwide with sandboxed iframe hosting, technical specs, and developer partnerships.",
  alternates: { canonical: "/developers" },
  openGraph: {
    title: `Developers — Publish HTML5 & WebGL Games | ${SITE_NAME}`,
    description:
      "Submit your HTML5 or WebGL game to TataGamer and review our browser integration and safety requirements.",
    url: "/developers",
    siteName: SITE_NAME,
    type: "website",
    images: [{ url: OG_IMAGE, width: 1024, height: 1024, alt: `${SITE_NAME} Developers` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `Developers — Publish HTML5 & WebGL Games | ${SITE_NAME}`,
    description:
      "Submit your HTML5 or WebGL browser game to TataGamer and reach players worldwide.",
    images: [OG_IMAGE],
  },
};

export default function DevelopersPage() {
  const origin = siteUrl();
  const webPageLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `${SITE_NAME} for Developers`,
    description:
      "Developer submission guidelines and HTML5/WebGL integration specifications for TataGamer.",
    url: `${origin}/developers`,
  };

  return (
    <div className="mx-auto w-full max-w-[1854px] px-2.5">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(webPageLd).replace(/</g, "\\u003c"),
        }}
      />

      <header className="py-4 flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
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
            <Link
              href="/"
              aria-label="Home"
              className="grid h-7 w-7 place-items-center rounded-lg bg-zinc-100 text-teal-700 transition hover:bg-teal-100"
            >
              <Icon name="home" className="h-4 w-4" />
            </Link>
          </div>
          <span className="text-xl font-black text-[#06373b] tracking-tight">
            {SITE_NAME} for Developers
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <LanguageSelector variant="pill" />
          <Link
            href="/"
            className="px-5 py-2.5 rounded-full bg-white text-[#06373b] font-bold text-xs shadow-md hover:bg-teal-50 transition hover:scale-105 active:scale-95"
          >
            Play Games &rarr;
          </Link>
        </div>
      </header>

      <main className="py-6 sm:py-10 max-w-4xl mx-auto space-y-10">
        <TranslateStaticRegion className="space-y-10">
        <div className="text-center">
          <span className="inline-block px-3.5 py-1 rounded-full bg-white/80 text-teal-900 font-extrabold text-xs uppercase tracking-wider mb-3 shadow-xs">
            HTML5 &amp; WebGL Publishing
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-[#06373b] tracking-tight">
            Publish Your Browser Game on {SITE_NAME}
          </h1>
          <p className="mt-4 text-base sm:text-lg text-zinc-700 leading-relaxed font-medium">
            Partner with {SITE_NAME} to distribute lightweight, family-safe HTML5 and WebGL games to
            players on desktop, Chromebook, iOS, and Android with zero download friction.
          </p>
        </div>

        <article className="bg-white rounded-4xl p-8 sm:p-12 shadow-sm space-y-8 text-zinc-700 leading-relaxed">
          <section id="submit-game" className="space-y-3">
            <h2 className="text-2xl font-black text-[#06373b]">
              Submit a Game
            </h2>
            <p>
              We accept original HTML5, Canvas, and WebGL builds from indie creators and established
              studios as well as approved syndication feeds (such as GameMonetize). To submit a
              title for review, email{" "}
              <a
                href="mailto:developers@tatagamer.com"
                className="font-bold text-teal-700 hover:underline"
              >
                developers@tatagamer.com
              </a>{" "}
              or reach out via our{" "}
              <Link href="/contact" className="font-bold text-teal-700 hover:underline">
                Contact page
              </Link>{" "}
              with your HTTPS playable URL, thumbnail assets, and control instructions.
            </p>
          </section>

          <section id="technical-specs" className="space-y-3">
            <h2 className="text-2xl font-black text-[#06373b]">
              HTML5 Integration &amp; Technical Specifications
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base">
              <li>
                <strong>HTTPS Only:</strong> All game builds, thumbnails, and asset CDNs must load
                cleanly over HTTPS without mixed-content errors.
              </li>
              <li>
                <strong>Sandboxed Iframe Ready:</strong> Games run inside a sandboxed container with{" "}
                <code>allow-scripts allow-same-origin allow-pointer-lock allow-forms</code> and must
                support responsive 16:9 or dynamic viewport scaling.
              </li>
              <li>
                <strong>Controls &amp; Input:</strong> Clearly document keyboard (WASD / Arrow Keys),
                mouse, or mobile touch controls so players receive accurate device guidance.
              </li>
              <li>
                <strong>Family-Safe Content Policy:</strong> No real-money gambling, betting,
                prediction/lottery mechanics, deceptive redirects, or unauthorized trackers.
              </li>
              <li>
                <strong>Fast First Load:</strong> Target lightweight initial bundles for smooth
                60 FPS gameplay on Chromebooks and mid-range mobile devices.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-2xl font-black text-[#06373b]">
              Catalog Updates &amp; Indexing
            </h2>
            <p>
              Approved games appear across our homepage bento grid, category collections, and
              sharded XML sitemaps on hourly catalog refreshes, with rapid discovery notifications
              sent to search engines.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-full bg-[#009cff] px-6 py-3 text-sm font-extrabold text-white shadow-md hover:bg-sky-600 transition"
              >
                Contact Partnerships &rarr;
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-full bg-zinc-100 px-6 py-3 text-sm font-extrabold text-[#06373b] hover:bg-zinc-200 transition"
              >
                About {SITE_NAME}
              </Link>
            </div>
          </section>
        </article>
        </TranslateStaticRegion>
      </main>

      <Footer />
    </div>
  );
}
