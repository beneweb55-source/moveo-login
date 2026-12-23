/**
 * Drives the native player in a real Chromium against a running app.
 *   python3 scripts/e2e/make_media.py && node scripts/e2e/seed.cjs && next dev
 *   node scripts/e2e/player.mjs
 * Env: BASE_URL, JWT_SECRET (same as the server), CHROMIUM_PATH (optional).
 */
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import chromiumPack from '@sparticuz/chromium';
import { chromium, devices } from 'playwright-core';
import { SignJWT } from 'jose';

const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
const SHOTS = process.env.SHOTS ?? '/tmp/e2e-shots';
mkdirSync(SHOTS, { recursive: true });
const secret = new TextEncoder().encode(process.env.JWT_SECRET ?? 'e2e-local-secret-0123456789abcdef0123456789');
const token = await new SignJWT({ userId: 9001, email: 'e2e@example.test' }).setProtectedHeader({ alg: 'HS256' }).setExpirationTime('1h').sign(secret);

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? await chromiumPack.executablePath(),
  args: [...chromiumPack.args.filter((a) => !/single-process|autoplay/.test(a)), '--autoplay-policy=no-user-gesture-required'],
  headless: true,
});

const results = [];
const check = async (name, fn) => {
  try {
    await fn();
    results.push(['PASS', name]);
    console.log('PASS', name);
  } catch (error) {
    results.push(['FAIL', name]);
    console.log('FAIL', name, '—', String(error.message).split('\n').slice(0, 30).join(' | '));
  }
};

const movie = (id) => ({ id: Number(id), title: `Test ${id}`, original_title: `Test ${id}`, overview: 'Test', genres: [], runtime: 3, release_date: '2020-01-01', vote_average: 7, original_language: 'en', poster_path: null, backdrop_path: null });
const show = { id: 1399, name: 'Série test', original_name: 'Test show', overview: 'Test', genres: [], first_air_date: '2020-01-01', vote_average: 8, original_language: 'en', number_of_seasons: 1, seasons: [{ id: 1, season_number: 1, episode_count: 2, name: 'Saison 1' }] };

async function open(options = {}, signedIn = true) {
  const context = await browser.newContext({ baseURL: BASE, locale: 'fr-FR', viewport: { width: 1280, height: 800 }, ...options });
  if (signedIn) await context.addCookies([{ name: 'auth_token', value: token, url: BASE }]);
  await context.route('**/api/tmdb-proxy**', (route) => {
    const url = decodeURIComponent(route.request().url());
    const endpoint = new URL(route.request().url()).searchParams.get('endpoint') ?? '';
    const season = /tv\/1399\/season/.test(endpoint);
    const body = season ? { episodes: [1, 2].map((n) => ({ id: n, episode_number: n, season_number: 1, name: `Épisode ${n}`, overview: '', air_date: '2020-01-01', still_path: null })) }
      : endpoint === '/tv/1399' ? show
      : /^\/movie\/\d+$/.test(endpoint) ? movie(endpoint.split('/')[2])
      : { results: [], cast: [], crew: [] };
    return route.fulfill({ json: body });
  });
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  return page;
}

const video = (page, fn, arg) => page.locator('[data-testid="native-player"] video').evaluate(fn, arg);
const playing = async (page) => {
  await page.locator('[data-testid="native-player"]').waitFor({ timeout: 90_000 });
  await page.waitForFunction(() => { const v = document.querySelector('[data-testid="native-player"] video'); return v && !v.paused && v.currentTime > 0.5; }, null, { timeout: 60_000 });
};
const settings = async (page, tab) => {
  if (!(await page.getByTestId('player-settings').count())) {
    // Two positions: an unmoved pointer emits no event and leaves controls hidden.
    await page.mouse.move(290, 290);
    await page.mouse.move(300, 300);
    await page.getByTestId('native-player').getByRole('button', { name: 'Réglages' }).click();
  }
  if (tab) await page.getByTestId('player-settings').getByRole('tab', { name: tab }).click();
  return page.getByTestId('player-settings');
};
const near = (a, b, tolerance, label) => assert.ok(Math.abs(a - b) <= tolerance, `${label}: ${a} vs ${b}`);

// ---- film, desktop ---------------------------------------------------------
const page = await open();
await page.goto('/movie/10378', { timeout: 180_000 });

