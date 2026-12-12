/* Captures de diagnostic phase5 : vues contextuelles. */
import { chromium as pw } from "playwright-core";
import sparticuz from "@sparticuz/chromium";
import { mkdirSync } from "fs";
import { join } from "path";
const BASE = "http://localhost:3000";
const OUT = join(__dirname, "..", "docs", "moveo-redesign", "qa");
const svg = (p: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450"><rect width="300" height="450" fill="#1a1418"/><text x="150" y="225" fill="#8a6a5a" font-size="16" text-anchor="middle">${p.slice(-18)}</text></svg>`;
async function main() {
  mkdirSync(OUT, { recursive: true });
  const exec = await sparticuz.executablePath();
  const browser = await pw.launch({
    executablePath: exec,
    args: [...sparticuz.args, "--no-sandbox", "--autoplay-policy=no-user-gesture-required"],
    headless: true,
  });
  const shots: { name: string; sel?: string; scroll?: string; mobile?: boolean }[] = [
    { name: "s5-hero" },
    { name: "s5-band", scroll: ".mv-seasonal-band" },
    { name: "s5-rail", scroll: ".mv-filmstrip-wrap" },
    { name: "s5-seance", scroll: ".mv-reel-orn" },
    { name: "s5-club", scroll: ".mv-club" },
    { name: "s5-footer", scroll: ".mv-footer" },
    { name: "s5-mobile", mobile: true },
  ];
  for (const shot of shots) {
    const ctx = await browser.newContext({
      viewport: shot.mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      deviceScaleFactor: 2, locale: "fr-FR",
    });
    const page = await ctx.newPage();
    await page.route("**://image.tmdb.org/**", (r: any) =>
      r.fulfill({ status: 200, contentType: "image/svg+xml", body: svg(new URL(r.request().url()).pathname) }));
    try {
      await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 45000 });
      await page.waitForSelector(".mv-poster, .moveo-hero", { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(2600);
      if (shot.scroll) {
        await page.locator(shot.scroll).first().scrollIntoViewIfNeeded();
        await page.waitForTimeout(700);
      }
      await page.screenshot({ path: join(OUT, `${shot.name}.jpg`), quality: 82, type: "jpeg" });
      console.log("✓", shot.name);
    } catch (e: any) { console.log("✗", shot.name, e.message.split("\n")[0]); }
    await ctx.close();
  }
  await browser.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
