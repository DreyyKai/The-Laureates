import type { MetadataRoute } from "next";

const classIcon = {
  src: "/laureates-app-icon.svg",
  sizes: "any",
  type: "image/svg+xml",
};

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
      { ...classIcon, purpose: "any" },
      { ...classIcon, purpose: "maskable" },
    ],
  };
}
