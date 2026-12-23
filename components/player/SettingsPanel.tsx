"use client";

import { useRef, useState } from 'react';
import {
  getActiveSubtitlePresetId,
  SUBTITLE_FONT_FAMILIES,
  SUBTITLE_HEIGHT_STEPS,
  SUBTITLE_SIZE_STEPS,
  SUBTITLE_STYLE_PRESETS,
  type SubtitleFontFamily,
} from '@/lib/movix/subtitlePreferences';
import type { HlsQualityOption, HlsQualityPreference } from '@/lib/movix/hlsQuality';
import type { SkipMode } from '@/lib/movix/skipSegmentPrefs';
import type { AudioPreset } from '@/lib/player/audioGraph';
import type { PlayableSource } from '@/lib/player/sources';
import type { PlayerStrings } from './strings';
import type { EngineTrack } from './useHlsEngine';
import type { SubtitleController } from './useSubtitles';

export type PanelTab = 'subtitles' | 'style' | 'quality' | 'audio' | 'playback' | 'sources';
export type Fit = 'contain' | 'cover' | 'fill';

export const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const COLORS = ['#ffffff', '#fcd34d', '#67e8f9', '#86efac', '#f9a8d4'];

export interface SettingsPanelProps {
  t: PlayerStrings;
  tab: PanelTab;
  onTab: (tab: PanelTab) => void;
  onClose: () => void;
  subtitles: SubtitleController;
  canSearch: boolean;
  levels: HlsQualityOption[];
  quality: HlsQualityPreference;
  playingHeight: number | null;
  onQuality: (value: HlsQualityPreference) => void;
  audioTracks: EngineTrack[];
  audioTrack: number;
  onAudioTrack: (id: number) => void;
  audioProcessing: boolean;
  boost: number;
  onBoost: (value: number) => void;
  preset: AudioPreset;
  onPreset: (value: AudioPreset) => void;
  speed: number;
  onSpeed: (value: number) => void;
  fit: Fit;
  onFit: (value: Fit) => void;
  loop: boolean;
  onLoop: (value: boolean) => void;
  autoNext: boolean | null;
  onAutoNext: (value: boolean) => void;
  skipMode: SkipMode;
  onSkipMode: (value: SkipMode) => void;
  stats: string[];
  sources: PlayableSource[];
  sourceId: string;
  onSource: (id: string) => void;
  /** Absent when there is nowhere to send a report (personal files). */
  onReport?: (reason: string) => void;
}

