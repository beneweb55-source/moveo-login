import { formatTime } from './time';
import { parseSlot } from './sources';

export const REPORT_REASONS = ['no_start', 'buffering', 'audio', 'subtitles', 'wrong'] as const;

export const parsePlaybackReport = (body: unknown) => {
  const raw = (body ?? {}) as Record<string, unknown>;
  const slot = parseSlot(raw.tmdbId, raw.type, raw.season, raw.episode);
  if (!slot || !(REPORT_REASONS as readonly unknown[]).includes(raw.reason)) return null;
  const source = typeof raw.source === 'string' ? raw.source.slice(0, 80) : '?';
  const time = Number(raw.time);
  const where = slot.mediaType === 'tv' ? `S${slot.season}E${slot.episode} · ` : '';
  return {
    itemType: `playback_${slot.mediaType}`,
    itemId: slot.tmdbId,
    text: `[${raw.reason}] ${where}source "${source}" @ ${formatTime(time)}`,
  };
};
