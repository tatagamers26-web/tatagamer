import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Icon } from "../ui-icon";
import { OG_IMAGE, SITE_DISAMBIGUATION, SITE_NAME, siteUrl } from "@/lib/seo";
import { TranslateStaticRegion } from "@/components/i18n/Trans";
import { LanguageSelector } from "@/components/i18n/LanguageSelector";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "About Us — Free Instant HTML5 Browser Games",
  description:
    "Learn about TataGamer's mission to provide instant, free, and family-friendly HTML5 browser games worldwide without downloads, accounts, or friction.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: `About Us — Free Instant HTML5 Browser Games | ${SITE_NAME}`,
    description:
      "Learn about TataGamer's mission to make instant HTML5 browser gaming accessible for everyone worldwide.",
    url: "/about",
    siteName: SITE_NAME,
    type: "website",
    images: [{ url: OG_IMAGE, width: 1024, height: 1024, alt: `About ${SITE_NAME}` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `About Us — Free Instant HTML5 Browser Games | ${SITE_NAME}`,
    description:
      "Learn about TataGamer's mission to provide instant, free, and family-friendly browser games.",
    images: [OG_IMAGE],
  },
};

export default function AboutPage() {
  const origin = siteUrl();
  const aboutSchema = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: `About ${SITE_NAME}`,
    description: SITE_DISAMBIGUATION,
    url: `${origin}/about`,
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      description: SITE_DISAMBIGUATION,
      url: origin,
      logo: `${origin}/logo.png`,
    },
  };

  return (
    <div className="mx-auto w-full max-w-[1854px] px-2.5">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(aboutSchema).replace(/</g, "\\u003c"),
        }}
      />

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
            About {SITE_NAME}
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
      <main className="py-6 sm:py-10 max-w-4xl mx-auto space-y-10">
        <TranslateStaticRegion className="space-y-10">
        {/* Hero Section */}
        <div className="text-center">
          <span className="inline-block px-3.5 py-1 rounded-full bg-white/80 text-teal-900 font-extrabold text-xs uppercase tracking-wider mb-3 shadow-xs">
            Our Mission &amp; Story
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-[#06373b] tracking-tight">
            Making gaming free, fast, and accessible to everyone.
          </h1>
          <p className="mt-4 text-base sm:text-lg text-zinc-600 leading-relaxed font-medium">
            At TataGamer, we believe gaming should be effortless. No paywalls, no app stores, no massive 50GB downloads,
            and no account setups. Just open your browser and play instantly.
          </p>
          <p className="mt-4 mx-auto max-w-2xl rounded-2xl border border-teal-200 bg-white/90 px-5 py-3 text-sm font-semibold text-[#06373b] shadow-xs">
            {SITE_DISAMBIGUATION}
          </p>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-zinc-100 flex flex-col gap-3">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
              <Icon name="bolt" className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-[#06373b]">Zero Install Friction</h2>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Every title runs directly inside modern web browsers using lightweight HTML5 and WebAssembly engines.
            </p>
          </div>

          <div className="bg-white rounded-3xl p-6 shadow-sm border border-zinc-100 flex flex-col gap-3">
            <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
              <Icon name="devices" className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-[#06373b]">Universal Compatibility</h2>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Play seamlessly across Windows PC, macOS, Chromebooks, iPads, iPhones, and Android smartphones.
            </p>
          </div>

          <div className="bg-white rounded-3xl p-6 shadow-sm border border-zinc-100 flex flex-col gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <Icon name="shieldCheck" className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-[#06373b]">Curated &amp; Family Safe</h2>
            <p className="text-sm text-zinc-600 leading-relaxed">
              We strictly vet every game in our catalogue to eliminate malware, misleading links, or inappropriate content.
            </p>
          </div>
        </div>

        {/* In-depth Editorial Content */}
        <article className="bg-white rounded-4xl p-8 sm:p-12 shadow-sm space-y-6 text-zinc-700 leading-relaxed">
          <h2 className="text-2xl font-black text-[#06373b]">
            How We Curate Games
          </h2>
          <p>
            Our library is updated around the clock with titles from world-class HTML5 game developers, studios, and distribution
            partners. Before a game appears on TataGamer, it passes through our technical performance checklist:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base">
            <li><strong>60 FPS Performance:</strong> Smooth gameplay on both budget mobile devices and high-end desktop monitors.</li>
            <li><strong>Intuitive Touch &amp; Keyboard Controls:</strong> Clearly labeled WASD, arrow keys, and responsive mobile touch gestures.</li>
            <li><strong>Fast Asset Loading:</strong> Assets are optimized and cached to launch games within seconds over Wi-Fi and 4G/5G networks.</li>
            <li><strong>Respect for Privacy:</strong> Games run in sandboxed iframes without tracking personal identity.</li>
          </ul>

          <h2 className="text-2xl font-black text-[#06373b] pt-4">
            Partnering With Game Developers
          </h2>
          <p>
            TataGamer collaborates with independent developers, creative agencies, and gaming studios globally.
            We provide creators with an audience of gaming enthusiasts, monetization share, and global distribution.
            If you are a game developer, check out our{" "}
            <Link href="/developers" className="text-teal-600 font-bold hover:underline">
              developer submission portal
            </Link>.
          </p>

          <h2 className="text-2xl font-black text-[#06373b] pt-4">
            Contact &amp; Operations
          </h2>
          <p>
            TataGamer is built and maintained by passionate frontend engineers and casual gaming fans.
            For press, advertising, partnerships, or player support inquiries, please visit our{" "}
            <Link href="/contact" className="text-teal-600 font-bold hover:underline">
              Contact Us page
            </Link>{" "}
            or email us directly at <code>support@tatagamer.com</code>.
          </p>
        </article>
        </TranslateStaticRegion>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
