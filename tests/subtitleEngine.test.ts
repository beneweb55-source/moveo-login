import test from "node:test";
import assert from "node:assert/strict";
import {__resetSubtitleEngineForTests, searchWyzie, validateSubtitleInput} from "../lib/subtitleEngine";
import {buildDiziTurkishEmbed, DIZITURKISH_MAPPINGS} from "../lib/diziTurkishAdapter";
import {choosePlayback, normalizeSubtitlePreference} from "../lib/playbackCoordinator";
import {POST as subtitleSearchRoute} from "../app/api/subtitles/search/route";

const base = {tmdbId: "283123", type: "tv" as const, season: 1, episode: 1, language: "fr" as const};
const response = (data: unknown, status = 200) => new Response(JSON.stringify(data), {status, headers: {"Content-Type": "application/json"}});

test("Wyzie input requires exact film or episode coordinates and supported languages", () => {
  assert.equal(validateSubtitleInput({tmdbId: "550", type: "movie", language: "fr"}), true);
  assert.equal(validateSubtitleInput({...base, language: "ar"}), true);
  assert.equal(validateSubtitleInput({...base, language: "en"}), true);
  assert.equal(validateSubtitleInput({tmdbId: "550", type: "movie", language: "fr", season: 1}), false);
  assert.equal(validateSubtitleInput({...base, episode: 0}), false);
  assert.equal(validateSubtitleInput({...base, season: undefined}), false);
  assert.equal(validateSubtitleInput({...base, language: "tr" as "fr"}), false);
  assert.equal(validateSubtitleInput({...base, tmdbId: "1&season=9"}), false);
});

test("a missing key quietly disables only external subtitle search", async () => {
  __resetSubtitleEngineForTests();
  assert.deepEqual(await searchWyzie(base, ""), {ok: true, enabled: false, candidates: [], reason: "not_configured"});
  const response = await subtitleSearchRoute(new Request("https://moveo.example/api/subtitles/search", {
    method: "POST", headers: {"content-type": "application/json", "x-forwarded-for": "test-no-key"}, body: JSON.stringify(base),
  }));
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), {ok: false, enabled: false, candidates: [], reason: "unauthorized"});
});

test("source discovery is dynamic, results preserve only the requested episode and language, and cache avoids duplicate calls", async () => {
  __resetSubtitleEngineForTests();
  const original = globalThis.fetch;
  const originalAiSetting = process.env.WYZIE_ALLOW_AI_TRANSLATION;
  process.env.WYZIE_ALLOW_AI_TRANSLATION = "true";
  let sourceCalls = 0;
  let usageCalls = 0;
  let searchCalls = 0;
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = new URL(String(input));
    if (url.pathname === "/sources") { sourceCalls++; return response({free: ["charlie", "oscar"], tiered: [{key: "charlie", tier: "free"}, {key: "oscar", tier: "free"}, {key: "paid-source", tier: "paid"}]}); }
    if (url.pathname === "/usage") { usageCalls++; return response({key_type: "free", daily_limit: 1000, daily_used: 1}); }
    if (url.pathname === "/search") {
      searchCalls++;
      assert.equal(url.searchParams.get("id"), "283123");
      assert.equal(url.searchParams.get("season"), "1");
      assert.equal(url.searchParams.get("episode"), "1");
      assert.equal(url.searchParams.get("language"), "fr");
      assert.deepEqual(url.searchParams.get("source")?.split(",").sort(), ["charlie", "oscar"]);
      assert.equal(url.searchParams.get("key"), "secret-test-key");
      return response([
        {id: "a", url: "https://sub.wyzie.io/c/opaque?id=a", language: "fr", display: "Français", source: "charlie", ai: false, machine: false, rank: 90},
        {id: "b", url: "https://sub.wyzie.io/translate?id=opaque", language: "fr", display: "Français", source: "ai", ai: true, machine: true, rank: 5},
        {id: "c", url: "https://attacker.example/file.vtt", language: "fr", source: "charlie"},
        {id: "d", url: "https://sub.wyzie.io/c/a", language: "ar", source: "charlie"},
      ]);
    }
    throw new Error(`Unexpected URL: ${url}`);
  }) as typeof fetch;
  try {
    const first = await searchWyzie(base, "secret-test-key");
    assert.equal(first.ok, true);
    if (!first.ok) return;
    assert.equal(first.candidates.length, 2);
    assert.equal(first.candidates[0].aiTranslation, false);
    assert.equal(first.candidates[1].aiTranslation, true);
    assert.equal(new URL(first.candidates[0].url).searchParams.get("to"), "vtt");
    assert.equal(JSON.stringify(first).includes("secret-test-key"), false);
    const second = await searchWyzie(base, "secret-test-key");
    assert.equal(second.ok && second.enabled && second.cached, true);
    assert.equal(sourceCalls, 1);
    assert.equal(usageCalls, 1);
    assert.equal(searchCalls, 1);
  } finally {
    globalThis.fetch = original;
    if (originalAiSetting === undefined) delete process.env.WYZIE_ALLOW_AI_TRANSLATION;
    else process.env.WYZIE_ALLOW_AI_TRANSLATION = originalAiSetting;
    __resetSubtitleEngineForTests();
  }
});

