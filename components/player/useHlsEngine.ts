"use client";

/**
 * Attaches one source to the <video>: hls.js (with Movix's adaptive buffer
 * budget and quality helpers) or the browser's own loader, plus error recovery.
 * `onFatal` means "this source is done for" — the caller picks the next one.
 */
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type Hls from 'hls.js';
import { attachBufferBudget, initialHlsBufferConfig } from '@/lib/movix/hlsBufferBudget';
import {
  buildHlsQualityOptions,
  getFailingLevelIndex,
  isVideoLevelFailure,
  selectAudioTrackIndex,
  selectLevelForPreference,
  selectLowerLevelIndex,
  type HlsAudioPreference,
  type HlsQualityOption,
  type HlsQualityPreference,
} from '@/lib/movix/hlsQuality';
import { observeNativeAudioTracks, selectNativeAudioTrack } from '@/lib/movix/nativeAudioTracks';
import { safePlay } from '@/lib/movix/safePlay';
import { decideErrorAction, type ErrorBudget } from '@/lib/player/errorPolicy';
import { readPref, writePref } from '@/lib/player/prefs';
import type { PlayableSource } from '@/lib/player/sources';

const STARTUP_TIMEOUT_MS = 25_000;
const STALL_TIMEOUT_MS = 20_000;

export interface EngineTrack {
  id: number;
  name: string;
  language: string;
}

