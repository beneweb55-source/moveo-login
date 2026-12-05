import assert from "node:assert/strict";
import {describe, it} from "node:test";
import {clearProviderAvailabilityCache, getProviderAvailability} from "../lib/providerAvailability";

const response = (data: unknown) => new Response(JSON.stringify(data), {status: 200});
describe("Frembed public availability adapter", () => {
  it("normalizes per-title TrueFrench from the movie API", async () => {
    clearProviderAvailabilityCache();
    const result = await getProviderAvailability("frembed", {type: "movie", id: "27205"}, async () => response({status: 200, result: {total: 1, items: [{tmdb: "27205", version: "TrueFrench", link: "https://frembed.rest/embed/movie/27205"}]}}));
    assert.equal(result.status, "AVAILABLE");
    assert.equal(result.badge, "TRUEFRENCH");
    assert.equal(result.frenchAudioConfirmed, true);
  });
  it("retains the TrueFrench badge when French subtitles are also listed", async () => {
    clearProviderAvailabilityCache();
    const result = await getProviderAvailability("frembed", {type: "tv", id: "1396", season: 1, episode: 2}, async () => response({status: 200, result: {totalItems: 1, items: [{tmdb: "1396", sa: 1, epi: 2, version: "TrueFrench_VostFR"}]}}));
    assert.equal(result.badge, "TRUEFRENCH");
    assert.equal(result.frenchAudioConfirmed, true);
    assert.equal(result.frenchSubtitlesConfirmed, true);
  });
  it("normalizes a VOSTFR-only episode distinctly from French audio", async () => {
    clearProviderAvailabilityCache();
    const result = await getProviderAvailability("frembed", {type: "tv", id: "1396", season: 1, episode: 1}, async () => response({status: 200, result: {totalItems: 1, items: [{tmdb: "1396", sa: 1, epi: 1, version: "VostFR"}]}}));
    assert.equal(result.status, "AVAILABLE");
    assert.equal(result.badge, "VOSTFR");
    assert.equal(result.frenchAudioConfirmed, false);
    assert.equal(result.frenchSubtitlesConfirmed, true);
  });
  it("does not reuse an episode's data for a different episode", async () => {
    clearProviderAvailabilityCache();
    const result = await getProviderAvailability("frembed", {type: "tv", id: "1396", season: 1, episode: 2}, async () => response({status: 200, result: {totalItems: 1, items: [{tmdb: "1396", sa: 1, epi: 1, version: "VF"}]}}));
    assert.equal(result.status, "UNAVAILABLE");
    assert.equal(result.badge, "LANGUE NON VÉRIFIÉE");
  });
  it("keeps an unknown version unverified", async () => {
    clearProviderAvailabilityCache();
    const result = await getProviderAvailability("frembed", {type: "movie", id: "27206"}, async () => response({status: 200, result: {total: 1, items: [{version: "MULTI"}]}}));
    assert.equal(result.badge, "LANGUE NON VÉRIFIÉE");
    assert.equal(result.frenchAudioConfirmed, false);
  });
});
