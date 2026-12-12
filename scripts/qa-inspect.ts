/**
 * Inspection décorative phase3 — captures rapprochées des décorations
 * avant retravail (ornements, pellicule, neige, guirlande, sapin, ruban).
 * Usage : LD_LIBRARY_PATH=/tmp/al2023/lib npx tsx scripts/qa-inspect.ts [prefix]
 */
import { chromium as pw } from "playwright-core";
import sparticuz from "@sparticuz/chromium";
import { mkdirSync } from "fs";
import { join } from "path";
import { MOVIES, SERIES } from "../lib/tmdb-fixtures";

const BASE = process.env.QA_BASE_URL || "http://localhost:3000";
const OUT = process.env.QA_OUT || "docs/moveo-redesign/qa";
const PREFIX = process.argv[2] || "s4-insp-";

const titleByPath = new Map<string, string>();
for (const item of [...MOVIES, ...SERIES] as any[]) {
  if (item.poster_path) titleByPath.set(item.poster_path, item.title || item.name);
  if (item.backdrop_path) titleByPath.set(item.backdrop_path, item.title || item.name);
}
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function svg(pathname: string) {
  const title = titleByPath.get(pathname) || "MOVEO";
  const isPoster = /\/p\d+\.jpg$/.test(pathname);
  const h = isPoster ? 750 : 281;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="${h}" viewBox="0 0 500 ${h}"><rect width="500" height="${h}" fill="#17120f"/><rect x="40" y="52" width="34" height="3" fill="#e50914"/><text x="40" y="86" fill="rgba(237,231,220,.6)" font-family="monospace" font-size="17" letter-spacing="4">MOVEO</text><text x="40" y="${h - 60}" fill="#ede7dc" font-family="Georgia, serif" font-size="28">${esc(title.slice(0, 20))}</text></svg>`;
}

interface Shot { name: string; sel: string; pad?: number; mobile?: boolean; waitFor?: string }

const SHOTS: Shot[] = [
  { name: "ornaments", sel: ".mv-ornaments", waitFor: ".mv-poster" },
  { name: "filmstrip", sel: ".mv-filmstrip", waitFor: ".mv-poster" },
  { name: "snowedge-band", sel: ".mv-seasonal-band .mv-snowedge", waitFor: ".mv-seasonal-title" },
  { name: "reel", sel: ".mv-reel-orn", waitFor: ".mv-seasonal-title" },
  { name: "ticket", sel: ".mv-ticket", waitFor: ".mv-seasonal-title" },
  { name: "bow", sel: ".mv-seancebow", waitFor: ".mv-seasonal-title" },
  { name: "garland", sel: ".mv-footer .mv-garland", waitFor: ".mv-seasonal-title" },
  { name: "fir-footer", sel: ".mv-fir-footer", waitFor: ".mv-seasonal-title" },
  { name: "fir-inline", sel: ".mv-fir-inline", waitFor: ".mv-seasonal-title" },
  { name: "frost", sel: ".mv-frost-hero", waitFor: ".mv-poster" },
  { name: "snowedge-footer", sel: ".mv-footer .mv-snowedge", waitFor: ".mv-seasonal-title" },
  { name: "ornaments-mobile", sel: ".mv-ornaments", waitFor: ".mv-poster", mobile: true },
];

async function main() {
  mkdirSync(OUT, { recursive: true });
  const exec = await sparticuz.executablePath();
  const browser = await pw.launch({ executablePath: exec, args: [...sparticuz.args, "--no-sandbox"], headless: true });
  for (const shot of SHOTS) {
    const ctx = await browser.newContext({
      viewport: shot.mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      locale: "fr-FR",
    });
    const page = await ctx.newPage();
    if (shot.name === "reel") await page.emulateMedia({ reducedMotion: "reduce" });
    await page.route("**://image.tmdb.org/**", (r) => r.fulfill({ status: 200, contentType: "image/svg+xml", body: svg(new URL(r.request().url()).pathname) }));
    try {
      await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 45000 });
      await page.waitForSelector(shot.waitFor || ".mv-poster", { timeout: 30000 });
      await page.evaluate("window.__name = (fn) => fn");
      await page.evaluate(() => document.fonts.ready).catch(() => {});
      await page.waitForTimeout(2500);
      const el = page.locator(shot.sel).first();
      await el.scrollIntoViewIfNeeded({ timeout: 10000 });
      await page.waitForTimeout(900);
      const file = join(OUT, `${PREFIX}${shot.name}.jpg`);
      await el.screenshot({ path: file, type: "jpeg", quality: 92, timeout: 15000 });
      console.log(`✓ ${shot.name}`);
    } catch (e) {
      console.log(`✗ ${shot.name}: ${String(e).slice(0, 200)}`);
    }
    await ctx.close();
  }
  await browser.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
