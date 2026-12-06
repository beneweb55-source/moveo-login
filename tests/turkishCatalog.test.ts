import test from "node:test";
import assert from "node:assert/strict";
import {filterTurkishCatalog, isTrilingualConfirmedOffer, type TurkishCatalogRecord, type TurkishProviderOffer} from "../lib/turkishCatalog";

function offer(overrides: Partial<TurkishProviderOffer> = {}): TurkishProviderOffer {
  return {
    providerId: "verified-provider", qualification: "TRILINGUAL_CONFIRMED", rightsAuthorized: true,
    embedIntegrationVerified: true, catalogListingVerified: true, providerTitleId: "title-1", tmdbId: 50,
    verifiedEpisodeId: "episode-1",
    subtitleEvidence: Object.fromEntries(["fr", "ar", "en"].map(language => [language, {status: "CONFIRMED", unitId: "episode-1", evidenceUrl: "https://evidence.invalid"}])) as TurkishProviderOffer["subtitleEvidence"],
    ...overrides,
  };
}
function record(offers: TurkishProviderOffer[]): TurkishCatalogRecord {
  return {type: "tv", title: "Titre", originalTitle: "Başlık", genres: [], offers};
}

test("TMDB metadata alone cannot admit a catalog record", () => {
  assert.deepEqual(filterTurkishCatalog([]), []);
  assert.deepEqual(filterTurkishCatalog([record([])]), []);
});

test("all three languages must have same-episode confirmed evidence", () => {
  assert.equal(isTrilingualConfirmedOffer("tv", offer()), true);
  const splitEvidence = offer({subtitleEvidence: {...offer().subtitleEvidence, ar: {status: "CONFIRMED", unitId: "episode-2"}}});
  assert.equal(isTrilingualConfirmedOffer("tv", splitEvidence), false);
  const missing = offer({subtitleEvidence: {...offer().subtitleEvidence, fr: {status: "UNKNOWN"}}});
  assert.equal(isTrilingualConfirmedOffer("tv", missing), false);
});

test("records are omitted without legal, integration, and listing gates", () => {
  const unqualified = offer({rightsAuthorized: false});
  assert.deepEqual(filterTurkishCatalog([record([unqualified])]), []);
});

test("deduplicates only exact TMDB identity and merges qualified provider offers", () => {
  const second = offer({providerId: "other-provider", providerTitleId: "title-2"});
  const output = filterTurkishCatalog([record([offer()]), record([second])]);
  assert.equal(output.length, 1);
  assert.equal(output[0].offers.length, 2);
});

test("does not claim TV language evidence without the verified episode id", () => {
  assert.equal(isTrilingualConfirmedOffer("tv", offer({verifiedEpisodeId: undefined})), false);
});
