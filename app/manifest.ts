import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "SMAISMA Specialty Coffee",
    short_name: "SMAISMA",
    description: "Explore the SMAISMA menu, find your drink, and compare drinks.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#211810",
    theme_color: "#211810",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
