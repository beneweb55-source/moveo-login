/**
 * QA visuel MOVEO — captures 1440 px et 390 px.
 *
 * - Chromium : binaire npm (@sparticuz/chromium), CDN Playwright bloqué.
 * - Images TMDB : la sandbox n'a pas accès à image.tmdb.org ; chaque
 *   requête interceptée reçoit une affiche SVG déterministe portant le
 *   vrai titre du fixture (`/p{id}` = affiche 2:3, `/b{id}` = plan 16:9).
 *   La composition, les proportions et la typographie sont donc réelles.
 *
 * Usage : LD_LIBRARY_PATH=/tmp/al2023/lib npx tsx scripts/qa-screenshots.ts [prefix]
 */
import { chromium as pwChromium } from "playwright-core";
import sparticuz from "@sparticuz/chromium";
import { mkdirSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { MOVIES, SERIES } from "../lib/tmdb-fixtures";

const BASE = process.env.QA_BASE_URL || "http://localhost:3000";
const OUT = process.env.QA_OUT || "docs/moveo-redesign/qa";
const PREFIX = process.argv[2] || "";

const titleByPath = new Map<string, string>();
for (const item of [...MOVIES, ...SERIES]) {
  if (item.poster_path) titleByPath.set(item.poster_path, item.title || item.name);
  if (item.backdrop_path) titleByPath.set(item.backdrop_path, item.title || item.name);
  const year = String(item.release_date || item.first_air_date || "").slice(0, 4);
  if (item.poster_path) titleByPath.set(item.poster_path + "|year", year);
  if (item.backdrop_path) titleByPath.set(item.backdrop_path + "|year", year);
}

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function placeholderSvg(pathname: string): string {
  const title = titleByPath.get(pathname) || "MOVEO";
  const year = titleByPath.get(pathname + "|year") || "";
  const seed = [...pathname].reduce((a, c) => a + c.charCodeAt(0), 0);
  const isPoster = /\/p\d+\.jpg$/.test(pathname) || /\/c\d+\.jpg$/.test(pathname);
  const isStill = /\/s\d+/.test(pathname);
  const w = 500;
  const h = isPoster ? 750 : isStill ? 281 : 281;
  const light = 10 + (seed % 7);
  const hue = [8, 24, 36, 0, 18][seed % 5];
  const bg = `hsl(${hue} 18% ${light}%)`;
  const bg2 = `hsl(${hue} 14% ${light + 6}%)`;
  const titleSize = isPoster ? 44 : 40;
  const lines = wrapTitle(title, isPoster ? 13 : 16);
  const svgTitle = lines
    .map(
      (line, i) =>
        `<text x="40" y="${h - 120 - (lines.length - 1 - i) * (titleSize + 6)}" fill="#ede7dc" font-family="Georgia, 'Times New Roman', serif" font-size="${titleSize}">${esc(line)}</text>`
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="${bg2}"/>
  </linearGradient></defs>
  <rect width="${w}" height="${h}" fill="url(#g)"/>
  <rect x="40" y="52" width="34" height="3" fill="#e50914"/>
  <text x="40" y="86" fill="rgba(237,231,220,.6)" font-family="monospace" font-size="17" letter-spacing="4">MOVEO</text>
  ${svgTitle}
  ${year ? `<text x="40" y="${h - 56}" fill="rgba(237,231,220,.55)" font-family="monospace" font-size="20" letter-spacing="3">${esc(year)}</text>` : ""}
</svg>`;
}

function wrapTitle(title: string, max: number): string[] {
  const words = title.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const word of words) {
    if ((cur + " " + word).trim().length > max) {
      if (cur) lines.push(cur);
      cur = word;
    } else {
      cur = (cur + " " + word).trim();
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}

interface Shot {
  path: string;
  name: string;
  width: number;
  height: number;
  full?: boolean;
  waitFor?: string;
}

const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };

const SHOTS: Shot[] = [
  { path: "/", name: "home", ...DESKTOP, waitFor: ".mv-poster, .mv-edito-card" },
  { path: "/", name: "home-mobile", ...MOBILE, waitFor: ".mv-poster, .mv-edito-card" },
  { path: "/films", name: "films", ...DESKTOP, waitFor: ".mv-poster" },
  { path: "/series", name: "series", ...DESKTOP, waitFor: ".mv-poster" },
  { path: "/animes", name: "animes", ...DESKTOP, waitFor: ".mv-poster" },
  { path: "/movie/693134", name: "movie-detail", ...DESKTOP, waitFor: "h1" },
  { path: "/movie/693134", name: "movie-detail-mobile", ...MOBILE, waitFor: "h1" },
  { path: "/tv/1396", name: "tv-detail", ...DESKTOP, waitFor: "h1" },
  { path: "/explore/movie?from=1990&to=1999", name: "explore-90s", ...DESKTOP, waitFor: ".mv-poster" },
  { path: "/search/dune", name: "search", ...DESKTOP, waitFor: ".mv-poster" },
  { path: "/turkiye", name: "turkiye", ...DESKTOP, waitFor: "main" },
  { path: "/login", name: "login", ...DESKTOP, waitFor: "form" },
  { path: "/my-list", name: "my-list", ...DESKTOP, waitFor: "main" },
  { path: "/profile", name: "profile", ...DESKTOP, waitFor: "main" },
  { path: "/banned", name: "banned", ...DESKTOP, waitFor: "main" },
  { path: "/register", name: "register", ...DESKTOP, waitFor: "form" },
  { path: "/forgot-password", name: "forgot-password", ...DESKTOP, waitFor: "form" },
];

async function main() {
  mkdirSync(OUT, { recursive: true });
  const execPath = await sparticuz.executablePath();
  const browser = await pwChromium.launch({
    executablePath: execPath,
    args: [...sparticuz.args, "--no-sandbox"],
    headless: true,
  });

  const report: any[] = [];

const ONLY = process.env.ONLY;
const SHOT_LIST = ONLY ? SHOTS.filter((x) => x.name.includes(ONLY)) : SHOTS;
  for (const shot of SHOT_LIST) {
    const ctx = await browser.newContext({
      viewport: { width: shot.width, height: shot.height },
      deviceScaleFactor: 1,
      locale: "fr-FR",
    });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text().slice(0, 200));
    });
    // URL réelles des réponses en échec — message seul ne dit pas quoi
    page.on("response", (res) => {
      if (res.status() >= 400) errors.push(`${res.status()} ${res.url().slice(0, 160)}`);
    });

    await page.route("**://image.tmdb.org/**", (route) => {
      const url = new URL(route.request().url());
      const svg = placeholderSvg(url.pathname);
      route.fulfill({ status: 200, contentType: "image/svg+xml", body: svg });
    });

    try {
      await page.goto(BASE + shot.path, { waitUntil: "domcontentloaded", timeout: 45000 });
      if (shot.waitFor) {
        await page.waitForSelector(shot.waitFor, { timeout: 20000 }).catch(() => {});
      }
      // laisse le temps aux polices/entrées animées de se poser
      await page.evaluate(() => document.fonts.ready).catch(() => {});
      await page.waitForTimeout(1400);

      const file = join(OUT, `${PREFIX}${shot.name}.jpg`);
      await page.screenshot({ path: file, type: "jpeg", quality: 90, fullPage: Boolean(shot.full) });
      // version pleine page pour l'accueil desktop et la fiche film
      if (shot.name === "home") {
        await page.screenshot({ path: join(OUT, `${PREFIX}home-full.jpg`), type: "jpeg", quality: 86, fullPage: true });
      }
      if (shot.name === "movie-detail") {
        await page.screenshot({ path: join(OUT, `${PREFIX}movie-detail-full.jpg`), type: "jpeg", quality: 86, fullPage: true });
      }
      report.push({ name: shot.name, path: shot.path, file, errors: [...new Set(errors)].slice(0, 12) });
      console.log(`✓ ${shot.name} → ${file}`);
    } catch (e: any) {
      report.push({ name: shot.name, path: shot.path, error: String(e).slice(0, 300) });
      console.error(`✗ ${shot.name}: ${e.message}`);
    }
    await ctx.close();
  }

  await browser.close();
  writeFileSync(join(OUT, `${PREFIX}report.json`), JSON.stringify(report, null, 2));
  console.log(`report → ${join(OUT, `${PREFIX}report.json`)}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
