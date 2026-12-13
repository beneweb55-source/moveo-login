/**
 * QA immersive de Noël — phase 4 (radio, entrée automatique, surprises).
 *
 * Usage :
 *   LD_LIBRARY_PATH=/tmp/al2023/lib npx tsx scripts/qa-immersive.ts
 *
 * Couvre : première visite sans écran d'entrée, tentative d'autoplay autorisée,
 * repli au premier geste (autoplay bloqué), pause mémorisée, volume persisté,
 * navigation SPA, rechargement, retour, mobile, coupure pendant un film
 * (garde-lecteur), cadeau de minuit et calendrier du club.
 */
import { chromium as pw } from "playwright-core";
import sparticuz from "@sparticuz/chromium";

const BASE = process.env.QA_BASE_URL || "http://localhost:3000";
const svg = (path: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450"><rect width="300" height="450" fill="#16161c"/><text x="150" y="225" fill="#555" font-size="20" text-anchor="middle">${path}</text></svg>`;

let failures = 0;
const ok = (name: string, pass: boolean, detail = "") => {
  console.log(`${pass ? "✓" : "✗"} ${name}${detail ? ` — ${detail}` : ""}`);
  if (!pass) failures++;
};

async function mockImages(page: any) {
  await page.route("**://image.tmdb.org/**", (r: any) =>
    r.fulfill({ status: 200, contentType: "image/svg+xml", body: svg(new URL(r.request().url()).pathname) }),
  );
}

const audioState = (page: any) =>
  page.evaluate(() => (window as any).__mvAudio?.state ?? "missing");
const audioFlag = (page: any, key: string) =>
  page.evaluate((k: string) => (window as any).__mvAudio?.[k], key);
const waitState = async (page: any, want: string | string[], timeout = 7000) => {
  const list = Array.isArray(want) ? want : [want];
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (list.includes(await audioState(page))) return true;
    await page.waitForTimeout(250);
  }
  return false;
};

async function newPage(browser: any, mobile = false) {
  const ctx = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    locale: "fr-FR",
  });
  const page = await ctx.newPage();
  await mockImages(page);
  return { ctx, page };
}

/** A — politique permissive : la musique doit démarrer seule. */
async function runAllowed(browser: any) {
  const { ctx, page } = await newPage(browser);
  const errors: string[] = [];
  page.on("pageerror", (e: Error) => errors.push(e.message));

  await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForSelector(".mv-radio", { timeout: 15000 });

  // 1. Première visite : pas d'écran d'entrée imposé, le site est là d'emblée.
  //    (« Commencer l'exploration » est le CTA historique du site — autorisé.)
  const entryButtons = await page
    .locator('button:text-is("Entrer"), button:text-is("Commencer"), button:text-is("Entrer dans la magie de Noël")')
    .count();
  const overlays = await page.locator("[data-christmas-intro], .mv-intro").count();
  ok("aucun écran/bouton d'entrée imposé", entryButtons === 0 && overlays === 0);
  const heroVisible = await page.locator(".mv-poster, .moveo-hero").first().isVisible().catch(() => false);
  ok("catalogue visible dès la première peinture", heroVisible === true);
  ok("décorations présentes", (await page.locator(".mv-frost-pane, .mv-fir-footer, .mv-ticket").count()) > 0);
  ok("neige de saison active", (await page.locator("canvas.mv-snow").count()) > 0);

  // 2. Autoplay autorisé : lecture seule au chargement.
  const started = await waitState(page, "playing", 8000);
  ok("autoplay autorisé → lecture automatique", started, await audioState(page));

  // 3. Pause mémorisée.
  await page.locator(".mv-radio-play").click();
  const paused = await waitState(page, "paused", 4000);
  const persisted = await page.evaluate(() => localStorage.getItem("moveo.audio.enabled"));
  ok("pause → état paused", paused, await audioState(page));
  ok("désactivation mémorisée", persisted === "0", String(persisted));

  // 4. Rechargement : le choix est respecté (pas de musique).
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".mv-radio", { timeout: 15000 });
  await page.waitForTimeout(2600);
  const stillOff = (await audioState(page)) !== "playing";
  ok("rechargement → désactivation respectée", stillOff, await audioState(page));

  // 5. Réactivation depuis le widget.
  await page.locator(".mv-radio-play").click();
  const resumed = await waitState(page, "playing", 6000);
  ok("réactivation depuis le widget", resumed, await audioState(page));

  // 6. Volume.
  await page.locator(".mv-radio-range").fill("73");
  const vol = await audioFlag(page, "volume");
  const volPref = await page.evaluate(() => localStorage.getItem("moveo.audio.vol"));
  ok("volume réglé + mémorisé", Math.abs((vol as number) - 0.73) < 0.02 && volPref === "0.73", `vol=${vol} pref=${volPref}`);

  // 7. Navigation SPA (clic interne, sans rechargement) : la musique continue.
  await page.evaluate(() => {
    (window as any).__qaMark = 1;
  });
  await page.locator('a[href="/films"]').first().click();
  await page.waitForTimeout(1200);
  const noReload = (await page.evaluate(() => (window as any).__qaMark)) === 1;
  ok(
    "navigation SPA → musique conservée",
    noReload && (await audioState(page)) === "playing",
    `reload=${!noReload} state=${await audioState(page)}`,
  );

  // 8. Retour + rechargement final : reprise cohérente.
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".mv-radio", { timeout: 15000 });
  const again = await waitState(page, "playing", 7000);
  ok("retour sur l'accueil → reprise automatique", again, await audioState(page));

  // 9. Garde-film : un lecteur apparaît → sourdine ; disparaît → retour.
  await page.evaluate(() => {
    const v = document.createElement("video");
    v.id = "__qa-video";
    document.body.appendChild(v);
  });
  await page.waitForTimeout(500);
  const supp1 = await audioFlag(page, "suppressed");
  await page.evaluate(() => document.getElementById("__qa-video")?.remove());
  await page.waitForTimeout(500);
  const supp2 = await audioFlag(page, "suppressed");
  ok("film en cours → musique en sourdine", supp1 === true, `suppressed=${supp1}`);
  ok("fin du film → musique restaurée", supp2 === false, `suppressed=${supp2}`);

  // 10. Cadeau de minuit (footer) : ouverture + billet.
  await page.locator(".mv-mg-btn").scrollIntoViewIfNeeded();
  await page.locator(".mv-mg-btn").click();
  await page.waitForTimeout(700);
  ok("cadeau de minuit → billet affiché", (await page.locator(".mv-mg-ticket").count()) === 1);

  // 11. December Movie Club : une visite → une porte, un film.
  await page.locator(".mv-stage").scrollIntoViewIfNeeded();
  await page
    .waitForFunction(() => document.querySelector(".mv-stage.is-open") !== null, null, { timeout: 9000 })
    .catch(() => {});
  await page.waitForTimeout(2300); // fin de l'ouverture + billet
  const filmShown = (await page.locator(".mv-club-ticket h3").count()) === 1;
  const doorOpened = (await page.locator(".mv-stage.is-open .mv-door").count()) === 1;
  ok("club : une porte s'ouvre, un film révélé", filmShown && doorOpened);
  // refresh → aucune porte supplémentaire, même film
  const beforeState = await page.evaluate("localStorage.getItem('moveo.club.state')");
  const beforeTitle = (await page.locator(".mv-club-ticket h3").first().textContent().catch(() => null)) ?? "";
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".mv-club-ticket h3", { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(900);
  const afterState = await page.evaluate("localStorage.getItem('moveo.club.state')");
  const afterTitle = (await page.locator(".mv-club-ticket h3").first().textContent().catch(() => null)) ?? "";
  ok(
    "club : refresh sans nouvelle porte",
    beforeState === afterState && beforeTitle === afterTitle && !!afterTitle,
    `${beforeState} → ${afterState}`,
  );

  const realErrors = errors.filter(
    (e) => !/Failed to fetch|NetworkError|401|500|sibnet|youtube|TMDB/i.test(e),
  );
  ok("zéro erreur JS inattendue", realErrors.length === 0, realErrors[0] ?? "");

  // 12. Mobile.
  const mob = await newPage(browser, true);
  await mob.page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 45000 });
  await mob.page.waitForSelector(".mv-radio", { timeout: 15000 });
  const mobilePlay = await waitState(mob.page, "playing", 7000);
  const visible = await mob.page.locator(".mv-radio-play").isVisible();
  ok("mobile : widget visible + lecture", mobilePlay && visible);
  await mob.page.locator(".mv-radio-play").click();
  await waitState(mob.page, "paused", 4000);
  ok("mobile : pause fonctionnelle", (await audioState(mob.page)) === "paused");
  await mob.ctx.close();

  await ctx.close();
}

