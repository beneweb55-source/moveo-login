import {describe, it} from 'node:test';
import assert from 'node:assert/strict';

import {activeCues, decodeSubtitleBytes, parseSubtitleFile} from '../lib/player/cues';
import {decideErrorAction, MAX_NETWORK_RETRIES} from '../lib/player/errorPolicy';
import {parsePlaybackReport} from '../lib/player/report';
import {pickResumePosition} from '../lib/player/resume';
import {segmentAt} from '../lib/player/segments';
import {isAllowedMediaUrl, kindFromUrl, parseSegments, parseSourceInput} from '../lib/player/sources';

describe('media sources', () => {
  it('accepts https and site paths only', () => {
    assert.ok(isAllowedMediaUrl('https://cdn.example.com/a.m3u8'));
    assert.ok(isAllowedMediaUrl('/media/a.mp4'));
    for (const bad of ['http://x.test/a.mp4', '//evil.test/a.mp4', '/\\evil.test', 'javascript:alert(1)', 'data:video/mp4;base64,AA', 'https://u:p@x.test/a.mp4']) {
      assert.equal(isAllowedMediaUrl(bad), false, bad);
    }
  });

  it('reads the kind from the path, not the query string', () => {
    assert.equal(kindFromUrl('https://x.test/a.m3u8?token=b.mp4'), 'hls');
    assert.equal(kindFromUrl('https://x.test/watch?file=a.mp4'), null);
  });

  it('puts films in slot 0/0 and requires a slot for series', () => {
    const film = parseSourceInput({tmdbId: 5, mediaType: 'movie', season: 3, url: '/a.mp4'});
    assert.deepEqual([film?.season, film?.episode, film?.kind], [0, 0, 'mp4']);
    assert.equal(parseSourceInput({tmdbId: 5, mediaType: 'tv', url: '/a.mp4'}), null);
    assert.equal(parseSourceInput({tmdbId: 5, mediaType: 'movie', url: '/a.exe'}), null);
  });

  it('drops malformed segments', () => {
    assert.deepEqual(
      parseSegments([{kind: 'intro', start: 10, end: 5}, {kind: 'x', start: 1}, {kind: 'credits', start: 90, end: null}]),
      [{kind: 'credits', start: 90, end: null}],
    );
  });
});

describe('subtitle files', () => {
  it('reads SRT, short VTT timings and ASS', () => {
    assert.deepEqual(parseSubtitleFile('1\r\n00:00:01,500 --> 00:00:02,000\r\nSalut\r\n'), [{start: 1.5, end: 2, text: 'Salut'}]);
    assert.equal(parseSubtitleFile('WEBVTT\n\n01:02.000 --> 01:03.000\nA\nB\n')[0].text, 'A\nB');
    const ass = '[Script Info]\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\nDialogue: 0,0:00:03.00,0:00:04.50,D,,0,0,0,,{\\an8}Un, deux\\Ntrois';
    assert.deepEqual(parseSubtitleFile(ass), [{start: 3, end: 4.5, text: 'Un, deux\ntrois'}]);
  });

  it('decodes French and Arabic legacy code pages', () => {
    assert.equal(decodeSubtitleBytes(new Uint8Array([0xe9]).buffer, 'fr'), 'é');
    assert.equal(decodeSubtitleBytes(new Uint8Array([0xc7]).buffer, 'ar'), 'ا');
    assert.equal(decodeSubtitleBytes(new TextEncoder().encode('é').buffer as ArrayBuffer, 'ar'), 'é');
  });

  it('shows overlapping cues together and none at the end instant', () => {
    const cues = [{start: 1, end: 3, text: 'a'}, {start: 2, end: 4, text: 'b'}];
    assert.equal(activeCues(cues, 2.5).length, 2);
    assert.equal(activeCues(cues, 4).length, 0);
  });
});

describe('resume', () => {
  it('takes the newest observation of the same episode', () => {
    const at = pickResumePosition(
      [
        {season: 1, episode: 2, timestamp: 100, duration: 1000, observedAt: 1},
        {season: 1, episode: 2, timestamp: 300, duration: 1000, observedAt: 2},
        {season: 1, episode: 3, timestamp: 900, duration: 1000, observedAt: 3},
      ],
      {season: 1, episode: 2},
    );
    assert.equal(at, 300);
  });

  it('starts over for a few seconds watched or a finished title', () => {
    assert.equal(pickResumePosition([{timestamp: 8, duration: 100}], {}), 0);
    assert.equal(pickResumePosition([{timestamp: 96, duration: 100}], {}), 0);
  });
});

describe('errors, segments and reports', () => {
  it('retries a few times, then lowers quality, then changes source', () => {
    assert.equal(decideErrorAction('network', {network: 0, media: 0}), 'retry-network');
    assert.equal(decideErrorAction('network', {network: MAX_NETWORK_RETRIES, media: 0}), 'next-source');
    assert.equal(decideErrorAction('media', {network: 0, media: 2}, {hasLowerQuality: true}), 'lower-quality');
    assert.equal(decideErrorAction('network', {network: 1, media: 0}, {manifestFailed: true}), 'next-source');
  });

  it('stops offering a segment in its last second', () => {
    const segments = [{kind: 'intro' as const, start: 10, end: 20}];
    assert.equal(segmentAt(segments, 12, 100)?.kind, 'intro');
    assert.equal(segmentAt(segments, 19.5, 100), null);
  });

  it('builds a report for the admin table and refuses unknown reasons', () => {
    assert.deepEqual(parsePlaybackReport({tmdbId: '7', type: 'tv', season: 1, episode: 2, reason: 'audio', source: 'HLS', time: 65}), {
      itemType: 'playback_tv', itemId: 7, text: '[audio] S1E2 · source "HLS" @ 1:05',
    });
    assert.equal(parsePlaybackReport({tmdbId: 7, type: 'movie', reason: 'spam'}), null);
  });
});