export function useHlsEngine(
  videoRef: RefObject<HTMLVideoElement | null>,
  source: PlayableSource,
  startAt: () => number,
  onFatal: (time: number) => void,
) {
  const hlsRef = useRef<Hls | null>(null);
  const [levels, setLevels] = useState<HlsQualityOption[]>([]);
  const [quality, setQualityState] = useState<HlsQualityPreference>('auto');
  const [playingHeight, setPlayingHeight] = useState<number | null>(null);
  const [audioTracks, setAudioTracks] = useState<EngineTrack[]>([]);
  const [audioTrack, setAudioTrackState] = useState(-1);
  const [subtitleTracks, setSubtitleTracks] = useState<EngineTrack[]>([]);

  const onFatalRef = useRef(onFatal);
  onFatalRef.current = onFatal;
  const startAtRef = useRef(startAt);
  startAtRef.current = startAt;
  const levelsRef = useRef<HlsQualityOption[]>([]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let disposed = false;
    let dead = false;
    let hls: Hls | null = null;
    let detachBudget: (() => void) | null = null;
    let detachAudio: (() => void) | null = null;
    const budget: ErrorBudget = { network: 0, media: 0 };
    const from = Math.max(0, startAtRef.current());
    let lastTime = from;
    let stallTimer: number | undefined;

    levelsRef.current = [];
    setLevels([]);
    setAudioTracks([]);
    setAudioTrackState(-1);
    setSubtitleTracks([]);
    setPlayingHeight(null);

    const fail = () => {
      if (dead || disposed) return;
      dead = true;
      window.clearTimeout(stallTimer);
      window.clearTimeout(startupTimer);
      hls?.stopLoad();
      onFatalRef.current(lastTime);
    };

    const startupTimer = window.setTimeout(() => {
      if (video.readyState < 2) fail();
    }, STARTUP_TIMEOUT_MS);

    const onTime = () => {
      if (video.currentTime > 0) lastTime = video.currentTime;
    };
    const onCanPlay = () => {
      window.clearTimeout(startupTimer);
      window.clearTimeout(stallTimer);
    };
    const onWaiting = () => {
      window.clearTimeout(stallTimer);
      stallTimer = window.setTimeout(() => {
        // Offline viewers are not looking at a broken source.
        if (!video.paused && video.readyState < 3 && navigator.onLine) fail();
      }, STALL_TIMEOUT_MS);
    };
    const onNativeError = () => {
      if (!hls && video.error) fail();
    };
    const onNativeMetadata = () => {
      if (!hls && from > 0 && from < (video.duration || Infinity)) video.currentTime = from;
    };
    const onOnline = () => hls?.startLoad();

    video.addEventListener('timeupdate', onTime);
    video.addEventListener('canplay', onCanPlay);
    video.addEventListener('playing', onCanPlay);
    video.addEventListener('waiting', onWaiting);
    video.addEventListener('error', onNativeError);
    video.addEventListener('loadedmetadata', onNativeMetadata);
    window.addEventListener('online', onOnline);

    const attachNative = () => {
      detachAudio = observeNativeAudioTracks(
        video,
        () => readPref<HlsAudioPreference | null>('audio', null),
        (tracks, selected) => {
          setAudioTracks(tracks);
          setAudioTrackState(selected);
        },
      );
      video.src = source.url;
      video.load();
      safePlay(video).catch(() => {});
    };

    const attachHls = async () => {
      const { default: HlsClass } = await import('hls.js');
      if (disposed) return;
      if (!HlsClass.isSupported()) {
        if (video.canPlayType('application/vnd.apple.mpegurl')) attachNative();
        else fail();
        return;
      }
      const instance = new HlsClass({
        ...initialHlsBufferConfig(),
        startPosition: from > 0 ? from : -1,
        capLevelToPlayerSize: true,
        manifestLoadingTimeOut: 12_000,
        fragLoadingMaxRetry: 4,
      });
      hls = instance;
      hlsRef.current = instance;
      instance.subtitleDisplay = false;
      detachBudget = attachBufferBudget(instance, HlsClass, video);

      instance.on(HlsClass.Events.MANIFEST_PARSED, () => {
        const options = buildHlsQualityOptions(instance.levels);
        levelsRef.current = options;
        setLevels(options);
        const preference = readPref<HlsQualityPreference>('quality', 'auto');
        setQualityState(preference);
        if (preference !== 'auto') instance.currentLevel = selectLevelForPreference(options, preference);
        safePlay(video).catch(() => {});
      });
      instance.on(HlsClass.Events.LEVEL_SWITCHED, (_e, data) => {
        setPlayingHeight(instance.levels[data.level]?.height ?? null);
      });
      instance.on(HlsClass.Events.AUDIO_TRACKS_UPDATED, (_e, data) => {
        const tracks = data.audioTracks.map((t, id) => ({ id, name: t.name, language: t.lang ?? '' }));
        setAudioTracks(tracks);
        const preferred = selectAudioTrackIndex(data.audioTracks, readPref<HlsAudioPreference | null>('audio', null));
        if (preferred >= 0) instance.audioTrack = preferred;
        setAudioTrackState(preferred >= 0 ? preferred : instance.audioTrack);
      });
      instance.on(HlsClass.Events.SUBTITLE_TRACKS_UPDATED, (_e, data) => {
        setSubtitleTracks(data.subtitleTracks.map((t, id) => ({ id, name: t.name, language: t.lang ?? '' })));
      });
      instance.on(HlsClass.Events.FRAG_BUFFERED, () => {
        budget.network = 0;
      });
      instance.on(HlsClass.Events.ERROR, (_e, data) => {
        if (!data.fatal || dead) return;
        const failing = getFailingLevelIndex(data as Parameters<typeof getFailingLevelIndex>[0], instance);
        const lower = isVideoLevelFailure(data) ? selectLowerLevelIndex(levelsRef.current, failing) : -1;
        const type = data.type === HlsClass.ErrorTypes.NETWORK_ERROR ? 'network'
          : data.type === HlsClass.ErrorTypes.MEDIA_ERROR ? 'media' : 'other';
        const manifestFailed = String(data.details).startsWith('manifest');
        const action = decideErrorAction(type, budget, { manifestFailed, hasLowerQuality: lower >= 0 });
        if (action === 'retry-network') {
          budget.network++;
          window.setTimeout(() => {
            if (disposed || dead) return;
            if (manifestFailed) instance.loadSource(source.url);
            else instance.startLoad(lastTime || -1);
          }, 1000 * budget.network);
        } else if (action === 'recover-media') {
          budget.media++;
          instance.recoverMediaError();
        } else if (action === 'lower-quality') {
          instance.currentLevel = lower;
          instance.startLoad(lastTime || -1);
        } else fail();
      });

      instance.loadSource(source.url);
      instance.attachMedia(video);
    };

    if (source.kind === 'hls') void attachHls().catch(fail);
    else attachNative();

    return () => {
      disposed = true;
      window.clearTimeout(startupTimer);
      window.clearTimeout(stallTimer);
      video.removeEventListener('timeupdate', onTime);
      video.removeEventListener('canplay', onCanPlay);
      video.removeEventListener('playing', onCanPlay);
      video.removeEventListener('waiting', onWaiting);
      video.removeEventListener('error', onNativeError);
      video.removeEventListener('loadedmetadata', onNativeMetadata);
      window.removeEventListener('online', onOnline);
      detachAudio?.();
      detachBudget?.();
      hls?.destroy();
      hlsRef.current = null;
      video.removeAttribute('src');
      video.load();
    };
  }, [videoRef, source.url, source.kind]);

  const setQuality = useCallback((preference: HlsQualityPreference) => {
    setQualityState(preference);
    writePref('quality', preference);
    const hls = hlsRef.current;
    if (!hls) return;
    // nextLevel switches at the next segment: no flush, no visible stall.
    hls.nextLevel = preference === 'auto' ? -1 : selectLevelForPreference(levelsRef.current, preference);
  }, []);

  const setAudioTrack = useCallback((id: number) => {
    const video = videoRef.current;
    const track = audioTracks.find((t) => t.id === id);
    if (!video || !track) return;
    if (hlsRef.current) hlsRef.current.audioTrack = id;
    else selectNativeAudioTrack(video, id);
    setAudioTrackState(id);
    writePref('audio', { language: track.language, name: track.name });
  }, [audioTracks, videoRef]);

  return { hlsRef, levels, quality, setQuality, playingHeight, audioTracks, audioTrack, setAudioTrack, subtitleTracks };
}
