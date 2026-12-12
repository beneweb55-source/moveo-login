/**
 * QA visuel — décors « CINÉMA × NOËL » (phase 2).
 * Cibles précises : hero, bande programme, LA SÉANCE DE MINUIT, pied de
 * page, sections marquées — desktop 1440 et mobile 390.
 *
 * Usage : LD_LIBRARY_PATH=/tmp/al2023/lib npx tsx scripts/qa-seasonal.ts [prefix] [ONLY=name]
 */
import { chromium as pwChromium } from "playwright-core";
import sparticuz from "@sparticuz/chromium";
import { mkdirSync } from "fs";
import { join } from "path";
import { MOVIES, SERIES } from "../lib/tmdb-fixtures";

const BASE = process.env.QA_BASE_URL || "http://localhost:3000";
const OUT = process.env.QA_OUT || "docs/moveo-redesign/qa";
const PREFIX = process.argv[2] || "s2-";
const ONLY = process.argv[3] || process.env.ONLY || "";

const titleByPath = new Map<string, string>();
for (const item of [...MOVIES, ...SERIES]) {
  if (item.poster_path) titleByPath.set(item.poster_path, item.title || item.name);
  if (item.backdrop_path) titleByPath.set(item.backdrop_path, item.title || item.name);
}

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function placeholderSvg(pathname: string): string {
  const title = titleByPath.get(pathname) || "MOVEO";
  const seed = [...pathname].reduce((a, c) => a + c.charCodeAt(0), 0);
  const isPoster = /\/p\d+\.jpg$/.test(pathname) || /\/c\d+\.jpg$/.test(pathname);
  const h = isPoster ? 750 : 281;
  const light = 10 + (seed % 7);
  const hue = [8, 24, 36, 0, 18][seed % 5];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="${h}" viewBox="0 0 500 ${h}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="hsl(${hue} 18% ${light}%)"/><stop offset="1" stop-color="hsl(${hue} 14% ${light + 6}%)"/>
  </linearGradient></defs>
  <rect width="500" height="${h}" fill="url(#g)"/>
  <rect x="40" y="52" width="34" height="3" fill="#e50914"/>
  <text x="40" y="86" fill="rgba(237,231,220,.6)" font-family="monospace" font-size="17" letter-spacing="4">MOVEO</text>
  <text x="40" y="${h - 60}" fill="#ede7dc" font-family="Georgia, serif" font-size="34">${esc(title.slice(0, 18))}</text>
</svg>`;
}

interface Shot {
  name: string;
  path: string;
  width: number;
  height: number;
  scrollTo?: string;
  waitFor?: string;
}

const D = { width: 1440, height: 900 };
const M = { width: 390, height: 844 };

const SHOTS: Shot[] = [
  { name: "hero", path: "/", ...D, waitFor: ".mv-poster" },
  { name: "programme", path: "/", ...D, scrollTo: ".moveo-programme", waitFor: ".mv-seasonal-title" },
  { name: "edito", path: "/", ...D, scrollTo: ".mv-edito, .mv-section-idx", waitFor: ".mv-seasonal-title" },
  { name: "seance", path: "/", ...D, scrollTo: ".mv-seasonal-band", waitFor: ".mv-seasonal-title" },
  { name: "footer", path: "/", ...D, scrollTo: ".mv-footer", waitFor: ".mv-seasonal-title" },
  { name: "hero-mobile", path: "/", ...M, waitFor: ".mv-poster" },
  { name: "rubriques", path: "/", ...D, scrollTo: "#seance-rubriques", waitFor: ".mv-seasonal-title" },
  { name: "rail-noel", path: "/", ...D, scrollTo: 'section[aria-label="Films de Noël"]', waitFor: ".mv-seasonal-title" },
  { name: "seance-mobile", path: "/", ...M, scrollTo: ".mv-seasonal-band", waitFor: ".mv-seasonal-title" },
  { name: "footer-mobile", path: "/", ...M, scrollTo: ".mv-footer", waitFor: ".mv-seasonal-title" },
  { name: "films-programme", path: "/films", ...D, scrollTo: ".moveo-programme" },
];

async function main() {
  mkdirSync(OUT, { recursive: true });
  const execPath = await sparticuz.executablePath();
  const browser = await pwChromium.launch({
    executablePath: execPath,
    args: [...sparticuz.args, "--no-sandbox"],
    headless: true,
  });

  const list = ONLY ? SHOTS.filter((s) => s.name.includes(ONLY)) : SHOTS;
  for (const shot of list) {
    const ctx = await browser.newContext({
      viewport: { width: shot.width, height: shot.height },
      deviceScaleFactor: 1,
      locale: "fr-FR",
    });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));

    await page.route("**://image.tmdb.org/**", (route) => {
      const url = new URL(route.request().url());
      route.fulfill({ status: 200, contentType: "image/svg+xml", body: placeholderSvg(url.pathname) });
    });

    try {
      await page.goto(BASE + shot.path, { waitUntil: "domcontentloaded", timeout: 45000 });
      // contenu stable d'abord : les rails arrivent en client, la page grandit
      await page.waitForSelector(shot.waitFor || ".mv-poster", { timeout: 25000 }).catch(() => {});
      await page.evaluate(() => document.fonts.ready).catch(() => {});
      await page.waitForTimeout(1500);
      if (shot.scrollTo) {
        // deux ancres : la mise en page peut encore bouger entre-temps
        for (let i = 0; i < 2; i++) {
          await page
            .evaluate((sel) => document.querySelector(sel)?.scrollIntoView({ block: "start" }), shot.scrollTo)
            .catch(() => {});
          await page.waitForTimeout(700);
        }
      }
      await page.waitForTimeout(900);

      const file = join(OUT, `${PREFIX}${shot.name}.jpg`);
      await page.screenshot({ path: file, type: "jpeg", quality: 90 });
      console.log(`✓ ${shot.name} → ${file}${errors.length ? `  [${errors.length} err]` : ""}`);
    } catch (e) {
      console.log(`✗ ${shot.name}: ${String(e).slice(0, 240)}`);
    }
    await ctx.close();
  }

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