test("Wyzie no-match, quota exhaustion, source failure and timeout are safe", async () => {
  const original = globalThis.fetch;
  async function run(handler: (url: URL) => Response | Promise<Response>) {
    __resetSubtitleEngineForTests();
    globalThis.fetch = (async input => handler(new URL(String(input)))) as typeof fetch;
    return searchWyzie(base, "test-key");
  }
  try {
    const noMatch = await run(url => url.pathname === "/sources" ? response({free: ["oscar"], tiered: [{key: "oscar", tier: "free"}]}) : url.pathname === "/usage" ? response({key_type: "free", daily_limit: 1000, daily_used: 0}) : response({message: "No subtitles found"}, 404));
    assert.equal(noMatch.ok && noMatch.candidates.length === 0, true);
    const quota = await run(url => url.pathname === "/sources" ? response({free: ["oscar"], tiered: [{key: "oscar", tier: "free"}]}) : url.pathname === "/usage" ? response({key_type: "free", daily_limit: 1000, daily_used: 999}) : response([]));
    assert.equal(!quota.ok && quota.reason === "quota_exhausted", true);
    const usageUnavailable = await run(url => url.pathname === "/sources" ? response({free: ["oscar"], tiered: [{key: "oscar", tier: "free"}]}) : response({message: "down"}, 503));
    assert.equal(usageUnavailable.ok && usageUnavailable.enabled === false && usageUnavailable.reason === "quota_unavailable", true);
    const sourceUnavailable = await run(() => response({}, 503));
    assert.equal(!sourceUnavailable.ok && sourceUnavailable.reason === "provider_unavailable", true);
    const timeout = await run(() => { throw new DOMException("timeout", "AbortError"); });
    assert.equal(!timeout.ok && timeout.reason === "provider_unavailable", true);
  } finally { globalThis.fetch = original; __resetSubtitleEngineForTests(); }
});

test("DiziTurkish remains disabled until mapping and separate rights flag exist", () => {
  assert.deepEqual(DIZITURKISH_MAPPINGS, []);
  const mapping = {seriesSlug: "esref-ruya", tmdbId: 283123, season: 1, episode: 1, externalEpisodeId: "1", verifiedLanguages: ["en"] as const, verifiedEmbedUrl: "https://player.turkishserie.net/embed?series=esref-ruya&episode=1&lang=en", status: "verified" as const};
  assert.equal(buildDiziTurkishEmbed(mapping, "en", {DIZITURKISH_ENABLED: "true"}), null);
  assert.equal(buildDiziTurkishEmbed(mapping, "fr", {DIZITURKISH_ENABLED: "true", DIZITURKISH_RIGHTS_CONFIRMED: "true"}), null);
  assert.equal(buildDiziTurkishEmbed(mapping, "en", {DIZITURKISH_ENABLED: "true", DIZITURKISH_RIGHTS_CONFIRMED: "true"}), "https://player.turkishserie.net/embed/tv/283123/1/1?lang=en&autonext=1");
});

test("playback coordinator preserves preference, uses native then human captions, never injects into iframe, and exposes fallback", () => {
  assert.equal(normalizeSubtitlePreference(undefined), "fr");
  assert.equal(normalizeSubtitlePreference("ar"), "ar");
  const iframe = {providerId: "dizi", languages: [], iframe: true, authorized: true, playUrl: "https://player.turkishserie.net/embed/x"};
  const controlled = {providerId: "html5", languages: [], iframe: false, authorized: true, playUrl: "https://media.example/episode.m3u8"};
  const humanAr = {id: "ar1", language: "ar" as const, label: "AR", url: "https://sub.wyzie.io/c/a?to=vtt", source: "charlie", aiTranslation: false, machineTranslated: false, format: "vtt", matchScore: 90};
  const autoFr = {...humanAr, id: "fr1", language: "fr" as const, aiTranslation: true, machineTranslated: true, label: "FR — Traduction automatique"};
  assert.equal(choosePlayback([iframe], "fr", {fr: [humanAr]})?.subtitle, undefined);
  const choice = choosePlayback([iframe, controlled], "fr", {fr: [autoFr], ar: [humanAr]});
  assert.equal(choice?.provider.providerId, "html5");
  assert.equal(choice?.language, "ar");
  assert.equal(choice?.languageFallback, true);
});
