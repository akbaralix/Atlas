import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ATLAS — B2B Textile Marketplace",
    short_name: "ATLAS",
    description: "B2B marketplace connecting textile manufacturers with international buyers.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#2203fc",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
