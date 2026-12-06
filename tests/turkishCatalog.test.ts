import test from "node:test";
import assert from "node:assert/strict";
import {filterTurkishCatalog, isQualifiedOffer, TURKISH_PROVIDER_CATALOG, type SubtitleLanguage, type TurkishCatalogRecord, type TurkishProviderOffer} from "../lib/turkishCatalog";
import {GET} from "../app/api/turkish-catalog/route";

const LANGS: SubtitleLanguage[] = ["fr", "ar", "en"];

test("successful empty API response distinguishes catalogue from eligible results", async () => {
  const response = await GET(new Request("http://localhost/api/turkish-catalog?type=tv"));
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.deepEqual(data.results, []);
  assert.deepEqual(data.diagnostics, {
    catalogRows: TURKISH_PROVIDER_CATALOG.length,
    eligibleTitles: 0,
    eligibleMovies: 0,
    eligibleSeries: 0,
    ingestedProviders: 0,
  });
});
function offer(overrides: Partial<TurkishProviderOffer> = {}, confirmed: SubtitleLanguage[] = ["fr"]): TurkishProviderOffer {
  const episodeId = "episode-1";
  return {
    providerId: "verified-provider", qualification: "AUTHORIZED_CONFIRMED", rightsAuthorized: true,
    embedIntegrationVerified: true, catalogListingVerified: true, providerTitleId: "title-1", tmdbId: 50, tmdbMatchVerified: true,
    verifiedEpisodeId: episodeId,
    subtitleEvidence: Object.fromEntries(LANGS.map(language => [language, {
      status: confirmed.includes(language) ? "CONFIRMED" : "UNKNOWN",
      ...(confirmed.includes(language) ? {unitId: episodeId, evidenceUrl: "https://evidence.invalid"} : {}),
    }])) as TurkishProviderOffer["subtitleEvidence"],
    ...overrides,
  };
}
function record(offers: TurkishProviderOffer[], type: "tv" | "movie" = "tv", title = "Titre"): TurkishCatalogRecord {
  return {type, title, originalTitle: "Başlık", genres: [], offers};
}

test("metadata and provider listings alone cannot admit a record", () => {
  assert.deepEqual(filterTurkishCatalog([]), []);
  assert.deepEqual(filterTurkishCatalog([record([])]), []);
  assert.equal(isQualifiedOffer("tv", offer({}, [])), false);
});

test("one confirmed subtitle language is sufficient; the three languages are independent", () => {
  for (const language of LANGS) {
    const item = offer({}, [language]);
    assert.equal(isQualifiedOffer("tv", item), true, `${language} alone should qualify`);
    assert.equal(filterTurkishCatalog([record([item])]).length, 1);
    assert.equal(filterTurkishCatalog([record([item])], language).length, 1);
    for (const other of LANGS.filter(candidate => candidate !== language)) {
      assert.equal(filterTurkishCatalog([record([item])], other).length, 0);
    }
  }
});

test("all language combinations are derived from exact-unit evidence", () => {
  const cases: SubtitleLanguage[][] = [["fr"], ["ar"], ["en"], ["fr", "ar"], ["fr", "en"], ["ar", "en"], ["fr", "ar", "en"], []];
  for (const combination of cases) {
    const result = filterTurkishCatalog([record([offer({}, combination)])]);
    assert.equal(result.length, combination.length ? 1 : 0, combination.join("+") || "none");
    for (const language of LANGS) {
      assert.equal(filterTurkishCatalog([record([offer({}, combination)])], language).length, combination.includes(language) ? 1 : 0);
    }
  }
});

test("episode language evidence is isolated; an episode cannot lend tracks to another", () => {
  const first = offer({}, ["fr", "ar"]);
  const second = offer({providerTitleId: "title-1", verifiedEpisodeId: "episode-2", subtitleEvidence: {
    fr: {status: "UNKNOWN"}, ar: {status: "UNKNOWN"}, en: {status: "CONFIRMED", unitId: "episode-2"},
  }}, ["en"]);
  const result = filterTurkishCatalog([record([first, second])])[0];
  assert.equal(result.offers.length, 2);
  assert.deepEqual(result.offers.map(item => item.verifiedEpisodeId), ["episode-1", "episode-2"]);
  assert.equal(filterTurkishCatalog([record([second])], "fr").length, 0);
  assert.equal(filterTurkishCatalog([record([second])], "en").length, 1);
});

test("a TV offer is rejected when confirmed evidence belongs to another episode", () => {
  const invalid = offer({subtitleEvidence: {...offer().subtitleEvidence, fr: {status: "CONFIRMED", unitId: "episode-2"}}}, []);
  assert.equal(isQualifiedOffer("tv", invalid), false);
});

test("films pass with one confirmed language keyed to the listed title", () => {
  const movieOffer = offer({verifiedEpisodeId: undefined, providerTitleId: "movie-10", subtitleEvidence: {
    fr: {status: "UNKNOWN"}, ar: {status: "CONFIRMED", unitId: "movie-10"}, en: {status: "UNKNOWN"},
  }}, []);
  assert.equal(isQualifiedOffer("movie", movieOffer), true);
  assert.equal(filterTurkishCatalog([record([movieOffer], "movie")], "ar").length, 1);
  assert.equal(filterTurkishCatalog([record([movieOffer], "movie")], "fr").length, 0);
});

test("records are omitted without rights, authorized integration, listing, or valid title match", () => {
  for (const patch of [
    {rightsAuthorized: false}, {embedIntegrationVerified: false}, {catalogListingVerified: false},
    {qualification: "ANNOUNCED_UNTESTED" as const}, {providerId: ""}, {providerTitleId: ""},
  ]) assert.equal(filterTurkishCatalog([record([offer(patch)])]).length, 0);
});

test("deduplicates exact TMDB identities but retains separate episode offers", () => {
  const secondProvider = offer({providerId: "other-provider", providerTitleId: "title-2", verifiedEpisodeId: "episode-9", subtitleEvidence: {
    fr: {status: "UNKNOWN"}, ar: {status: "UNKNOWN"}, en: {status: "CONFIRMED", unitId: "episode-9"},
  }}, ["en"]);
  const output = filterTurkishCatalog([record([offer()]), record([secondProvider])]);
  assert.equal(output.length, 1);
  assert.equal(output[0].offers.length, 2);
});
