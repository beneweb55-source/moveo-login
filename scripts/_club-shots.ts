/**
 * QA December Movie Club — « une visite, une porte, un film ».
 * Scénarios : visite1/2/3, refresh, navigation interne, porte 24, finale,
 * mouvement réduit, mobile. Captures + journal d'état.
 * Usage : LD_LIBRARY_PATH=/tmp/al2023/lib npx tsx scripts/_club-shots.ts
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

const STATE = "moveo.club.state";
const SESSION = "moveo.club.session";

async function main() {
  mkdirSync(OUT, { recursive: true });
  const exec = await sparticuz.executablePath();
  const browser = await pw.launch({ executablePath: exec, args: [...sparticuz.args, "--no-sandbox"], headless: true });
  const errors: string[] = [];
  const log = (...a: unknown[]) => console.log("·", ...a);

  const newPage = async (mobile = false, reduced = false) => {
    const ctx = await browser.newContext({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      locale: "fr-FR",
      reducedMotion: reduced ? "reduce" : "no-preference",
    });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
    await page.route("**://image.tmdb.org/**", (r) =>
      r.fulfill({ status: 200, contentType: "image/svg+xml", body: svg(new URL(r.request().url()).pathname) })
    );
    return { ctx, page };
  };

  const shot = async (page: any, name: string) => {
    const el = page.locator(".mv-stage").first();
    await el.scrollIntoViewIfNeeded({ timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(350);
    await el.screenshot({ path: join(OUT, `club-${name}.jpg`), type: "jpeg", quality: 93, timeout: 15000 });
    log(`capture club-${name}`);
  };
  const readState = (page: any) => page.evaluate(`localStorage.getItem('${STATE}')`);
  const readSession = (page: any) => page.evaluate(`sessionStorage.getItem('${SESSION}')`);
  const doorOf = async (page: any) =>
    (await page.locator(".mv-club-progress span").first().textContent().catch(() => "")) || "";
  const filmOf = async (page: any) =>
    (await page.locator(".mv-club-ticket h3").first().textContent().catch(() => "")) || "";
  const waitOpen = async (page: any) => {
    await page
      .waitForFunction(() => document.querySelector(".mv-stage.is-open") !== null, null, { timeout: 10000 })
      .catch(() => {});
    await page.waitForTimeout(2400);
  };

  // ── Visite 1 (contexte vierge) ─────────────────────────────
  const v1 = await newPage();
  await v1.page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 45000 });
  await v1.page.waitForSelector(".mv-stage", { timeout: 30000 });
  await waitOpen(v1.page);
  log("visite1 · état:", await readState(v1.page), "| porte:", await doorOf(v1.page), "| film:", await filmOf(v1.page));
  await shot(v1.page, "v1");

  // ── Refresh : même session, aucune porte de plus ───────────
  const stateBefore = await readState(v1.page);
  const filmBefore = await filmOf(v1.page);
  await v1.page.reload({ waitUntil: "domcontentloaded" });
  await v1.page.waitForSelector(".mv-stage", { timeout: 30000 });
  await waitOpen(v1.page);
  const stateAfter = await readState(v1.page);
  const filmAfter = await filmOf(v1.page);
  log("refresh · état identique:", stateBefore === stateAfter, "| film identique:", filmBefore === filmAfter, "| porte:", await doorOf(v1.page));
  if (stateBefore !== stateAfter || filmBefore !== filmAfter) throw new Error("refresh a débloqué une porte !");
  await shot(v1.page, "refresh");

  // ── Navigation interne (rechargement même onglet) ──────────
  await v1.page.goto(BASE + "/films", { waitUntil: "domcontentloaded", timeout: 45000 });
  await v1.page.waitForTimeout(1200);
  const stateNav = await readState(v1.page);
  await v1.page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 45000 });
  await v1.page.waitForSelector(".mv-stage", { timeout: 30000 });
  log("navigation interne · état inchangé:", stateNav === stateBefore);
  if (stateNav !== stateBefore) throw new Error("navigation interne a débloqué une porte !");

  // ── Visite 2 : nouvelle session (marqueur effacé) ──────────
  await v1.page.evaluate(`sessionStorage.removeItem('${SESSION}')`);
  await v1.page.reload({ waitUntil: "domcontentloaded" });
  await v1.page.waitForSelector(".mv-stage", { timeout: 30000 });
  await waitOpen(v1.page);
  const film2 = await filmOf(v1.page);
  log("visite2 · état:", await readState(v1.page), "| porte:", await doorOf(v1.page), "| film:", film2, "| ≠ visite1:", film2 !== filmBefore);
  if (film2 === filmBefore) throw new Error("film répété à la visite2 !");
  await shot(v1.page, "v2");

  // ── Visite 3 ────────────────────────────────────────────────
  await v1.page.evaluate(`sessionStorage.removeItem('${SESSION}')`);
  await v1.page.reload({ waitUntil: "domcontentloaded" });
  await v1.page.waitForSelector(".mv-stage", { timeout: 30000 });
  await waitOpen(v1.page);
  const film3 = await filmOf(v1.page);
  log("visite3 · état:", await readState(v1.page), "| porte:", await doorOf(v1.page), "| film:", film3, "| distinct:", film3 !== film2 && film3 !== filmBefore);
  await shot(v1.page, "v3");
  await v1.ctx.close();

  // ── Porte 24 (dernière révélation, plaque dorée) ───────────
  const d24 = await newPage();
  await d24.page.addInitScript(
    `localStorage.setItem('${STATE}', JSON.stringify({ next: 24, history: Array.from({length:23}, (_,i)=>({d:i+1,id:9000001+i})) }))`
  );
  await d24.page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 45000 });
  await d24.page.waitForSelector(".mv-stage", { timeout: 30000 });
  await waitOpen(d24.page);
  log("porte24 · état:", await readState(d24.page), "| porte:", await doorOf(d24.page), "| film:", await filmOf(d24.page));
  await shot(d24.page, "door24");
  await d24.ctx.close();

  // ── Finale : calendrier achevé (next > 24) ─────────────────
  const fin = await newPage();
  await fin.page.addInitScript(
    `localStorage.setItem('${STATE}', JSON.stringify({ next: 25, history: Array.from({length:24}, (_,i)=>({d:i+1,id:9000011+i})) }))`
  );
  await fin.page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 45000 });
  await fin.page.waitForSelector(".mv-stage", { timeout: 30000 });
  await waitOpen(fin.page);
  const finaleShown = (await fin.page.locator(".mv-club-finale h3").count()) === 1;
  const noTicket = (await fin.page.locator(".mv-club-ticket").count()) === 0;
  log("finale · affichée:", finaleShown, "| sans billet:", noTicket, "| porte:", await doorOf(fin.page));
  if (!finaleShown || !noTicket) throw new Error("finale non conforme");
  await shot(fin.page, "finale");
  await fin.ctx.close();

  // ── Mouvement réduit ────────────────────────────────────────
  const rm = await newPage(false, true);
  await rm.page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 45000 });
  await rm.page.waitForSelector(".mv-stage", { timeout: 30000 });
  await rm.page.waitForTimeout(1500); // ouverture instantanée, pas d'animation
  const rmOpen = (await rm.page.locator(".mv-stage.is-open").count()) === 1;
  log("mouvement réduit · porte ouverte instantanément:", rmOpen);
  await shot(rm.page, "rm");
  await rm.ctx.close();

  // ── Mobile ──────────────────────────────────────────────────
  const mob = await newPage(true);
  await mob.page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 45000 });
  await mob.page.waitForSelector(".mv-stage", { timeout: 30000 });
  await waitOpen(mob.page);
  log("mobile · porte:", await doorOf(mob.page), "| film:", await filmOf(mob.page));
  await shot(mob.page, "mobile");
  await mob.ctx.close();

  await browser.close();
  console.log(errors.length ? "pageerrors: " + errors.join(" | ") : "pageerrors: none");
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
