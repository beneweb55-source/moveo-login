"use client";

/** Moveo's own player for authorised media (HLS, MP4, WebM, local files). */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Captions, ChevronsLeft, ChevronsRight, Lock, Maximize, Minimize, Pause, PictureInPicture2, Play,
  Settings, SkipBack, SkipForward, Volume2, VolumeX,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { getNextContentPrefs, isThresholdReached } from '@/lib/movix/nextContentPrefs';
import { getSkipSettings, resolveSegmentMode, setSkipSettings, type SkipMode } from '@/lib/movix/skipSegmentPrefs';
import { safePlay } from '@/lib/movix/safePlay';
import { audioGraphFor, type AudioPreset } from '@/lib/player/audioGraph';
import { readPref, writePref } from '@/lib/player/prefs';
import { segmentAt, segmentEnd } from '@/lib/player/segments';
import type { PlayableSource } from '@/lib/player/sources';
import { formatTime } from '@/lib/player/time';
import SeekBar from './SeekBar';
import SettingsPanel, { SPEEDS, type Fit, type PanelTab } from './SettingsPanel';
import SubtitleOverlay from './SubtitleOverlay';
import { playerStrings } from './strings';
import { useHlsEngine } from './useHlsEngine';
import { useSubtitles, type PlayerMedia } from './useSubtitles';

const AUTO_NEXT_COUNTDOWN = 8;
const HOLD_MS = 450;
const DOUBLE_TAP_MS = 350;

export interface NativePlayerProps {
  sources: PlayableSource[];
  title?: string;
  poster?: string;
  media?: PlayerMedia;
  /** Saved position in seconds; `null` while it is still being looked up. */
  resumeAt: number | null;
  onProgress?: (time: number, duration: number) => void;
  onNext?: () => void;
  onPrev?: () => void;
  hasNext?: boolean;
  hasPrev?: boolean;
  onReport?: (reason: string, source: PlayableSource, time: number) => Promise<'sent' | 'signin' | 'failed'>;
}

export default function NativePlayer(props: NativePlayerProps) {
  if (props.resumeAt === null) return <div className="aspect-video w-full animate-pulse rounded-xl bg-white/5" />;
  return <Player {...props} resumeAt={props.resumeAt} />;
}

