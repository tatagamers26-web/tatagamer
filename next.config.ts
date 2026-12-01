import type { NextConfig } from "next";

const PUBLIC_CACHE_HEADERS = [
  {
    key: "Cache-Control",
    value: "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
  },
];

const nextConfig: NextConfig = {
  experimental: {
    cpus: 1,
    memoryBasedWorkersCount: true,
    webpackMemoryOptimizations: true,
    staticGenerationMaxConcurrency: 4,
    staticGenerationRetryCount: 2,
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "img.gamemonetize.com" }],
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.tatagamer.com" }],
        destination: "https://tatagamer.com/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      { source: "/", headers: PUBLIC_CACHE_HEADERS },
      { source: "/popular-games", headers: PUBLIC_CACHE_HEADERS },
      { source: "/new-games", headers: PUBLIC_CACHE_HEADERS },
      { source: "/category/:path*", headers: PUBLIC_CACHE_HEADERS },
      { source: "/game/:path*", headers: PUBLIC_CACHE_HEADERS },
      { source: "/about", headers: PUBLIC_CACHE_HEADERS },
      { source: "/faq", headers: PUBLIC_CACHE_HEADERS },
      { source: "/privacy", headers: PUBLIC_CACHE_HEADERS },
      { source: "/terms", headers: PUBLIC_CACHE_HEADERS },
      { source: "/contact", headers: PUBLIC_CACHE_HEADERS },
      { source: "/developers", headers: PUBLIC_CACHE_HEADERS },
      { source: "/blog", headers: PUBLIC_CACHE_HEADERS },
      { source: "/blog/:path*", headers: PUBLIC_CACHE_HEADERS },
    ];
  },
  async rewrites() {
    const key = process.env.INDEXNOW_KEY?.trim();
    if (!key) return [];
    return [
      {
        source: `/${key}.txt`,
        destination: "/api/indexnow/key",
      },
    ];
  },
};

export default nextConfig;
