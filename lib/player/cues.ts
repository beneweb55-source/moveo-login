/** Subtitle file → timed cues. SRT is normalised to WebVTT by Movix's converter. */
import { subtitleTextToWebVtt } from '../movix/subtitleDelivery';

export interface Cue {
  start: number;
  end: number;
  text: string;
}

const seconds = (stamp: string): number => {
  const parts = stamp.trim().replace(',', '.').split(':').map(Number);
  return parts.reduce((total, part) => total * 60 + part, 0);
};

const TIMING = /^\s*((?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3})\s*-->\s*((?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3})/;

/** ASS/SSA dialogue lines, without positioning or effects. */
const parseAss = (content: string): Cue[] => {
  const cues: Cue[] = [];
  let columns: string[] = [];
  let inEvents = false;
  for (const line of content.split(/\r?\n/)) {
    if (/^\[.+\]\s*$/.test(line)) inEvents = /^\[events\]/i.test(line);
    else if (inEvents && /^format:/i.test(line)) {
      columns = line.slice(line.indexOf(':') + 1).split(',').map((c) => c.trim().toLowerCase());
    } else if (inEvents && /^dialogue:/i.test(line) && columns.length) {
      const fields = line.slice(line.indexOf(':') + 1).split(',');
      const textAt = columns.indexOf('text');
      const start = seconds(fields[columns.indexOf('start')] ?? '');
      const end = seconds(fields[columns.indexOf('end')] ?? '');
      const text = fields
        .slice(textAt)
        .join(',')
        .replace(/\{[^}]*\}/g, '')
        .replace(/\\N/gi, '\n')
        .replace(/\\h/g, ' ')
        .trim();
      if (textAt >= 0 && text && end > start) cues.push({ start, end, text });
    }
  }
  return cues.sort((a, b) => a.start - b.start);
};

export const parseSubtitleFile = (content: string): Cue[] => {
  const clean = content.replace(/^\uFEFF/, '');
  if (/^\s*\[script info\]/i.test(clean)) return parseAss(clean);

  const lines = (subtitleTextToWebVtt(clean) ?? clean).replace(/\r\n?/g, '\n').split('\n');
  const cues: Cue[] = [];
  for (let i = 0; i < lines.length; i++) {
    const match = TIMING.exec(lines[i]);
    if (!match) continue;
    const body: string[] = [];
    while (i + 1 < lines.length && lines[i + 1].trim() !== '' && !TIMING.test(lines[i + 1])) body.push(lines[++i]);
    const start = seconds(match[1]);
    const end = seconds(match[2]);
    if (body.length && end > start) cues.push({ start, end, text: body.join('\n') });
  }
  return cues.sort((a, b) => a.start - b.start);
};

/**
 * Many French and Arabic SRT files are not UTF-8. A strict UTF-8 decode tells
 * the two apart, and the language picks the legacy code page.
 */
export const decodeSubtitleBytes = (bytes: ArrayBuffer, language = ''): string => {
  const view = new Uint8Array(bytes);
  if (view[0] === 0xff && view[1] === 0xfe) return new TextDecoder('utf-16le').decode(view);
  if (view[0] === 0xfe && view[1] === 0xff) return new TextDecoder('utf-16be').decode(view);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(view);
  } catch {
    const legacy = /^(ar|fa|ur)/i.test(language) ? 'windows-1256' : 'windows-1252';
    return new TextDecoder(legacy).decode(view);
  }
};

/** Cues on screen at `time` (cues sorted by start). */
export const activeCues = (cues: readonly Cue[], time: number): Cue[] =>
  cues.filter((cue) => cue.start <= time && time < cue.end);