await check('HLS source plays on the movie page', async () => {
  await playing(page);
  assert.equal(await video(page, (v) => v.videoWidth > 0), true);
});
await check('quality menu lists real renditions and switching changes the decoded size', async () => {
  const panel = await settings(page, 'Qualité');
  await panel.getByRole('button', { name: /720/ }).click();
  await page.waitForFunction(() => document.querySelector('video').videoHeight === 720, null, { timeout: 30_000 });
  await panel.getByRole('button', { name: /360/ }).click();
  await page.waitForFunction(() => document.querySelector('video').videoHeight === 360, null, { timeout: 30_000 });
  await panel.getByRole('button', { name: /^Auto/ }).click();
});
await check('second audio language can be selected', async () => {
  const panel = await settings(page, 'Audio');
  const en = panel.getByRole('button', { name: /audio_3|^en/ });
  await en.click();
  await assert.doesNotReject(page.waitForFunction(() => JSON.parse(localStorage.getItem('moveo_player_audio'))?.language === 'en'));
  assert.equal(await en.getAttribute('aria-pressed'), 'true');
  // Back to the track that carries speech: voice sync is tested on it below.
  await panel.getByRole('button', { name: /audio_2|^fr/ }).click();
});
await check('speed and volume boost apply', async () => {
  let panel = await settings(page, 'Lecture');
  await panel.getByRole('button', { name: '1.5×' }).click();
  assert.equal(await video(page, (v) => v.playbackRate), 1.5);
  await panel.getByRole('button', { name: 'Normale' }).click();
  panel = await settings(page, 'Audio');
  await panel.getByRole('button', { name: '150 %' }).click();
  await panel.getByRole('button', { name: 'Dialogues' }).click();
  const before = await video(page, (v) => v.currentTime);
  await page.waitForTimeout(1200);
  assert.ok((await video(page, (v) => v.currentTime)) > before, 'still playing through Web Audio');
});
await check('catalogue subtitle renders at the cue time, with style and offset', async () => {
  const panel = await settings(page, 'Sous-titres');
  await panel.getByRole('button', { name: /Français/ }).click();
  await video(page, (v) => { v.currentTime = 2.3; });
  await page.getByTestId('subtitle-text').filter({ hasText: 'Réplique 1' }).waitFor();
  assert.equal(await page.getByTestId('subtitle-text').locator('i').innerText(), 'française');
  await video(page, (v) => v.pause());
  await video(page, (v) => { v.currentTime = 2.3; });
  await panel.getByRole('button', { name: /Plus tard 1s/ }).click();
  await page.getByTestId('subtitle-text').waitFor({ state: 'detached' });
  await panel.getByRole('button', { name: 'Réinitialiser' }).click();
  await page.getByTestId('subtitle-text').waitFor();
  await settings(page, 'Apparence');
  await panel.getByRole('button', { name: 'Très grande' }).click();
  await panel.getByRole('button', { name: 'Jaune' }).click();
  const style = await page.getByTestId('subtitle-text').evaluate((n) => ({ color: n.style.color, size: parseFloat(n.style.fontSize) }));
  assert.equal(style.color, 'rgb(252, 211, 77)');
  assert.ok(style.size > 20, `size ${style.size}`);
  await page.screenshot({ path: `${SHOTS}/desktop-subtitles.png` });
});
await check('imported cp1252 SRT file is decoded and displayed', async () => {
  await settings(page, 'Sous-titres');
  await page.getByTestId('subtitle-file').setInputFiles('public/e2e-media/early.fr.srt');
  await video(page, (v) => { v.currentTime = 0.2; });
  await page.getByTestId('subtitle-text').filter({ hasText: 'Décalé n°1' }).waitFor();
});
await check('voice auto-sync recovers the 3 s offset of that file', async () => {
  const panel = await settings(page, 'Sous-titres');
  await video(page, (v) => { v.currentTime = 40; v.muted = false; return v.play(); });
  await panel.getByRole('button', { name: 'Synchroniser sur les voix' }).click();
  await panel.getByText(/ynchronisé \(/).waitFor({ timeout: 45_000 }).catch(async () => {
    throw new Error(`status: ${await panel.locator('[aria-live]').allInnerTexts()} at ${await video(page, (v) => `${v.currentTime | 0}s paused=${v.paused}`)}`);
  });
  const delay = await page.evaluate(() => JSON.parse(localStorage.getItem('subtitleStyle')).delay);
  near(delay, 3, 0.6, 'offset');
});
await check('online search without a provider key says so instead of faking results', async () => {
  const panel = await settings(page, 'Sous-titres');
  await panel.getByRole('button', { name: 'Rechercher en ligne' }).click();
  await panel.getByText('Recherche en ligne non configurée sur ce serveur.').waitFor({ timeout: 60_000 });
  await panel.getByRole('button', { name: 'Désactivés' }).click();
});
await check('keyboard shortcuts: arrows, digits, pause, mute, fullscreen', async () => {
  await page.getByRole('button', { name: 'Fermer' }).click();
  await video(page, (v) => { v.pause(); v.currentTime = 50; });
  await page.locator('body').press('ArrowRight');
  near(await video(page, (v) => v.currentTime), 60, 0.3, 'right');
  await page.locator('body').press('j');
  near(await video(page, (v) => v.currentTime), 50, 0.3, 'j');
  await page.locator('body').press('5');
  near(await video(page, (v) => v.currentTime), 90, 0.5, 'digit 5');
  await page.locator('body').press('k');
  await page.waitForFunction(() => !document.querySelector('video').paused);
  await page.locator('body').press('m');
  assert.equal(await video(page, (v) => v.muted), true);
  await page.locator('body').press('m');
  await page.locator('body').press('f');
  await page.waitForFunction(() => document.fullscreenElement?.hasAttribute('data-player-host'));
  await page.locator('body').press('f');
  await page.waitForFunction(() => !document.fullscreenElement);
});
await check('timeline seek and decoded preview thumbnail', async () => {
  await page.getByTestId('native-player').scrollIntoViewIfNeeded();
  await page.mouse.move(400, 400);
  const bar = page.getByTestId('seekbar');
  const box = await bar.boundingBox();
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height / 2);
  await page.locator('[data-testid="seek-preview"]:not(.hidden)').waitFor({ timeout: 20_000 });
  await page.screenshot({ path: `${SHOTS}/desktop-thumbnail.png` });
  // Longer than the auto-hide delay: a resting pointer must keep the controls.
  await page.waitForTimeout(4000);
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height / 2);
  near(await video(page, (v) => v.currentTime), 90, 1.5, 'seek');
});
await check('skip intro button jumps to the end of the segment', async () => {
  await video(page, (v) => { v.currentTime = 22; return v.play(); });
  await page.getByRole('button', { name: 'Passer l’intro' }).click();
  near(await video(page, (v) => v.currentTime), 40, 1.5, 'after skip');
});
await check('switching source keeps the position', async () => {
  await video(page, (v) => { v.currentTime = 70; });
  await page.waitForTimeout(800);
  const panel = await settings(page, 'Sources');
  await panel.getByRole('button', { name: /^MP4/ }).click();
  await page.waitForFunction(() => { const v = document.querySelector('video'); return v.currentSrc.endsWith('movie.mp4') && v.currentTime > 69; }, null, { timeout: 30_000 });
  near(await video(page, (v) => v.currentTime), 72, 5, 'position');
});
await check('progress reaches the account and another device resumes there', async () => {
  await video(page, (v) => { v.currentTime = 100; return v.play(); });
  await page.waitForTimeout(1500);
  await video(page, (v) => v.pause());
  await page.waitForTimeout(1500);
  const other = await open();
  await other.goto('/movie/10378');
  await playing(other);
  near(await video(other, (v) => v.currentTime), 101, 6, 'resume');
  await other.getByText(/Reprise à 1:4/).waitFor();
  await other.context().close();
});
await check('problem report is stored', async () => {
  const panel = await settings(page, 'Lecture');
  await panel.getByRole('button', { name: 'Signaler un problème' }).click();
  await panel.getByRole('button', { name: 'Coupures / lenteur' }).click();
  await page.getByText('Signalement envoyé, merci.').waitFor({ timeout: 60_000 });
});
await check('external provider selector is still reachable', async () => {
  await page.getByRole('button', { name: 'Serveurs externes' }).click();
  await page.locator('[data-testid="native-player"]').waitFor({ state: 'detached' });
  await page.getByRole('button', { name: 'Lecteur Moveo' }).click();
  await page.locator('[data-testid="native-player"]').waitFor();
});
await check('no uncaught page error (movie)', async () => assert.deepEqual(page.errors, []));
await page.context().close();

