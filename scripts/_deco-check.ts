/* Inventaire des décorations de saison sur la home — présence DOM + capture. */
import { chromium as pw } from "playwright-core";
import sparticuz from "@sparticuz/chromium";
import { mkdirSync } from "fs";
import { join } from "path";

const OUT = join(process.cwd(), "docs/moveo-redesign/qa");

(async () => {
  mkdirSync(OUT, { recursive: true });
  const exec = await sparticuz.executablePath();
  const browser = await pw.launch({
    executablePath: exec,
    args: [...sparticuz.args, "--no-sandbox"],
    headless: true,
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("http://localhost:3000/", { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(3500);

  const inv = await page.evaluate(`(() => {
    const has = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const cs = getComputedStyle(el);
      return cs.display !== "none" && cs.visibility !== "hidden" && cs.opacity !== "0";
    };
    const html = document.documentElement;
    const header = document.querySelector("header, .moveo-header, [class*=header]");
    const after = header ? getComputedStyle(header, "::after") : null;
    return {
      isSeasonal: html.classList.contains("is-seasonal"),
      snowCanvas: document.querySelectorAll("canvas.mv-snow").length,
      snowVisible: has("canvas.mv-snow"),
      frostPane: has(".mv-frost-pane"),
      frost: document.querySelectorAll(".mv-frost").length,
      headerLights: !!after && after.display !== "none",
      fir: document.querySelectorAll("[class*=fir]").length,
      tickets: document.querySelectorAll("[class*=ticket]").length,
      logoHat: document.querySelectorAll(".mv-logo-hat").length,
      wmHat: document.querySelectorAll(".mv-wm-hat").length,
      seasonalBand: document.querySelectorAll("[class*=seasonal], [class*=noel]").length,
      club: document.querySelectorAll("[class*=club]").length,
      mvNodes: document.querySelectorAll("[class*=mv-]").length
    };
  })()`);
  console.log(JSON.stringify(inv, null, 2));
  console.log("pageerrors:", errors.length ? errors.join(" | ") : "none");

  await page.screenshot({ path: join(OUT, "deco-home.jpg"), type: "jpeg", quality: 88 });
  // scroll vers la section Noël / rubriques
  await page.evaluate("window.scrollTo(0, Math.round(document.body.scrollHeight * 0.35))");
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(OUT, "deco-mid.jpg"), type: "jpeg", quality: 88 });
  await page.evaluate("window.scrollTo(0, document.body.scrollHeight)");
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(OUT, "deco-footer.jpg"), type: "jpeg", quality: 88 });

  // mobile
  const m = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const merr: string[] = [];
  m.on("pageerror", (e) => merr.push(String(e)));
  await m.goto("http://localhost:3000/", { waitUntil: "networkidle", timeout: 60000 });
  await m.waitForTimeout(6000);
  const minv = await m.evaluate(`(() => {
    const h1 = document.querySelector(".moveo-hero h1, .moveo-hero-fallback h1");
    const syn = document.querySelector(".moveo-hero-synopsis");
    const hero = document.querySelector(".moveo-hero");
    return {
      h1: h1 ? h1.textContent : null,
      syn: syn ? syn.textContent : null,
      heroBox: hero ? hero.getBoundingClientRect().height : null,
      ornaments: document.querySelectorAll(".mv-ornaments .mv-orn").length,
      snowCanvas: document.querySelectorAll("canvas.mv-snow").length
    };
  })()`);
  console.log("mobile:", JSON.stringify(minv), "errors:", merr.length ? merr.join(" | ") : "none");
  await m.screenshot({ path: join(OUT, "deco-mobile.jpg"), type: "jpeg", quality: 88 });
  await m.close();
  await browser.close();
  console.log("shots written");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
