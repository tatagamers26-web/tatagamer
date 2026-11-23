import type { MetadataRoute } from "next";

/**
 * PWA Web App Manifest
 *
 * Configures TataGamer as a progressive web app capable of standalone installation
 * on desktop (Chrome/Edge/Safari) and mobile (Android/iOS) without browser address bars.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TataGamer - Free Online Games",
    short_name: "TataGamer",
    description:
      "Play free online games on TataGamer. No download, no install - instant play in your browser!",
    start_url: "/",
    display: "standalone",
    background_color: "#0f172a",
    theme_color: "#0f172a",
    orientation: "any",
    categories: ["games", "entertainment"],
    icons: [
      {
        src: "/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