/** B — refus déterministe de l'autoplay : resume() échoue jusqu'au premier geste. */
async function runBlocked(browser: any) {
  const { ctx, page } = await newPage(browser);
  // Le shell headless ignore parfois la politique d'autoplay : on impose le
  // refus avant tout code applicatif, puis on lève l'interdit au premier geste.
  // En chaîne littérale : esbuild injecterait `__name` dans une fonction
  // sérialisée et le script échouerait dans le navigateur.
  await ctx.addInitScript(`
    (function () {
      var w = window;
      w.__qaAudioAllowed = false;
      var proto = AudioContext.prototype;
      var original = proto.resume;
      proto.resume = function () {
        if (!w.__qaAudioAllowed) {
          return Promise.reject(new DOMException("autoplay blocked by QA", "NotAllowedError"));
        }
        return original.call(this);
      };
      function unlock() {
        w.__qaAudioAllowed = true;
      }
      window.addEventListener("pointerdown", unlock, { once: true, capture: true });
      window.addEventListener("keydown", unlock, { once: true, capture: true });
    })();
  `);
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForSelector(".mv-radio", { timeout: 15000 });
  await page.waitForTimeout(2800);
  const before = await audioState(page);
  ok("autoplay refusé → pas de lecture forcée", before !== "playing", before);
  // Premier geste naturel (clic n'importe où) → la musique démarre.
  await page.mouse.click(720, 500);
  const after = await waitState(page, "playing", 6000);
  ok("premier geste → démarrage discret", after, await audioState(page));
  await ctx.close();
}

async function main() {
  console.log("— QA immersive (politique permissive) —");
  const exec = await sparticuz.executablePath();
  const browserA = await pw.launch({
    executablePath: exec,
    args: [...sparticuz.args, "--no-sandbox", "--autoplay-policy=no-user-gesture-required"],
    headless: true,
  });
  await runAllowed(browserA);
  await browserA.close();

  console.log("— QA immersive (politique stricte) —");
  const browserB = await pw.launch({
    executablePath: exec,
    args: [...sparticuz.args, "--no-sandbox", "--autoplay-policy=no-user-gesture-required"],
    headless: true,
  });
  await runBlocked(browserB);
  await browserB.close();

  console.log(failures === 0 ? "\nTOUS LES TESTS PASSENT" : `\n${failures} ÉCHEC(S)`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
