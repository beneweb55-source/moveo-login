/**
 * Captures pleine page (desktop) pour inspecter toutes les sections :
 * bande éditoriale, Top 10, mosaïque, module Noël, CTA, footer.
 * Usage : LD_LIBRARY_PATH=/tmp/al2023/lib npx tsx scripts/qa-full.ts
 */
import { chromium as pw } from "playwright-core";
import sparticuz from "@sparticuz/chromium";
import fs from "fs";
import path from "path";

const OUT = path.join(process.cwd(), "docs/moveo-redesign/qa");
const BASE = process.env.QA_BASE || "http://localhost:3000";

const SHOTS: { name: string; url: string; full: boolean }[] = [
  { name: "full-home", url: "/", full: true },
  { name: "full-films", url: "/films", full: true },
  { name: "full-movie", url: "/movie/693134", full: true },
  { name: "full-tv", url: "/tv/1399", full: true },
  { name: "full-login", url: "/login", full: false },
];

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const executablePath = await sparticuz.executablePath();
  const browser = await pw.launch({
    executablePath,
    args: [...sparticuz.args, "--no-sandbox"],
    headless: true,
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" });

  // Images TMDB : placeholders SVG déterministes (sandbox sans réseau).
  await page.route("**/image.tmdb.org/**", (route) => {
    const pathname = new URL(route.request().url()).pathname;
    const m = pathname.match(/^\/t\/p\/[^/]+\/(.+)$/);
    const file = m ? m[1] : "x.jpg";
    const w = file.includes("backdrop") ? 1280 : 500;
    const h = file.includes("backdrop") ? 720 : 750;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#241a18"/><stop offset="1" stop-color="#0f0d0c"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><rect x="40" y="52" width="34" height="3" fill="#e50914"/><text x="40" y="110" fill="rgba(242,239,233,.5)" font-family="monospace" font-size="26" letter-spacing="6">MOVEO</text></svg>`;
    route.fulfill({ status: 200, contentType: "image/svg+xml", body: svg });
  });

  for (const shot of SHOTS) {
    try {
      await page.goto(BASE + shot.url, { waitUntil: "domcontentloaded", timeout: 60000 });
      await page.waitForTimeout(3500);
      const file = path.join(OUT, `${shot.name}.jpg`);
      await page.screenshot({ path: file, fullPage: shot.full, type: "jpeg", quality: 88 });
      console.log(`✓ ${shot.name} → ${file}`);
    } catch (e) {
      console.log(`✗ ${shot.name}: ${(e as Error).message.split("\n")[0]}`);
    }
  }

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
