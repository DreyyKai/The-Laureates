import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "The Laureates — Class of '25",
    short_name: "Laureates '25",
    description:
      "Final-year medical school cohort dashboard for Study Vault, Ward Chronicles, Clearance, and Yearbook.",
    start_url: "/",
    display: "standalone",
    background_color: "#DBD3C8",
    theme_color: "#1E5768",
    orientation: "portrait",
    icons: [
      {
        src: "/laureates-logo-teal.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
