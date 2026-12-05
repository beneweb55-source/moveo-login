import assert from "node:assert/strict";
import {describe, it} from "node:test";
import {PROVIDERS, buildProviderUrl} from "../lib/providers";
import {getProviderAvailability, clearProviderAvailabilityCache} from "../lib/providerAvailability";

describe("additional provider integrations", () => {
  it("builds documented movie and TV episode URLs", () => {
    const expected: Record<string, [string, string]> = {
      Moviez: ["https://api.moviez.ac/550", "https://api.moviez.ac/serie/1396/2/3"],
      Nyxora: ["https://api.nyxora.tv/movie/550", "https://api.nyxora.tv/tv/1396/2/3"],
      AniCloud: ["https://anicloud.top/embed/movie/550", "https://anicloud.top/embed/serie/1396/2/3"],
      VidRift: ["https://embed.vidrift.net/embed/movie/550", "https://embed.vidrift.net/embed/tv/1396/2/3"],
      Viduki: ["https://www.viduki.net/1/movie/550", "https://www.viduki.net/1/tv/1396/2/3"],
    };
    for (const [name, [movie, tv]] of Object.entries(expected)) {
      assert.equal(buildProviderUrl(name, {type: "movie", id: "550"}), movie);
      assert.equal(buildProviderUrl(name, {type: "tv", id: "1396", season: 2, episode: 3}), tv);
    }
    for (const name of Object.keys(expected)) assert.ok(PROVIDERS.some(provider => provider.name === name));
  });

  it("treats unverified APIs and network failures as UNKNOWN, never as no content", async () => {
    clearProviderAvailabilityCache();
    const result = await getProviderAvailability("nyxora", {type: "movie", id: "550"}, async () => { throw new Error("offline"); });
    assert.equal(result.status, "UNKNOWN");
    assert.equal(result.frenchAudioConfirmed, false);
    assert.equal(result.badge, "VF PRIORITAIRE");
  });

  it("does not treat Moviez's multi marker as French audio confirmation", async () => {
    clearProviderAvailabilityCache();
    const result = await getProviderAvailability("moviez", {type: "movie", id: "1591961"}, async () => new Response(JSON.stringify({available: true, detectedType: "movie", languages: ["multi"]}), {status: 200}));
    assert.equal(result.status, "AVAILABLE");
    assert.equal(result.frenchAudioConfirmed, false);
    assert.equal(result.badge, "LANGUE NON VÉRIFIÉE");
  });

  it("normalizes AniCloud's documented nested per-language availability shape", async () => {
    clearProviderAvailabilityCache();
    const result = await getProviderAvailability("anicloud", {type: "movie", id: "372058"}, async () => new Response(JSON.stringify({tmdbId: 372058, type: "movie", available: true, vf: {available: true, playerCount: 2}, vo: {available: false, playerCount: 0}}), {status: 200}));
    assert.equal(result.status, "AVAILABLE");
    assert.equal(result.frenchAudioConfirmed, true);
    assert.equal(result.badge, "FRANÇAIS");
  });

  it("does not equate French subtitles or original audio with French dubbing", async () => {
    clearProviderAvailabilityCache();
    const result = await getProviderAvailability("anicloud", {type: "movie", id: "372059"}, async () => new Response(JSON.stringify({available: true, vf: {available: false, playerCount: 0}, vo: {available: true, playerCount: 1}}), {status: 200}));
    assert.equal(result.frenchAudioConfirmed, false);
    assert.equal(result.badge, "VO");
  });

  it("only grants Moviez French audio for an explicit documented VF value", async () => {
    clearProviderAvailabilityCache();
    const result = await getProviderAvailability("moviez", {type: "movie", id: "551"}, async () => new Response(JSON.stringify({available: true, languages: ["vostfr"]}), {status: 200}));
    assert.equal(result.status, "AVAILABLE");
    assert.equal(result.frenchAudioConfirmed, false);
    assert.equal(result.badge, "VOSTFR");
  });
});
