/**
 * QA Hero « less text, more cinema » — captures desktop + mobile.
 * Usage : LD_LIBRARY_PATH=/tmp/al2023/lib npx tsx scripts/_hero-shots.ts
 */
import { chromium as pw } from "playwright-core";
import sparticuz from "@sparticuz/chromium";
import { mkdirSync } from "fs";
import { join } from "path";
import { MOVIES, SERIES } from "../lib/tmdb-fixtures";

const BASE = process.env.QA_BASE_URL || "http://localhost:3000";
const OUT = process.env.QA_OUT || "docs/moveo-redesign/qa";

const titleByPath = new Map<string, string>();
for (const item of [...MOVIES, ...SERIES] as any[]) {
  if (item.poster_path) titleByPath.set(item.poster_path, item.title || item.name);
  if (item.backdrop_path) titleByPath.set(item.backdrop_path, item.title || item.name);
}
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function svg(pathname: string) {
  const title = titleByPath.get(pathname.replace(/^\/t\/p\/[^/]+/, "")) || titleByPath.get(pathname) || "MOVEO";
  const isPoster = /\/p\d+\.jpg$/.test(pathname);
  const h = isPoster ? 750 : 281;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="${h}" viewBox="0 0 500 ${h}"><rect width="500" height="${h}" fill="#17120f"/><rect x="40" y="52" width="34" height="3" fill="#e50914"/><text x="40" y="86" fill="rgba(237,231,220,.6)" font-family="monospace" font-size="17" letter-spacing="4">MOVEO</text><text x="40" y="${h - 60}" fill="#ede7dc" font-family="Georgia, serif" font-size="28">${esc(title.slice(0, 22))}</text></svg>`;
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const exec = await sparticuz.executablePath();
  const browser = await pw.launch({ executablePath: exec, args: [...sparticuz.args, "--no-sandbox"], headless: true });
  const errors: string[] = [];

  for (const shot of [
    { name: "desktop", mobile: false },
    { name: "mobile", mobile: true },
  ]) {
    const ctx = await browser.newContext({
      viewport: shot.mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      locale: "fr-FR",
    });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(`${shot.name}: ${String(e).slice(0, 140)}`));
    await page.route("**://image.tmdb.org/**", (r) =>
      r.fulfill({ status: 200, contentType: "image/svg+xml", body: svg(new URL(r.request().url()).pathname) })
    );
    try {
      await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 45000 });
      await page.waitForSelector(".moveo-hero h1", { timeout: 30000 });
      await page.evaluate("window.__x = 1");
      await page.evaluate(() => document.fonts.ready).catch(() => {});
      await page.waitForTimeout(2600);
      const hero = page.locator(".moveo-hero").first();
      await hero.scrollIntoViewIfNeeded({ timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(400);
      await hero.screenshot({ path: join(OUT, `hero-${shot.name}.jpg`), type: "jpeg", quality: 93, timeout: 15000 });
      // compte le texte visible dans le hero
      const audit = (await page.evaluate(
        `(() => {
          const hero = document.querySelector(".moveo-hero");
          const texts = Array.from(hero.querySelectorAll("h1, p, .moveo-hero-kicker, .moveo-hero-meta, .moveo-hero-greeting, .mv-btn"))
            .map((el) => (el.textContent || "").trim().replace(/\\s+/g, " "))
            .filter((t) => t.length > 0);
          const syn = hero.querySelector(".moveo-hero-synopsis");
          return { texts, synLines: syn ? Math.round(syn.getBoundingClientRect().height / parseFloat(getComputedStyle(syn).lineHeight)) : 0 };
        })()`
      )) as any;
      console.log(`✓ ${shot.name} · synopsis lignes: ${audit.synLines}`);
      audit.texts.forEach((t: string) => console.log(`   · ${t.slice(0, 90)}`));
    } catch (e) {
      console.log(`✗ ${shot.name}: ${String(e).slice(0, 180)}`);
    }
    await ctx.close();
  }
  await browser.close();
  console.log(errors.length ? "pageerrors: " + errors.join(" | ") : "pageerrors: none");
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