// ---- failures ---------------------------------------------------------------
await check('broken source falls back to the next one automatically', async () => {
  const p = await open();
  await p.goto('/movie/550');
  await playing(p);
  assert.ok((await video(p, (v) => v.currentSrc)).endsWith('movie.mp4'));
  await p.context().close();
});
await check('when every source fails, an error with retry is shown', async () => {
  const p = await open();
  await p.route('**/e2e-media/movie.mp4', (r) => r.abort());
  await p.goto('/movie/550');
  await p.getByRole('alert').filter({ hasText: 'Lecture impossible' }).waitFor({ timeout: 60_000 });
  await p.unroute('**/e2e-media/movie.mp4');
  await p.getByRole('button', { name: 'Réessayer' }).click();
  await playing(p);
  await p.context().close();
});
await check('slow network (400 kbit/s) still starts, on the low rendition', async () => {
  const p = await open();
  const cdp = await p.context().newCDPSession(p);
  await p.goto('/lecteur', { timeout: 120_000 });
  await p.waitForLoadState('networkidle');
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 300, downloadThroughput: 75_000, uploadThroughput: 40_000 });
  await p.getByRole('textbox', { name: 'URL' }).fill('/e2e-media/master.m3u8');
  await p.getByRole('button', { name: 'Lire', exact: true }).click();
  await playing(p);
  assert.equal(await video(p, (v) => v.videoHeight), 360);
  await p.context().close();
});

