/**
 * QA bonnet de Noël sur le M — captures à la taille d'affichage réelle.
 * Usage : LD_LIBRARY_PATH=/tmp/al2023/lib npx tsx scripts/_hat-shots.ts
 */
import { chromium as pw } from "playwright-core";
import sparticuz from "@sparticuz/chromium";
import { mkdirSync } from "fs";
import { join } from "path";

const BASE = process.env.QA_BASE_URL || "http://localhost:3000";
const OUT = process.env.QA_OUT || "docs/moveo-redesign/qa";

async function main() {
  mkdirSync(OUT, { recursive: true });
  const exec = await sparticuz.executablePath();
  const browser = await pw.launch({ executablePath: exec, args: [...sparticuz.args, "--no-sandbox"], headless: true });
  const errors: string[] = [];

  const shoot = async (
    name: string,
    url: string,
    sel: string,
    mobile: boolean,
    nth = 0
  ) => {
    const ctx = await browser.newContext({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      locale: "fr-FR",
    });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(`${name}: ${String(e).slice(0, 140)}`));
    try {
      await page.goto(BASE + url, { waitUntil: "domcontentloaded", timeout: 45000 });
      await page.waitForSelector(sel, { timeout: 30000 });
      await page.evaluate("window.__x = 1");
      await page.evaluate(() => document.fonts.ready).catch(() => {});
      await page.waitForTimeout(2200);
      const el = page.locator(sel).nth(nth);
      await el.scrollIntoViewIfNeeded({ timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(500);
      const file = join(OUT, `hat-${name}.jpg`);
      if (name.startsWith("login")) {
        // clip avec marge : le bonnet déborde de la boite du h1
        const bb = (await el.boundingBox())!;
        await page.screenshot({
          path: file,
          type: "jpeg",
          quality: 93,
          clip: {
            x: Math.max(0, bb.x - 56),
            y: Math.max(0, bb.y - 56),
            width: bb.width + 112,
            height: bb.height + 112,
          },
        });
      } else if (name === "header-full") {
        await page.screenshot({ path: file, type: "jpeg", quality: 93, clip: { x: 0, y: 0, width: 1440, height: 240 } });
      } else {
        const target = el.locator("xpath=..");
        await target.screenshot({ path: file, type: "jpeg", quality: 93, timeout: 12000 });
      }
      // mesures : boîte du bonnet vs boîte du logo
      const hatSel = name.startsWith("login") ? ".mv-wm-hat" : ".mv-logo-hat";
      const boxes = (await page.evaluate(
        `(() => {
          const hat = document.querySelector(` + JSON.stringify(hatSel) + `);
          if (!hat) return null;
          const hb = hat.getBoundingClientRect();
          const logo = hat.closest(".mv-logo-zone, .mv-wm");
          const lb = logo ? logo.getBoundingClientRect() : null;
          const cs = getComputedStyle(hat);
          return { hat: { x: hb.x, y: hb.y, w: hb.width, h: hb.height }, logo: lb && { x: lb.x, y: lb.y, w: lb.width, h: lb.height }, display: cs.display };
        })()`
      )) as any;
      // test extinction hors saison
      await page.evaluate("document.documentElement.classList.remove('is-seasonal')");
      await page.waitForTimeout(200);
      const off = (await page.evaluate(
        `getComputedStyle(document.querySelector(` + JSON.stringify(hatSel) + `)).display`
      )) as string;
      console.log(`✓ ${name} hat=${JSON.stringify(boxes && boxes.hat)} display_saison=${boxes && boxes.display} display_hors_saison=${off}`);
    } catch (e) {
      console.log(`✗ ${name}: ${String(e).slice(0, 180)}`);
    }
    await ctx.close();
  };

  await shoot("header", "/", ".mv-logo-zone", false, 0);
  await shoot("header-full", "/", ".mv-logo-zone", false, 0);
  await shoot("header-mobile", "/", ".mv-logo-zone", true, 0);
  await shoot("footer", "/", ".mv-logo-zone", false, 1);
  await shoot("login", "/login", ".mv-wm", false);
  await shoot("login-gradient", "/forgot-password", ".mv-wm", false);

  await browser.close();
  console.log(errors.length ? "pageerrors: " + errors.join(" | ") : "pageerrors: none");
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
