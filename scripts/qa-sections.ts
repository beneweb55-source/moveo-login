/**
 * Captures ciblées par section (scrollIntoView + screenshot d'élément).
 * Usage : LD_LIBRARY_PATH=/tmp/al2023/lib npx tsx scripts/qa-sections.ts
 */
import { chromium as pw } from "playwright-core";
import sparticuz from "@sparticuz/chromium";
import fs from "fs";
import path from "path";

const OUT = path.join(process.cwd(), "docs/moveo-redesign/qa");
const BASE = process.env.QA_BASE || "http://localhost:3000";

type Shot = { name: string; url: string; selector: string; mode?: "view"; click?: string; viewport?: { width: number; height: number } };

const SHOTS: Shot[] = [
  { name: "sec-rail", url: "/", selector: ".moveo-rail" },
  { name: "sec-edito", url: "/", selector: ".mv-paper", mode: "view" },
  { name: "sec-top10", url: "/", selector: ".mv-top10" },
  { name: "sec-mosaic", url: "/", selector: ".mv-mosaic" },
  { name: "sec-seasonal", url: "/", selector: ".mv-seasonal-band" },
  { name: "sec-footer", url: "/", selector: ".mv-footer" },
  { name: "sec-cta", url: "/", selector: ".mv-cta", mode: "view" },
  { name: "sec-sources", url: "/movie/693134", selector: ".moveo-player-section", mode: "view" },
  { name: "sec-detail-lower", url: "/movie/693134", selector: ".moveo-detail-hero", mode: "view" },
  { name: "sec-explore", url: "/explore/movie?from=1990&to=1999", selector: "div[class*=\"grid-cols-2\"]", mode: "view" },
  { name: "sec-sources-open", url: "/movie/693134", selector: ".moveo-player-section", mode: "view", click: "[aria-expanded]" },
  { name: "sec-home-tablet", url: "/", selector: ".moveo-hero", mode: "view", viewport: { width: 768, height: 1024 } },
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

  await page.route("**/image.tmdb.org/**", (route) => {
    const pathname = new URL(route.request().url()).pathname;
    const m = pathname.match(/^\/t\/p\/[^/]+\/(.+)$/);
    const file = m ? m[1] : "x.jpg";
    const w = file.includes("backdrop") ? 1280 : 500;
    const h = file.includes("backdrop") ? 720 : 750;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#241a18"/><stop offset="1" stop-color="#0f0d0c"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><rect x="40" y="52" width="34" height="3" fill="#e50914"/><text x="40" y="110" fill="rgba(242,239,233,.5)" font-family="monospace" font-size="26" letter-spacing="6">MOVEO</text></svg>`;
    route.fulfill({ status: 200, contentType: "image/svg+xml", body: svg });
  });

  const only = process.env.ONLY;
  const list = only ? SHOTS.filter((s) => s.name.includes(only)) : SHOTS;
  let currentUrl = "";
  for (const shot of list) {
    try {
      if (currentUrl !== shot.url) {
        await page.goto(BASE + shot.url, { waitUntil: "domcontentloaded", timeout: 60000 });
        await page.waitForTimeout(3000);
        // esbuild keepNames injecte `__name` dans les fonctions sérialisées :
        // le shim doit exister DANS la page avant tout evaluate(fn).
        await page.evaluate("window.__name = (fn) => fn").catch(() => undefined);
        currentUrl = shot.url;
      }
      if (shot.viewport) await page.setViewportSize(shot.viewport);
      else await page.setViewportSize({ width: 1440, height: 900 });
      const el = page.locator(shot.selector).first();
      await el.waitFor({ state: "attached", timeout: 25000 });
      await el.scrollIntoViewIfNeeded({ timeout: 15000 });
      if (shot.click) {
        const btn = page.locator(`${shot.selector} ${shot.click}`).first();
        await btn.click({ timeout: 10000 }).catch(() => undefined);
        await page.waitForTimeout(900);
        const options = page.locator("#moveo-source-options");
        await options
          .evaluate((el: Element) => el.scrollIntoView({ block: "center" }))
          .catch(() => undefined);
      }
      await page.waitForTimeout(900);
      const file = path.join(OUT, `${shot.name}.jpg`);
      if (shot.mode === "view") {
        await page.screenshot({ path: file, type: "jpeg", quality: 88, timeout: 20000 });
      } else {
        await el.screenshot({ path: file, type: "jpeg", quality: 88, timeout: 20000 });
      }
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
