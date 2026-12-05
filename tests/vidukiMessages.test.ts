import assert from "node:assert/strict";
import {describe, it} from "node:test";
import {isVidukiAllServersFailed} from "../lib/vidukiMessages";
const origin = "https://www.viduki.net";
const current = {type: "tv" as const, id: "1399", season: 1, episode: 2};
const payload = {type: "viduki:all-servers-failed", source: "viduki-api-1", stage: "playback-error", status: 404, message: "content not found 404", media: {type: "tv", tmdbid: "1399", season: "1", episode: "2"}};
describe("Viduki failure envelope validation", () => {
  it("accepts the exact documented origin, event and current episode", () => assert.equal(isVidukiAllServersFailed(origin, payload, current), true));
  it("rejects an unknown origin", () => assert.equal(isVidukiAllServersFailed("https://attacker.example", payload, current), false));
  it("rejects invalid type/source/status/stage and malformed data", () => {
    for (const change of [{type: "nope"}, {source: "other"}, {status: 500}, {stage: "random"}, {media: null}]) {
      assert.equal(isVidukiAllServersFailed(origin, {...payload, ...change}, current), false);
    }
    assert.equal(isVidukiAllServersFailed(origin, null, current), false);
  });
  it("rejects another title, season, episode, and movie-shaped event", () => {
    for (const media of [{...payload.media, tmdbid: "1400"}, {...payload.media, season: "2"}, {...payload.media, episode: "3"}, {type: "movie", tmdbid: "1399"}]) {
      assert.equal(isVidukiAllServersFailed(origin, {...payload, media}, current), false);
    }
  });
});
