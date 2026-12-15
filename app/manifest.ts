import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AushadhiLens", short_name: "AushadhiLens", description: "Check a medicine bill, find fair prices and recalls.",
    start_url: "/check", display: "standalone", background_color: "#ffffff", theme_color: "#08594a",
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" }],
  };
}
