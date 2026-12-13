/* Captures phase 4 : radio, club, cadeau, mobile. */
import { chromium as pw } from "playwright-core";
import sparticuz from "@sparticuz/chromium";
import { mkdirSync } from "fs";
import { join } from "path";

const BASE = process.env.QA_BASE_URL || "http://localhost:3000";
const OUT = join(__dirname, "..", "docs", "moveo-redesign", "qa");
const svg = (p: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450"><rect width="300" height="450" fill="#16161c"/><text x="150" y="225" fill="#666" font-size="18" text-anchor="middle">${p}</text></svg>`;

async function main() {
  mkdirSync(OUT, { recursive: true });
  const exec = await sparticuz.executablePath();
  const browser = await pw.launch({
    executablePath: exec,
    args: [...sparticuz.args, "--no-sandbox", "--autoplay-policy=no-user-gesture-required"],
    headless: true,
  });
  const shots: { name: string; fn: (page: any) => Promise<void>; mobile?: boolean }[] = [
    { name: "s4p4-home", fn: async (p) => { await p.waitForTimeout(2500); } },
    { name: "s4p4-club", fn: async (p) => {
        await p.locator(".mv-club").scrollIntoViewIfNeeded();
        await p.waitForFunction(() => document.querySelector(".mv-stage.is-open") !== null, null, { timeout: 9000 }).catch(() => {});
        await p.waitForTimeout(2300);
      } },
    { name: "s4p4-gift", fn: async (p) => {
        await p.locator(".mv-mg-btn").scrollIntoViewIfNeeded();
        await p.waitForTimeout(400);
        await p.locator(".mv-mg-btn").click();
        await p.waitForTimeout(900);
      } },
    { name: "s4p4-radio", fn: async (p) => {
        await p.waitForTimeout(2200);
        await p.locator(".mv-radio").screenshot({ path: join(OUT, "s4p4-radio.jpg") });
      } },
    { name: "s4p4-mobile", fn: async (p) => { await p.waitForTimeout(2500); }, mobile: true },
  ];
  for (const shot of shots) {
    const ctx = await browser.newContext({
      viewport: shot.mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      locale: "fr-FR",
    });
    const page = await ctx.newPage();
    await page.route("**://image.tmdb.org/**", (r: any) =>
      r.fulfill({ status: 200, contentType: "image/svg+xml", body: svg(new URL(r.request().url()).pathname) }),
    );
    try {
      await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 45000 });
      await page.waitForSelector(".mv-radio", { timeout: 15000 });
      await shot.fn(page);
      if (shot.name !== "s4p4-radio") {
        await page.screenshot({ path: join(OUT, `${shot.name}.jpg`), quality: 82, type: "jpeg" });
      }
      console.log("✓", shot.name);
    } catch (e: any) {
      console.log("✗", shot.name, e.message.split("\n")[0]);
    }
    await ctx.close();
  }
  await browser.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