function Player({
  sources, title, poster, media, resumeAt, onProgress, onNext, onPrev, hasNext, hasPrev, onReport,
}: NativePlayerProps & { resumeAt: number }) {
  const { language } = useLanguage();
  const t = playerStrings(language);
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [sourceId, setSourceId] = useState(() => {
    const preferred = readPref<string>('sourceLabel', '');
    return (sources.find((s) => s.label === preferred) ?? sources[0]).id;
  });
  const source = sources.find((s) => s.id === sourceId) ?? sources[0];
  const position = useRef(resumeAt);
  const failed = useRef(new Set<string>());

  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(true);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(() => readPref('volume', 1));
  const [muted, setMuted] = useState(false);
  const [speed, setSpeedState] = useState(() => readPref('speed', 1));
  const [fit, setFit] = useState<Fit>(() => readPref<Fit>('fit', 'contain'));
  const [loop, setLoop] = useState(false);
  const [autoNext, setAutoNext] = useState(() => readPref('autoNext', true));
  const [skipMode, setSkipModeState] = useState<SkipMode>(() => getSkipSettings().mode);
  const [boost, setBoostState] = useState(() => readPref('boost', 1));
  const [preset, setPresetState] = useState<AudioPreset>(() => readPref<AudioPreset>('preset', 'off'));
  const [controls, setControls] = useState(true);
  const [panel, setPanel] = useState<PanelTab | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [locked, setLocked] = useState(false);
  const [fatal, setFatal] = useState(false);
  const [toast, setToast] = useState('');
  const [resumeNotice, setResumeNotice] = useState(resumeAt > 0);
  const [attempt, setAttempt] = useState(0);
  const [nextDismissed, setNextDismissed] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const autoSkipped = useRef(new Set<string>());

  const toastTimer = useRef<number | undefined>(undefined);
  const notify = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2500);
  }, []);

  const onFatal = useCallback((at: number) => {
    position.current = at;
    failed.current.add(sourceId);
    const next = sources.find((s) => !failed.current.has(s.id));
    if (next) {
      notify(`${t.switched} ${next.label}`);
      setSourceId(next.id);
    } else {
      setFatal(true);
      setWaiting(false);
    }
  }, [notify, sourceId, sources, t.switched]);

  const engineSource = useMemo(() => ({ ...source, url: attempt ? `${source.url}${source.url.startsWith('blob:') ? '' : `#retry-${attempt}`}` : source.url }), [source, attempt]);
  const engine = useHlsEngine(videoRef, engineSource, () => position.current, onFatal);

  // Web Audio silences cross-origin files served without CORS: only offer it
  // where the samples are readable (MSE, same origin, local file).
  const audioProcessing = source.kind === 'hls' || source.kind === 'file' || source.url.startsWith('/');
  const getAnalyser = useCallback(() => {
    const video = videoRef.current;
    if (!video || !audioProcessing) return null;
    const graph = audioGraphFor(video);
    graph?.resume();
    return graph?.analyser ?? null;
  }, [audioProcessing]);

  const subtitles = useSubtitles({
    videoRef, hlsRef: engine.hlsRef, source, embedded: engine.subtitleTracks, media, getAnalyser,
  });

  const applyAudio = useCallback((nextBoost: number, nextPreset: AudioPreset) => {
    const video = videoRef.current;
    if (!video || !audioProcessing) return;
    const graph = audioGraphFor(video);
    graph?.setBoost(nextBoost);
    graph?.setPreset(nextPreset);
    graph?.resume();
  }, [audioProcessing]);

  const setBoost = (value: number) => {
    setBoostState(value);
    writePref('boost', value);
    applyAudio(value, preset);
  };
  const setPreset = (value: AudioPreset) => {
    setPresetState(value);
    writePref('preset', value);
    applyAudio(boost, value);
  };

  const seek = useCallback((target: number) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration)) return;
    video.currentTime = Math.min(Math.max(0, target), Math.max(0, video.duration - 0.25));
    position.current = video.currentTime;
    setTime(video.currentTime);
  }, []);
  const skip = useCallback((delta: number) => seek((videoRef.current?.currentTime ?? 0) + delta), [seek]);

  const toggle = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    // A saved boost/preset needs a user gesture before it can be applied.
    if (boost !== 1 || preset !== 'off') applyAudio(boost, preset);
    if (video.paused) safePlay(video).catch(() => {});
    else video.pause();
  }, [applyAudio, boost, preset]);

  const setSpeed = useCallback((value: number) => {
    setSpeedState(value);
    writePref('speed', value);
    if (videoRef.current) videoRef.current.playbackRate = value;
    notify(`${value}×`);
  }, [notify]);

  const changeVolume = useCallback((value: number) => {
    const video = videoRef.current;
    if (!video) return;
    const next = Math.round(Math.min(1, Math.max(0, value)) * 100) / 100;
    video.volume = next;
    video.muted = next === 0;
    writePref('volume', next);
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (video) video.muted = !video.muted;
  }, []);

  const toggleFullscreen = useCallback(() => {
    // The host outlives an episode change, so fullscreen does too.
    const root = rootRef.current?.closest<HTMLElement>('[data-player-host]') ?? rootRef.current;
    const video = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!root || !video) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (root.requestFullscreen) {
      void root.requestFullscreen().then(() => {
        const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
        orientation?.lock?.('landscape').catch(() => {});
      }).catch(() => {});
    } else video.webkitEnterFullscreen?.(); // iPhone: only the video can go fullscreen
  }, []);

  const togglePip = useCallback(() => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    if (document.pictureInPictureElement) void document.exitPictureInPicture().catch(() => {});
    else void video.requestPictureInPicture().catch(() => {});
  }, []);

  const toggleCaptions = useCallback(() => {
    if (subtitles.selected) subtitles.select(null);
    else {
      const wanted = readPref<string>('subtitleLanguage', language);
      const track = subtitles.tracks.find((s) => s.language === wanted) ?? subtitles.tracks[0];
      if (track) subtitles.select(track.id);
      else setPanel('subtitles');
    }
  }, [language, subtitles]);

  const goNext = useCallback(() => {
    if (hasNext) onNext?.();
  }, [hasNext, onNext]);

  // A new source starts from where the previous one stopped.
  useEffect(() => {
    setFatal(false);
    setWaiting(true);
  }, [source.url]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = volume;
    const on = <K extends keyof HTMLMediaElementEventMap>(name: K, handler: () => void) => {
      video.addEventListener(name, handler);
      return () => video.removeEventListener(name, handler);
    };
    const offs = [
      on('play', () => setPlaying(true)),
      on('pause', () => setPlaying(false)),
      on('waiting', () => setWaiting(true)),
      on('playing', () => setWaiting(false)),
      on('canplay', () => setWaiting(false)),
      on('seeked', () => setWaiting(false)),
      on('loadedmetadata', () => { video.playbackRate = readPref('speed', 1); }),
      on('durationchange', () => setDuration(Number.isFinite(video.duration) ? video.duration : 0)),
      on('volumechange', () => { setVolume(video.volume); setMuted(video.muted); }),
    ];
    return () => offs.forEach((off) => off());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const progressRef = useRef(onProgress);
  progressRef.current = onProgress;
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let saved = 0;
    const save = (force: boolean) => {
      if (!video.duration || video.currentTime <= 0) return;
      if (!force && Date.now() - saved < 5000) return;
      saved = Date.now();
      progressRef.current?.(video.currentTime, video.duration);
    };
    const onTime = () => {
      setTime(video.currentTime);
      if (video.currentTime > 0) position.current = video.currentTime;
      if (!video.paused) save(false);
    };
    const onStop = () => save(true);
    const onHidden = () => { if (document.visibilityState === 'hidden') save(true); };
    video.addEventListener('timeupdate', onTime);
    video.addEventListener('pause', onStop);
    video.addEventListener('seeked', onStop);
    document.addEventListener('visibilitychange', onHidden);
    window.addEventListener('pagehide', onStop);
    return () => {
      onStop();
      video.removeEventListener('timeupdate', onTime);
      video.removeEventListener('pause', onStop);
      video.removeEventListener('seeked', onStop);
      document.removeEventListener('visibilitychange', onHidden);
      window.removeEventListener('pagehide', onStop);
    };
  }, []);

  useEffect(() => {
    if (!resumeNotice || !playing) return;
    const timer = window.setTimeout(() => setResumeNotice(false), 7000);
    return () => window.clearTimeout(timer);
  }, [resumeNotice, playing]);

  useEffect(() => {
    const change = () => setFullscreen(Boolean(document.fullscreenElement?.contains(rootRef.current)));
    change();
    document.addEventListener('fullscreenchange', change);
    return () => document.removeEventListener('fullscreenchange', change);
  }, []);

  // Controls hide after 3 s of inactivity while playing.
  const hideTimer = useRef<number | undefined>(undefined);
  const controlsRef = useRef<HTMLDivElement>(null);
  const wake = useCallback(() => {
    setControls(true);
    window.clearTimeout(hideTimer.current);
    const hide = () => {
      // A mouse resting on the bar keeps it: hidden controls let the next
      // click fall through to the video, pausing instead of seeking.
      if (window.matchMedia('(hover: hover)').matches && controlsRef.current?.matches(':hover')) {
        hideTimer.current = window.setTimeout(hide, 3000);
      } else if (videoRef.current && !videoRef.current.paused) setControls(false);
    };
    hideTimer.current = window.setTimeout(hide, 3000);
  }, []);
  useEffect(() => { wake(); return () => window.clearTimeout(hideTimer.current); }, [playing, wake]);
  const controlsVisible = !locked && (controls || !playing || panel !== null);

  // Keep the screen awake during playback where the browser supports it.
  useEffect(() => {
    if (!playing || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    navigator.wakeLock.request('screen').then((l) => {
      if (cancelled) void l.release();
      else lock = l;
    }).catch(() => {});
    return () => {
      cancelled = true;
      void lock?.release().catch(() => {});
    };
  }, [playing]);

  // Lock screen, headphones and car controls.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: title ?? 'Moveo',
      artist: media?.type === 'tv' ? `S${media.season} · E${media.episode}` : 'Moveo',
      artwork: poster ? [{ src: poster }] : [],
    });
    const actions: [MediaSessionAction, MediaSessionActionHandler | null][] = [
      ['play', () => { if (videoRef.current) safePlay(videoRef.current).catch(() => {}); }],
      ['pause', () => videoRef.current?.pause()],
      ['seekbackward', () => skip(-10)],
      ['seekforward', () => skip(10)],
      ['nexttrack', hasNext ? () => goNext() : null],
      ['previoustrack', hasPrev && onPrev ? () => onPrev() : null],
    ];
    for (const [action, handler] of actions) {
      try { navigator.mediaSession.setActionHandler(action, handler); } catch { /* unsupported action */ }
    }
  }, [title, poster, media, hasNext, hasPrev, onPrev, goNext, skip]);

  // Intro / credits segments.
  const segments = useMemo(() => source.segments ?? [], [source.segments]);
  const segment = segmentAt(segments, time, duration);
  const segmentMode = segment ? resolveSegmentMode({ ...getSkipSettings(), mode: skipMode }, segment.kind) : 'off';
  useEffect(() => {
    if (!segment || segmentMode !== 'auto') return;
    const key = `${source.id}:${segment.kind}:${segment.start}`;
    if (autoSkipped.current.has(key)) return; // rewinding into it is a choice
    autoSkipped.current.add(key);
    seek(segmentEnd(segment, duration));
  }, [segment, segmentMode, duration, seek, source.id]);

  // Next episode proposal, at the credits or at Movix's threshold.
  const nextPrefs = getNextContentPrefs();
  const credits = segments.find((s) => s.kind === 'outro' || s.kind === 'credits');
  const offerNext = Boolean(
    hasNext && !nextDismissed && duration > 0 && time > 0 &&
    (nextPrefs.trigger === 'segment' && credits ? time >= credits.start : isThresholdReached(nextPrefs, time, duration)),
  );
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const ended = () => {
      if (hasNext && autoNext && !loop && !nextDismissed) setCountdown(AUTO_NEXT_COUNTDOWN);
    };
    const restarted = () => setCountdown(null);
    video.addEventListener('ended', ended);
    video.addEventListener('play', restarted);
    return () => {
      video.removeEventListener('ended', ended);
      video.removeEventListener('play', restarted);
    };
  }, [hasNext, autoNext, loop, nextDismissed]);
  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      setCountdown(null);
      goNext();
      return;
    }
    const timer = window.setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown, goNext]);

  // Keyboard (Movix's mapping).
  const hold = useRef<{ timer?: number; previous: number | null }>({ previous: null });
  const startHold = useCallback(() => {
    hold.current.timer = window.setTimeout(() => {
      const video = videoRef.current;
      if (!video || video.paused) return;
      hold.current.previous = video.playbackRate;
      video.playbackRate = 2;
      setToast('2× ▶▶');
    }, HOLD_MS);
  }, []);
  /** Returns true when a long press was in progress (so it is not also a tap). */
  const endHold = useCallback(() => {
    window.clearTimeout(hold.current.timer);
    if (hold.current.previous === null) return false;
    if (videoRef.current) videoRef.current.playbackRate = hold.current.previous;
    hold.current.previous = null;
    setToast('');
    return true;
  }, []);

  useEffect(() => {
    const ignore = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      return event.ctrlKey || event.metaKey || event.altKey ||
        Boolean(target?.closest('input, textarea, select, [contenteditable="true"]')) ||
        ((event.key === ' ' || event.key === 'Enter') && Boolean(target?.closest('button, a')));
    };
    const down = (event: KeyboardEvent) => {
      const video = videoRef.current;
      if (!video || ignore(event)) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const actions: Record<string, () => void> = {
        k: toggle,
        f: toggleFullscreen,
        m: toggleMute,
        p: togglePip,
        c: toggleCaptions,
        n: goNext,
        j: () => skip(-10),
        l: () => skip(10),
        ArrowLeft: () => skip(-10),
        ArrowRight: () => skip(10),
        ArrowUp: () => changeVolume(video.volume + 0.05),
        ArrowDown: () => changeVolume(video.volume - 0.05),
        Home: () => seek(0),
        End: () => seek(video.duration),
        Escape: () => setPanel(null),
        g: () => subtitles.setDelay(subtitles.preferences.delay - 0.25),
        h: () => subtitles.setDelay(subtitles.preferences.delay + 0.25),
        '<': () => setSpeed([...SPEEDS].reverse().find((s) => s < video.playbackRate) ?? SPEEDS[0]),
        '>': () => setSpeed(SPEEDS.find((s) => s > video.playbackRate) ?? SPEEDS[SPEEDS.length - 1]),
        '0': () => setSpeed(1),
        ',': () => { if (video.paused) seek(video.currentTime - 1 / 30); },
        '.': () => { if (video.paused) seek(video.currentTime + 1 / 30); },
      };
      if (key === ' ') {
        event.preventDefault();
        if (!event.repeat) startHold();
        return;
      }
      const action = /^[1-9]$/.test(key) ? () => seek(video.duration * (Number(key) / 10)) : actions[key];
      if (!action) return;
      event.preventDefault();
      wake();
      action();
    };
    const up = (event: KeyboardEvent) => {
      if (event.key !== ' ' || ignore(event)) return;
      event.preventDefault();
      if (!endHold()) toggle();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', endHold);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', endHold);
    };
  }, [toggle, toggleFullscreen, toggleMute, togglePip, toggleCaptions, goNext, skip, changeVolume, seek, setSpeed, startHold, endHold, wake, subtitles]);

  // Pointer gestures on the picture: mouse = click/double-click, touch = tap,
  // double-tap on a side to seek, long press for 2×.
  const lastTap = useRef({ at: 0, x: 0 });
  // `dblclick` does not say what produced it, so remember the last pointer.
  const lastPointer = useRef('mouse');
  const onSurfaceUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const held = endHold();
    if (held || locked) return;
    if (panel) {
      setPanel(null);
      return;
    }
    if (event.pointerType === 'mouse') {
      if (event.button === 0) toggle();
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const now = Date.now();
    const double = now - lastTap.current.at < DOUBLE_TAP_MS && Math.abs(x - lastTap.current.x) < 0.25;
    lastTap.current = { at: now, x };
    if (double && (x < 0.4 || x > 0.6)) {
      skip(x < 0.5 ? -10 : 10);
      notify(x < 0.5 ? '−10 s' : '+10 s');
    } else if (controls) setControls(false);
    else wake();
  };

  const retry = () => {
    failed.current.clear();
    setFatal(false);
    setWaiting(true);
    setAttempt((n) => n + 1);
  };

  const report = async (reason: string) => {
    const result = await onReport?.(reason, source, position.current);
    notify(result === 'sent' ? t.reportSent : result === 'signin' ? t.reportSignIn : t.reportFailed);
  };

  const chooseSource = (id: string) => {
    failed.current.delete(id);
    writePref('sourceLabel', sources.find((s) => s.id === id)?.label ?? '');
    setSourceId(id);
    setPanel(null);
  };

  const quality = engine.levels.find((l) => l.height === engine.playingHeight)?.label;
  const stats = [
    `${source.kind.toUpperCase()} · ${source.label}`,
    videoRef.current?.videoWidth ? `${videoRef.current.videoWidth}×${videoRef.current.videoHeight}` : '',
    quality ?? '',
    engine.hlsRef.current ? `${(engine.hlsRef.current.bandwidthEstimate / 1e6).toFixed(1)} Mb/s` : '',
  ].filter(Boolean);

  const button = 'grid h-9 w-9 shrink-0 place-items-center rounded-full text-white hover:bg-white/15';

  return (
    <div
      ref={rootRef}
      data-testid="native-player"
      className={`relative w-full overflow-hidden bg-black text-white ${fullscreen ? 'h-screen' : 'aspect-video rounded-xl'} ${controlsVisible ? '' : 'cursor-none'}`}
      onPointerMove={(event) => { if (event.pointerType === 'mouse') wake(); }}
    >
      <video
        ref={videoRef}
        className="h-full w-full"
        style={{ objectFit: fit }}
        playsInline
        preload="auto"
        poster={poster}
        loop={loop}
        crossOrigin={source.kind === 'hls' ? 'anonymous' : undefined}
      />
      <SubtitleOverlay videoRef={videoRef} cues={subtitles.cues} preferences={subtitles.preferences} controlsVisible={controlsVisible} />

      <div
        data-testid="player-surface"
        className="absolute inset-0 touch-manipulation select-none [-webkit-touch-callout:none]"
        onPointerDown={(event) => { lastPointer.current = event.pointerType; if (event.pointerType !== 'mouse' && !locked) startHold(); }}
        onPointerUp={onSurfaceUp}
        onPointerCancel={endHold}
        onDoubleClick={() => { if (lastPointer.current === 'mouse') toggleFullscreen(); }}
        onContextMenu={(event) => event.preventDefault()}
      />

      {waiting && !fatal && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-white/20 border-t-[var(--accent)]" />
        </div>
      )}

      {fatal && (
        <div role="alert" className="absolute inset-0 grid place-items-center bg-black/85 p-4 text-center">
          <div className="space-y-3">
            <p className="text-lg font-bold">{t.errorTitle}</p>
            <p className="text-sm text-white/60">{t.errorBody}</p>
            <div className="flex justify-center gap-2">
              <button type="button" onClick={retry} className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-bold">{t.retry}</button>
              {onReport && <button type="button" onClick={() => void report('no_start')} className="rounded-lg bg-white/10 px-4 py-2 text-sm">{t.report}</button>}
            </div>
          </div>
        </div>
      )}

      {toast && <p aria-live="polite" className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-black/80 px-4 py-1.5 text-sm font-semibold">{toast}</p>}

      {resumeNotice && !fatal && (
        <div className="absolute left-3 top-3 flex items-center gap-2 rounded-lg bg-black/80 px-3 py-1.5 text-xs">
          <span>{t.resumedAt} {formatTime(resumeAt)}</span>
          <button type="button" className="font-bold text-[var(--accent)]" onClick={() => { seek(0); setResumeNotice(false); }}>{t.restart}</button>
        </div>
      )}

      {segment && segmentMode === 'button' && !locked && (
        <button type="button" onClick={() => seek(segmentEnd(segment, duration))} className="absolute bottom-24 right-4 rounded-lg border border-white/30 bg-black/80 px-4 py-2 text-sm font-bold">
          {t[`skip_${segment.kind}`]}
        </button>
      )}

      {(offerNext || countdown !== null) && !(segment && segmentMode === 'button') && !locked && !panel && (
        <div data-testid="next-episode" className="absolute bottom-24 right-4 flex items-center gap-3 rounded-xl border border-white/15 bg-black/90 p-3 text-sm">
          <span>{countdown !== null ? `${t.nextIn} ${countdown} s` : t.next}</span>
          <button type="button" onClick={goNext} className="rounded-md bg-[var(--accent)] px-3 py-1 font-bold">{t.playNow}</button>
          <button type="button" onClick={() => { setNextDismissed(true); setCountdown(null); }} className="text-white/60">{t.cancel}</button>
        </div>
      )}

      {locked && (
        <button type="button" onClick={() => setLocked(false)} className="absolute right-3 top-3 flex items-center gap-2 rounded-full bg-black/70 px-3 py-2 text-xs">
          <Lock size={14} /> {t.unlock}
        </button>
      )}

      <div
        ref={controlsRef}
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-2 pb-1 pt-6 transition-opacity sm:px-3 ${controlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      >
        <SeekBar videoRef={videoRef} hlsRef={engine.hlsRef} source={source} currentTime={time} duration={duration} segments={segments} onSeek={seek} />
        <div className="flex items-center gap-0.5 sm:gap-1">
          <button type="button" className={button} onClick={toggle} aria-label={playing ? t.pause : t.play}>{playing ? <Pause size={20} /> : <Play size={20} />}</button>
          <button type="button" className={button} onClick={() => skip(-10)} aria-label={t.back10}><ChevronsLeft size={20} /></button>
          <button type="button" className={button} onClick={() => skip(10)} aria-label={t.forward10}><ChevronsRight size={20} /></button>
          {hasPrev && <button type="button" className={button} onClick={onPrev} aria-label={t.prev}><SkipBack size={18} /></button>}
          {hasNext && <button type="button" className={button} onClick={goNext} aria-label={t.next}><SkipForward size={18} /></button>}
          <button type="button" className={button} onClick={toggleMute} aria-label={muted ? t.unmute : t.mute}>{muted || volume === 0 ? <VolumeX size={19} /> : <Volume2 size={19} />}</button>
          <input type="range" min={0} max={1} step={0.05} value={muted ? 0 : volume} onChange={(e) => changeVolume(Number(e.target.value))} aria-label={t.volume} className="hidden w-20 accent-[var(--accent)] sm:block" />
          <span className="ml-1 whitespace-nowrap text-xs tabular-nums text-white/80" data-testid="player-time">{formatTime(time)} / {formatTime(duration)}</span>
          <span className="flex-1" />
          <button type="button" className={`${button} ${subtitles.selected ? 'text-[var(--accent)]' : ''}`} onClick={() => setPanel(panel === 'subtitles' ? null : 'subtitles')} aria-label={t.subtitles}><Captions size={20} /></button>
          <button type="button" className={button} onClick={() => setPanel(panel ? null : 'playback')} aria-label={t.settings}><Settings size={19} /></button>
          <button type="button" className={`${button} sm:hidden`} onClick={() => { setLocked(true); setPanel(null); }} aria-label={t.lock}><Lock size={17} /></button>
          <button type="button" className={`${button} hidden sm:grid`} onClick={togglePip} aria-label={t.pip}><PictureInPicture2 size={19} /></button>
          <button type="button" className={button} onClick={toggleFullscreen} aria-label={fullscreen ? t.exitFullscreen : t.fullscreen}>{fullscreen ? <Minimize size={19} /> : <Maximize size={19} />}</button>
        </div>
      </div>

      {panel && !locked && (
        <SettingsPanel
          t={t} tab={panel} onTab={setPanel} onClose={() => setPanel(null)}
          subtitles={subtitles} canSearch={Boolean(media)}
          levels={engine.levels} quality={engine.quality} playingHeight={engine.playingHeight} onQuality={engine.setQuality}
          audioTracks={engine.audioTracks} audioTrack={engine.audioTrack} onAudioTrack={engine.setAudioTrack}
          audioProcessing={audioProcessing} boost={boost} onBoost={setBoost} preset={preset} onPreset={setPreset}
          speed={speed} onSpeed={setSpeed}
          fit={fit} onFit={(v) => { setFit(v); writePref('fit', v); }}
          loop={loop} onLoop={setLoop}
          autoNext={onNext ? autoNext : null} onAutoNext={(v) => { setAutoNext(v); writePref('autoNext', v); }}
          skipMode={skipMode} onSkipMode={(v) => { setSkipModeState(v); setSkipSettings({ mode: v }); }}
          stats={stats}
          sources={sources} sourceId={source.id} onSource={chooseSource}
          onReport={onReport ? (reason) => void report(reason) : undefined}
        />
      )}
    </div>
  );
}