// ---- series -----------------------------------------------------------------
await check('series: credits offer the next episode, which starts in place', async () => {
  const p = await open();
  await p.goto('/tv/1399?s=1&e=1', { timeout: 180_000 });
  await p.locator('[data-testid="native-player"]').waitFor({ timeout: 90_000 }).catch(async () => {
    await p.screenshot({ path: `${SHOTS}/tv-debug.png`, fullPage: true });
    throw new Error('player not mounted');
  });
  await playing(p);
  await video(p, (v) => { v.currentTime = 168; });
  await p.getByTestId('next-episode').getByRole('button', { name: 'Lire' }).click();
  await p.waitForFunction(() => location.search.includes('e=2'), null, { timeout: 20_000 });
  await playing(p);
  assert.ok((await video(p, (v) => v.currentTime)) < 30, 'episode 2 starts from the beginning');
  await p.context().close();
});

// ---- phone and tablet -------------------------------------------------------
for (const [label, device] of [['phone', devices['Pixel 7']], ['tablet', devices['iPad Mini']]]) {
  const { defaultBrowserType: _ignored, ...emulation } = device;
  await check(`${label}: layout fits and double-tap seeks`, async () => {
    const p = await open(emulation, false);
    await p.goto('/lecteur');
    await p.waitForLoadState('networkidle');
    await p.getByTestId('video-file').setInputFiles('public/e2e-media/movie.mp4');
    await playing(p);
    await video(p, (v) => { v.pause(); v.currentTime = 60; });
    const surface = p.getByTestId('player-surface');
    await surface.scrollIntoViewIfNeeded();
    const box = await surface.boundingBox();
    // Raw touches: `locator.tap` waits between taps longer than a finger does.
    const at = [box.x + box.width * 0.85, box.y + box.height * 0.4];
    await p.touchscreen.tap(...at);
    await p.touchscreen.tap(...at);
    await p.waitForTimeout(500);
    assert.equal(await p.evaluate(() => Boolean(document.fullscreenElement)), false, 'a double tap must not go fullscreen');
    near(await video(p, (v) => v.currentTime), 70, 0.5, 'double tap');
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 1, `horizontal overflow ${overflow}px`);
    const root = await p.getByTestId('native-player').boundingBox();
    for (const name of ['Réglages', 'Plein écran', 'Sous-titres']) {
      const b = await p.getByTestId('native-player').getByRole('button', { name, exact: true }).boundingBox();
      assert.ok(b.x + b.width <= root.x + root.width + 1, `${name} is clipped`);
    }
    await p.getByRole('button', { name: 'Réglages' }).tap();
    const sheet = await p.getByTestId('player-settings').boundingBox();
    assert.ok(sheet.height >= 300 && sheet.y >= 0 && sheet.x >= -1, `settings sheet ${JSON.stringify(sheet)}`);
    await p.screenshot({ path: `${SHOTS}/${label}.png` });
    await p.context().close();
  });
}

await browser.close();
const failed = results.filter(([s]) => s === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
