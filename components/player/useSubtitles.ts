"use client";

/* eslint-disable react-hooks/set-state-in-effect -- these effects reset or restore state when an external input (source, tracks) changes. */

/**
 * Every subtitle a viewer can pick: tracks shipped with the source, tracks
 * embedded in the HLS manifest, files imported from the device, and results of
 * the server's authorised search (Wyzie). Preferences, offset scoping and voice
 * auto-sync come from Movix.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type Hls from 'hls.js';
import { resolveLanguageCode } from '@/lib/movix/languageAliases';
import { isSubtitleDelayScopedTo, rememberSubtitleDelayScope, SUBTITLE_DELAY_LIMIT } from '@/lib/movix/subtitlePreferences';
import { useSubtitlePreferences } from '@/lib/movix/useSubtitlePreferences';
import { useSubtitleAutoSync } from '@/lib/movix/useSubtitleAutoSync';
import { decodeSubtitleBytes, parseSubtitleFile, type Cue } from '@/lib/player/cues';
import { readPref, writePref } from '@/lib/player/prefs';
import type { PlayableSource } from '@/lib/player/sources';
import type { EngineTrack } from './useHlsEngine';

export interface PlayerMedia {
  tmdbId: string;
  type: 'movie' | 'tv';
  season?: number;
  episode?: number;
}

export interface SubtitleOption {
  id: string;
  label: string;
  language: string;
  origin: 'catalog' | 'embedded' | 'file' | 'search';
  url?: string;
  trackIndex?: number;
  cues?: Cue[];
}

export type SearchState = 'idle' | 'searching' | 'done' | 'empty' | 'signin' | 'unconfigured' | 'failed';

const SEARCH_LANGUAGES = ['fr', 'ar', 'en'] as const;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

const languageOf = (code: string, label: string) => resolveLanguageCode(code, label) || code || 'und';

export function useSubtitles(options: {
  videoRef: RefObject<HTMLVideoElement | null>;
  hlsRef: RefObject<Hls | null>;
  source: PlayableSource;
  embedded: EngineTrack[];
  media?: PlayerMedia;
  getAnalyser: () => AnalyserNode | null;
}) {
  const { videoRef, hlsRef, source, embedded, media, getAnalyser } = options;
  const { preferences, patchPreferences, resetAppearance } = useSubtitlePreferences();
  const [added, setAdded] = useState<SubtitleOption[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [cues, setCues] = useState<Cue[]>([]);
  const [error, setError] = useState<'load' | 'empty' | null>(null);
  const [search, setSearch] = useState<SearchState>('idle');
  const userChose = useRef(false);

  const tracks = useMemo<SubtitleOption[]>(() => [
    ...(source.subtitles ?? []).map((s, i) => ({
      id: `catalog-${i}`, label: s.label, language: languageOf(s.language, s.label), origin: 'catalog' as const, url: s.url,
    })),
    ...embedded.map((t) => ({
      id: `embedded-${t.id}`, label: t.name || t.language, language: languageOf(t.language, t.name),
      origin: 'embedded' as const, trackIndex: t.id,
    })),
    ...added,
  ], [source.subtitles, embedded, added]);

  const current = tracks.find((t) => t.id === selected) ?? null;
  const contentKey = selected
    ? `${media ? `${media.type}:${media.tmdbId}:${media.season ?? 0}:${media.episode ?? 0}` : source.url}|${selected}`
    : null;

  const select = useCallback((id: string | null) => {
    userChose.current = true;
    setError(null);
    setSelected(id);
    const track = tracks.find((t) => t.id === id);
    writePref('subtitleLanguage', id === null ? 'off' : track?.language ?? 'off');
  }, [tracks]);

  // A new source may carry a different cut: its tracks are not the old ones.
  useEffect(() => {
    userChose.current = false;
    setSelected(null);
    setAdded([]);
    setSearch('idle');
  }, [source.url]);

  // Restore the viewer's language as soon as a matching track exists.
  useEffect(() => {
    if (userChose.current || selected) return;
    const wanted = readPref<string>('subtitleLanguage', 'off');
    if (wanted === 'off') return;
    const match = tracks.find((t) => t.language === wanted);
    if (match) setSelected(match.id);
  }, [tracks, selected]);

  // Offsets belong to one video + one file (Movix's scoping rule).
  const delayRef = useRef(preferences.delay);
  useEffect(() => {
    delayRef.current = preferences.delay;
  }, [preferences.delay]);
  useEffect(() => {
    if (contentKey && delayRef.current !== 0 && !isSubtitleDelayScopedTo(contentKey, delayRef.current)) {
      patchPreferences({ delay: 0 });
    }
  }, [contentKey, patchPreferences]);

  const setDelay = useCallback((delay: number) => {
    const next = Math.round(Math.min(SUBTITLE_DELAY_LIMIT, Math.max(-SUBTITLE_DELAY_LIMIT, delay)) * 20) / 20;
    rememberSubtitleDelayScope(contentKey, next);
    patchPreferences({ delay: next });
  }, [contentKey, patchPreferences]);

  // Load the cues of the selected track.
  const currentUrl = current?.url;
  const currentCues = current?.cues;
  const currentIndex = current?.trackIndex;
  const currentLanguage = current?.language ?? '';
  const currentLabel = current?.label;
  useEffect(() => {
    setCues([]);
    const hls = hlsRef.current;
    if (hls) hls.subtitleTrack = currentIndex ?? -1;

    if (currentCues) {
      setCues(currentCues);
      return;
    }
    if (currentIndex !== undefined) {
      // hls.js fills a hidden TextTrack as subtitle segments arrive.
      const timer = window.setInterval(() => {
        const video = videoRef.current;
        if (!video) return;
        const track = Array.from(video.textTracks).find((t) => t.label === currentLabel);
        if (!track) return;
        if (track.mode !== 'hidden') track.mode = 'hidden';
        const list = Array.from(track.cues ?? []) as VTTCue[];
        setCues((previous) => (previous.length === list.length
          ? previous
          : list.map((c) => ({ start: c.startTime, end: c.endTime, text: c.text }))));
      }, 500);
      return () => window.clearInterval(timer);
    }
    if (!currentUrl) return;

    const abort = new AbortController();
    const url = currentUrl.startsWith('https://sub.wyzie.io/')
      ? `/api/subtitles/file?url=${encodeURIComponent(currentUrl)}`
      : currentUrl;
    void fetch(url, { signal: abort.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        const parsed = parseSubtitleFile(decodeSubtitleBytes(await response.arrayBuffer(), currentLanguage));
        if (parsed.length === 0) setError('empty');
        setCues(parsed);
      })
      .catch(() => {
        if (!abort.signal.aborted) setError('load');
      });
    return () => abort.abort();
  }, [currentUrl, currentCues, currentIndex, currentLabel, currentLanguage, hlsRef, videoRef]);

  const importFile = useCallback(async (file: File) => {
    setError(null);
    if (file.size > MAX_FILE_BYTES) {
      setError('load');
      return;
    }
    const guess = /[._-](fr|ar|en|es|de|it|pt|tr)\.[a-z]+$/i.exec(file.name)?.[1]?.toLowerCase() ?? readPref('subtitleLanguage', 'und');
    const parsed = parseSubtitleFile(decodeSubtitleBytes(await file.arrayBuffer(), guess));
    if (parsed.length === 0) {
      setError('empty');
      return;
    }
    const id = `file-${Date.now()}`;
    setAdded((list) => [...list, { id, label: file.name, language: guess === 'off' ? 'und' : guess, origin: 'file', cues: parsed }]);
    userChose.current = true;
    setSelected(id);
  }, []);

  const searchOnline = useCallback(async () => {
    if (!media) return;
    setSearch('searching');
    let found = 0;
    let failure: SearchState | null = null;
    for (const language of SEARCH_LANGUAGES) {
      try {
        const response = await fetch('/api/subtitles/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tmdbId: media.tmdbId, type: media.type, language,
            ...(media.type === 'tv' ? { season: media.season, episode: media.episode } : {}),
          }),
        });
        const body = await response.json().catch(() => null);
        if (response.status === 401) failure = 'signin';
        else if (body && body.enabled === false && body.reason !== 'invalid_request') failure = 'unconfigured';
        else if (!response.ok || !body?.ok) failure = 'failed';
        if (failure) break;
        const results: SubtitleOption[] = (body.candidates ?? []).slice(0, 5).map(
          (c: { id: string; label: string; url: string; source: string }, i: number) => ({
            id: `search-${language}-${c.id}-${i}`, label: `${c.label} · ${c.source}`, language, origin: 'search' as const, url: c.url,
          }),
        );
        found += results.length;
        setAdded((list) => [...list.filter((t) => !t.id.startsWith(`search-${language}-`)), ...results]);
      } catch {
        failure = 'failed';
        break;
      }
    }
    setSearch(failure ?? (found ? 'done' : 'empty'));
  }, [media]);

  const cuesRef = useRef(cues);
  useEffect(() => {
    cuesRef.current = cues;
  }, [cues]);
  const getCues = useCallback(() => cuesRef.current, []);
  const autoSync = useSubtitleAutoSync({
    videoRef,
    getAnalyser,
    getCues,
    subtitleKey: cues.length ? contentKey : null,
    delay: preferences.delay,
    applyDelay: setDelay,
  });

  return {
    tracks, selected, select, cues, error, preferences, patchPreferences, resetAppearance,
    setDelay, importFile, searchOnline, search, autoSync,
  };
}

export type SubtitleController = ReturnType<typeof useSubtitles>;
