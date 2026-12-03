import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Icon } from "../ui-icon";
import { OG_IMAGE, SITE_NAME } from "@/lib/seo";
import { TranslateStaticRegion } from "@/components/i18n/Trans";
import { LanguageSelector } from "@/components/i18n/LanguageSelector";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Read the Terms of Service for TataGamer. Understand your rights, acceptable use policies, intellectual property, and guidelines for playing free browser games.",
  alternates: { canonical: "/terms" },
  openGraph: {
    title: `Terms of Service | ${SITE_NAME}`,
    description: "Read the official Terms of Service for TataGamer.",
    url: "/terms",
    siteName: SITE_NAME,
    type: "website",
    images: [{ url: OG_IMAGE, width: 1024, height: 1024, alt: `${SITE_NAME} Terms of Service` }],
  },
};

export default function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-[1854px] px-2.5">
      {/* Top Header */}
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
            Terms of Service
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

      {/* Main Content */}
      <main className="py-6 sm:py-10 max-w-4xl mx-auto">
        <TranslateStaticRegion>
        <article className="bg-white rounded-4xl p-8 sm:p-12 shadow-sm space-y-8 text-zinc-700 leading-relaxed">
          <header className="border-b border-zinc-100 pb-6 mb-4">
            <h1 className="text-3xl sm:text-4xl font-black text-[#06373b] tracking-tight">
              Terms of Service
            </h1>
            <p className="text-xs font-bold text-zinc-400 mt-2">
              Last Updated: August 2026 &bull; Effective Immediately
            </p>
          </header>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[#06373b]">1. Acceptance of Terms</h2>
            <p>
              By accessing, browsing, or playing games on <strong>{SITE_NAME}</strong> (accessible at{" "}
              <code>tatagamer.com</code>), you acknowledge that you have read, understood, and agreed to be bound by these
              Terms of Service and our{" "}
              <Link href="/privacy" className="text-teal-600 font-bold hover:underline">
                Privacy Policy
              </Link>
              . If you do not agree to these terms, please refrain from using the platform.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[#06373b]">2. Use of Service & Free Access</h2>
            <p>
              {SITE_NAME} provides free access to online HTML5 casual games for personal, non-commercial entertainment.
              You agree to use our website only for lawful purposes and in accordance with these Terms. You agree not to:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-base">
              <li>Attempt to disrupt, overload, or impair our server infrastructure or security measures.</li>
              <li>Use automated scrapers, bots, or scripts to access or extract game files without written permission.</li>
              <li>Circumvent or alter any advertising mechanisms or copyright notices presented on the site.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[#06373b]">3. Intellectual Property Rights</h2>
            <p>
              All game titles, characters, images, trademarks, and game code hosted or embedded on {SITE_NAME} remain the
              intellectual property of their respective developers, studios, and copyright holders. TataGamer displays these
              titles pursuant to distribution agreements, developer submissions, and syndication partnerships.
            </p>
            <p>
              The TataGamer name, logo, custom user interface design, and original editorial content are the exclusive property
              of {SITE_NAME}.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[#06373b]">4. Disclaimer of Warranties</h2>
            <p>
              Games on {SITE_NAME} are provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without warranties of any
              kind, either express or implied. While we strive to ensure that all games run smoothly and securely, we do not
              warrant that the service will be uninterrupted, error-free, or free of bugs.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[#06373b]">5. Contact & Copyright Inquiries</h2>
            <p>
              If you are a copyright owner or an agent thereof and believe that any game or content on {SITE_NAME} infringes upon
              your rights, please send a notification to our team at <code>dmca@tatagamer.com</code> or reach out via our{" "}
              <Link href="/contact" className="text-teal-600 font-bold hover:underline">
                Contact page
              </Link>
              . We review and process valid DMCA notices within 24 hours.
            </p>
          </section>
        </article>
        </TranslateStaticRegion>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
