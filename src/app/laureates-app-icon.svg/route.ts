import { readFile } from "node:fs/promises";
import path from "node:path";

async function getClassIconSvg() {
  "use cache";

  const crest = await readFile(
    path.join(process.cwd(), "public", "laureates-logo-teal.svg"),
    "utf8",
  );

  // The inset keeps the entire crest inside the circular safe area for maskable icons.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="#F8F7F4"/>
  <svg x="12" y="12" width="76" height="76">
    ${crest}
  </svg>
</svg>`;
}

export async function GET() {
  return new Response(await getClassIconSvg(), {
    headers: { "Content-Type": "image/svg+xml" },
  });
}
