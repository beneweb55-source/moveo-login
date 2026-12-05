import assert from "node:assert/strict";
import {describe, it} from "node:test";
import {rankProviders} from "../lib/providerRanking";

describe("explainable provider ranking", () => {
  it("prioritizes confirmed French over a VF-priority claim", () => {
    const ranked = rankProviders([
      {id: "priority", availability: "AVAILABLE", language: "VF PRIORITAIRE", reliability: 1, latencyMs: 1},
      {id: "confirmed", availability: "AVAILABLE", language: "FRANÇAIS", reliability: 0, latencyMs: 5000},
    ]);
    assert.equal(ranked[0].id, "confirmed");
    assert.equal(ranked[0].languageScore, 100);
  });
  it("ranks an explicit TrueFrench badge as confirmed French audio", () => {
    const ranked = rankProviders([{id: "tf", availability: "AVAILABLE", language: "TRUEFRENCH", reliability: null, latencyMs: null}]);
    assert.equal(ranked[0].languageScore, 100);
  });
  it("does not turn reliability or latency into language evidence", () => {
    const ranked = rankProviders([{id: "fast", availability: "AVAILABLE", language: "LANGUE NON VÉRIFIÉE", reliability: 1, latencyMs: 1}]);
    assert.equal(ranked[0].languageScore, 0);
  });
  it("orders unknown separately from unavailable and clamps metrics", () => {
    const ranked = rankProviders([
      {id: "unknown", availability: "UNKNOWN", language: "LANGUE NON VÉRIFIÉE", reliability: null, latencyMs: null},
      {id: "gone", availability: "UNAVAILABLE", language: "LANGUE NON VÉRIFIÉE", reliability: 2, latencyMs: -5},
    ]);
    assert.equal(ranked[0].id, "unknown");
    assert.equal(ranked[1].reliabilityScore, 100);
  });
});
