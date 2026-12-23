import type { MediaSegment } from './sources';

/** The segment under `time`, ignoring the last second so a skip never loops. */
export const segmentAt = (
  segments: readonly MediaSegment[],
  time: number,
  duration: number,
): MediaSegment | null =>
  segments.find((s) => time >= s.start && time < (s.end ?? duration) - 1) ?? null;

export const segmentEnd = (segment: MediaSegment, duration: number): number =>
  Math.min(segment.end ?? duration, duration);