function Choice({ active, onClick, children }: { active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-md px-2.5 py-1.5 text-left text-xs ${active ? 'bg-[var(--accent)] font-bold text-white' : 'bg-white/10 text-white/85 hover:bg-white/20'}`}
    >
      {children}
    </button>
  );
}

function Group({ label, children, column }: { label: string; children: React.ReactNode; column?: boolean }) {
  return (
    <div className="space-y-1.5">
      <p className="text-[11px] font-bold uppercase tracking-wider text-white/50">{label}</p>
      <div className={column ? 'flex flex-col gap-1' : 'flex flex-wrap gap-1'}>{children}</div>
    </div>
  );
}

const REPORT_REASONS = ['no_start', 'buffering', 'audio', 'subtitles', 'wrong'] as const;
const SHORTCUTS = 'Space/K ▶⏸ · ←→ ∓10s · J/L ∓10s · ↑↓ 🔊 · M 🔇 · F ⛶ · P PiP · C CC · G/H ±0.25s · < > ⏩ · 0 1× · 1-9 % · , . ▮▶ · N ⏭';

export default function SettingsPanel(props: SettingsPanelProps) {
  const { t, tab, subtitles } = props;
  const fileRef = useRef<HTMLInputElement>(null);
  const [reporting, setReporting] = useState(false);
  const prefs = subtitles.preferences;
  const preset = getActiveSubtitlePresetId(prefs);
  const sync = subtitles.autoSync.status;

  const syncMessage = sync.state === 'listening' ? t.listening
    : sync.state === 'done' ? `${sync.unchanged ? t.alreadySynced : t.synced} (${sync.offset >= 0 ? '+' : ''}${sync.offset.toFixed(2)} s)`
    : sync.state === 'fail' ? {
      noCues: t.syncNoCues, muted: t.syncMuted, unavailable: t.syncUnavailable,
      deaf: t.syncDeaf, noVoice: t.syncNoVoice, unsure: t.syncUnsure,
    }[sync.reason] : null;

  const searchMessage = {
    idle: null, done: null, searching: t.searching, empty: t.noResults, signin: t.signInSearch,
    unconfigured: t.searchUnavailable, failed: t.searchFailed,
  }[subtitles.search];

  const tabs: [PanelTab, string, boolean][] = [
    ['subtitles', t.subtitles, true],
    ['style', t.style, true],
    ['quality', t.quality, props.levels.length > 0],
    ['audio', t.audio, true],
    ['playback', t.playback, true],
    ['sources', t.sources, props.sources.length > 1],
  ];

  return (
    <div
      role="dialog"
      aria-label={t.settings}
      data-testid="player-settings"
      className="absolute bottom-20 right-2 top-2 z-30 flex w-80 flex-col rounded-xl border border-white/10 bg-black/95 text-white shadow-2xl max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:top-auto max-sm:z-[100] max-sm:max-h-[65dvh] max-sm:w-full max-sm:rounded-b-none"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="flex items-start justify-between gap-2 border-b border-white/10 p-2">
        <div role="tablist" className="flex flex-wrap gap-1">
          {tabs.filter((entry) => entry[2]).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => props.onTab(id)}
              className={`rounded px-2 py-1 text-xs font-semibold ${tab === id ? 'bg-white text-black' : 'text-white/70 hover:text-white'}`}>
              {label}
            </button>
          ))}
        </div>
        <button type="button" onClick={props.onClose} aria-label={t.close} className="px-1 text-lg leading-none text-white/70">×</button>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
        {tab === 'subtitles' && (
          <>
            <Group label={t.subtitles} column>
              <Choice active={subtitles.selected === null} onClick={() => subtitles.select(null)}>{t.off}</Choice>
              {subtitles.tracks.map((track) => (
                <Choice key={track.id} active={subtitles.selected === track.id} onClick={() => subtitles.select(track.id)}>
                  <span className="mr-1.5 uppercase opacity-60">{track.language}</span>{track.label}
                </Choice>
              ))}
            </Group>
            {subtitles.error && <p role="alert" className="text-xs text-amber-300">{subtitles.error === 'empty' ? t.emptyFile : t.loadFailed}</p>}
            <div className="flex flex-col gap-1">
              <Choice onClick={() => fileRef.current?.click()}>{t.importFile}</Choice>
              <input ref={fileRef} type="file" accept=".srt,.vtt,.ass,.ssa,text/vtt" className="hidden" data-testid="subtitle-file"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void subtitles.importFile(file);
                  event.target.value = '';
                }} />
              {props.canSearch && <Choice onClick={() => void subtitles.searchOnline()}>{t.searchOnline}</Choice>}
              {searchMessage && <p className="text-xs text-white/60">{searchMessage}</p>}
            </div>
            <Group label={`${t.delay} : ${prefs.delay >= 0 ? '+' : ''}${prefs.delay.toFixed(2)} s`}>
              {[-1, -0.25].map((step) => <Choice key={step} onClick={() => subtitles.setDelay(prefs.delay + step)}>{t.earlier} {Math.abs(step)}s</Choice>)}
              {[0.25, 1].map((step) => <Choice key={step} onClick={() => subtitles.setDelay(prefs.delay + step)}>{t.later} {step}s</Choice>)}
              <Choice onClick={() => subtitles.setDelay(0)}>{t.reset}</Choice>
            </Group>
            <div className="flex flex-col gap-1">
              <Choice onClick={subtitles.autoSync.run}>{t.autoSync}</Choice>
              <Choice active={subtitles.autoSync.autoEnabled} onClick={() => subtitles.autoSync.setAutoEnabled(!subtitles.autoSync.autoEnabled)}>{t.autoSyncAuto}</Choice>
              {syncMessage && <p aria-live="polite" className="text-xs text-white/60">{syncMessage}</p>}
            </div>
          </>
        )}

        {tab === 'style' && (
          <>
            <Group label={t.preset}>
              {SUBTITLE_STYLE_PRESETS.map((p) => <Choice key={p.id} active={preset === p.id} onClick={() => subtitles.patchPreferences(p.patch)}>{t[p.id]}</Choice>)}
            </Group>
            <Group label={t.size}>
              {SUBTITLE_SIZE_STEPS.map((s) => <Choice key={s.id} active={prefs.fontSizePx === s.fontSizePx} onClick={() => subtitles.patchPreferences({ fontSizePx: s.fontSizePx, fontSizeMode: 'manual' })}>{t[s.id]}</Choice>)}
            </Group>
            <Group label={t.color}>
              {COLORS.map((color) => (
                <button key={color} type="button" aria-label={color} aria-pressed={prefs.color === color} onClick={() => subtitles.patchPreferences({ color })}
                  className={`grid h-7 w-7 place-items-center rounded-full border-2 ${prefs.color === color ? 'border-[var(--accent)]' : 'border-white/20'}`}>
                  <span className="h-5 w-5 rounded-full" style={{ backgroundColor: color }} />
                </button>
              ))}
              <input type="color" aria-label={t.color} value={prefs.color} onChange={(e) => subtitles.patchPreferences({ color: e.target.value })} className="h-7 w-9 bg-transparent" />
            </Group>
            <Group label={t.background}>
              <Choice active={!prefs.backgroundEnabled} onClick={() => subtitles.patchPreferences({ backgroundEnabled: false })}>{t.none}</Choice>
              {[0.25, 0.4, 0.7, 1].map((o) => <Choice key={o} active={prefs.backgroundEnabled && prefs.backgroundOpacity === o} onClick={() => subtitles.patchPreferences({ backgroundEnabled: true, backgroundOpacity: o })}>{Math.round(o * 100)} %</Choice>)}
            </Group>
            <Group label={t.position}>
              {SUBTITLE_HEIGHT_STEPS.map((s) => <Choice key={s.id} active={prefs.bottomOffsetPx === s.bottomOffsetPx} onClick={() => subtitles.patchPreferences({ bottomOffsetPx: s.bottomOffsetPx })}>{t[s.id]}</Choice>)}
            </Group>
            <Group label={t.font}>
              <select aria-label={t.font} value={prefs.fontFamily} onChange={(e) => subtitles.patchPreferences({ fontFamily: e.target.value as SubtitleFontFamily })} className="w-full rounded bg-white/10 p-1.5 text-xs">
                {Object.keys(SUBTITLE_FONT_FAMILIES).filter((f) => f !== 'custom').map((f) => <option key={f} value={f} className="text-black">{f}</option>)}
              </select>
            </Group>
            <Choice onClick={subtitles.resetAppearance}>{t.reset}</Choice>
          </>
        )}

        {tab === 'quality' && (
          <Group label={t.quality} column>
            <Choice active={props.quality === 'auto'} onClick={() => props.onQuality('auto')}>
              {t.auto}{props.quality === 'auto' && props.playingHeight ? ` (${props.playingHeight}p)` : ''}
            </Choice>
            {[...props.levels].sort((a, b) => b.height - a.height).map((level) => (
              <Choice key={level.index} active={props.quality === level.height} onClick={() => props.onQuality(level.height)}>{level.label}</Choice>
            ))}
          </Group>
        )}

        {tab === 'audio' && (
          <>
            {props.audioTracks.length > 1 && (
              <Group label={t.audio} column>
                {props.audioTracks.map((track) => <Choice key={track.id} active={props.audioTrack === track.id} onClick={() => props.onAudioTrack(track.id)}>{track.name || track.language}</Choice>)}
              </Group>
            )}
            {props.audioProcessing ? (
              <>
                <Group label={t.boost}>
                  {[1, 1.5, 2, 3].map((v) => <Choice key={v} active={props.boost === v} onClick={() => props.onBoost(v)}>{v * 100} %</Choice>)}
                </Group>
                <Group label={t.sound}>
                  {(['off', 'cinema', 'music', 'dialogue'] as const).map((p) => <Choice key={p} active={props.preset === p} onClick={() => props.onPreset(p)}>{p === 'off' ? t.none : t[p]}</Choice>)}
                </Group>
              </>
            ) : <p className="text-xs text-white/60">{t.syncUnavailable}</p>}
          </>
        )}

        {tab === 'playback' && (
          <>
            <Group label={t.speed}>
              {SPEEDS.map((s) => <Choice key={s} active={props.speed === s} onClick={() => props.onSpeed(s)}>{s === 1 ? t.normal : `${s}×`}</Choice>)}
            </Group>
            <Group label={t.aspect}>
              {([['contain', t.fit], ['cover', t.fill], ['fill', t.stretch]] as const).map(([v, label]) => <Choice key={v} active={props.fit === v} onClick={() => props.onFit(v)}>{label}</Choice>)}
            </Group>
            <Group label={t.skipMode}>
              {([['off', t.skipOff], ['button', t.skipButton], ['auto', t.skipAuto]] as const).map(([v, label]) => <Choice key={v} active={props.skipMode === v} onClick={() => props.onSkipMode(v)}>{label}</Choice>)}
            </Group>
            <div className="flex flex-col gap-1">
              <Choice active={props.loop} onClick={() => props.onLoop(!props.loop)}>{t.loop}</Choice>
              {props.autoNext !== null && <Choice active={props.autoNext} onClick={() => props.onAutoNext(!props.autoNext)}>{t.autoNext}</Choice>}
            </div>
            <details className="text-xs text-white/70"><summary className="cursor-pointer">{t.stats}</summary>{props.stats.map((line) => <p key={line}>{line}</p>)}</details>
            <details className="text-xs text-white/70"><summary className="cursor-pointer">{t.shortcuts}</summary><p>{SHORTCUTS}</p></details>
            {props.onReport && <Choice onClick={() => setReporting((v) => !v)}>{t.report}</Choice>}
            {reporting && (
              <div className="flex flex-col gap-1">
                {REPORT_REASONS.map((reason) => <Choice key={reason} onClick={() => { setReporting(false); props.onReport?.(reason); }}>{t[`r_${reason}`]}</Choice>)}
              </div>
            )}
            <p className="text-[10px] text-white/40">{t.credit}</p>
          </>
        )}

        {tab === 'sources' && (
          <Group label={t.sources} column>
            {props.sources.map((s) => <Choice key={s.id} active={s.id === props.sourceId} onClick={() => props.onSource(s.id)}>{s.label}{s.audioLang ? ` · ${s.audioLang.toUpperCase()}` : ''}</Choice>)}
          </Group>
        )}
      </div>
    </div>
  );
}
