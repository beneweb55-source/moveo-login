/**
 * Direct media sources played by Moveo's own player.
 *
 * Only media Moveo (or the viewer) is allowed to distribute belongs here: files
 * an administrator registered in `media_sources`, or a file the viewer opens
 * from their own device. Nothing here scrapes or unwraps third-party hosts.
 */
export type SourceKind = 'hls' | 'mp4' | 'webm' | 'file';

export interface ExternalSubtitle {
  url: string;
  language: string;
  label: string;
}

export type SegmentKind = 'intro' | 'recap' | 'outro' | 'credits' | 'preview';

export interface MediaSegment {
  kind: SegmentKind;
  start: number;
  /** null = runs to the end of the media. */
  end: number | null;
}

export interface PlayableSource {
  id: string;
  url: string;
  kind: SourceKind;
  label: string;
  audioLang?: string;
  subtitles?: ExternalSubtitle[];
  segments?: MediaSegment[];
}

export const SEGMENT_KINDS: readonly SegmentKind[] = ['intro', 'recap', 'outro', 'credits', 'preview'];

export const kindFromUrl = (url: string): SourceKind | null => {
  const path = url.split(/[?#]/)[0].toLowerCase();
  if (path.endsWith('.m3u8')) return 'hls';
  if (path.endsWith('.mp4') || path.endsWith('.m4v')) return 'mp4';
  if (path.endsWith('.webm')) return 'webm';
  return null;
};

/** https, or a path served by this site. Everything else is refused. */
export const isAllowedMediaUrl = (value: unknown): value is string => {
  if (typeof value !== 'string' || value.length === 0 || value.length > 2000) return false;
  if (value.startsWith('/')) return !value.startsWith('//') && !value.startsWith('/\\');
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
};

const text = (value: unknown, max: number): string =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

export const parseSubtitles = (value: unknown): ExternalSubtitle[] => {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 40).flatMap((raw) => {
    const item = raw as Partial<ExternalSubtitle> | null;
    if (!item || !isAllowedMediaUrl(item.url)) return [];
    const language = text(item.language, 12) || 'und';
    return [{ url: item.url, language, label: text(item.label, 80) || language }];
  });
};

export const parseSegments = (value: unknown): MediaSegment[] => {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 20).flatMap((raw) => {
    const item = raw as Partial<MediaSegment> | null;
    if (!item || !SEGMENT_KINDS.includes(item.kind as SegmentKind)) return [];
    const start = Number(item.start);
    const end = item.end === null || item.end === undefined ? null : Number(item.end);
    if (!Number.isFinite(start) || start < 0) return [];
    if (end !== null && (!Number.isFinite(end) || end <= start)) return [];
    return [{ kind: item.kind as SegmentKind, start, end }];
  });
};

export interface SourceInput {
  tmdbId: number;
  mediaType: 'movie' | 'tv';
  season: number;
  episode: number;
  url: string;
  kind: Exclude<SourceKind, 'file'>;
  label: string;
  audioLang: string | null;
  subtitles: ExternalSubtitle[];
  segments: MediaSegment[];
}

const integer = (value: unknown, min: number): number | null => {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' && value !== '' ? Number(value) : NaN;
  return Number.isInteger(parsed) && parsed >= min && parsed <= 2_147_483_647 ? parsed : null;
};

/** Movies are stored in slot 0/0 so that one UNIQUE constraint covers both types. */
export const parseSlot = (
  tmdbId: unknown,
  mediaType: unknown,
  season: unknown,
  episode: unknown,
): { tmdbId: number; mediaType: 'movie' | 'tv'; season: number; episode: number } | null => {
  const id = integer(tmdbId, 1);
  if (id === null || (mediaType !== 'movie' && mediaType !== 'tv')) return null;
  if (mediaType === 'movie') return { tmdbId: id, mediaType, season: 0, episode: 0 };
  const s = integer(season, 0);
  const e = integer(episode, 1);
  return s === null || e === null ? null : { tmdbId: id, mediaType, season: s, episode: e };
};

export const parseSourceInput = (body: unknown): SourceInput | null => {
  const raw = (body ?? {}) as Record<string, unknown>;
  const slot = parseSlot(raw.tmdbId, raw.mediaType, raw.season, raw.episode);
  if (!slot || !isAllowedMediaUrl(raw.url)) return null;
  const kind = raw.kind === 'hls' || raw.kind === 'mp4' || raw.kind === 'webm' ? raw.kind : kindFromUrl(raw.url);
  if (!kind || kind === 'file') return null;
  return {
    ...slot,
    url: raw.url,
    kind,
    label: text(raw.label, 80) || 'Moveo',
    audioLang: text(raw.audioLang, 12) || null,
    subtitles: parseSubtitles(raw.subtitles),
    segments: parseSegments(raw.segments),
  };
};
