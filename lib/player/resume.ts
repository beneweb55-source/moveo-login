/** Which saved position should the player start from? Pure, so it can be tested. */
export interface ResumeCandidate {
  season?: number | null;
  episode?: number | null;
  timestamp?: number | null;
  duration?: number | null;
  observedAt?: number | null;
}

/** Below this, starting over is what the viewer expects. */
export const RESUME_MIN_SECONDS = 15;
/** At or above this share the title counts as watched (same rule as history). */
export const RESUME_DONE_RATIO = 0.95;

export const pickResumePosition = (
  candidates: readonly ResumeCandidate[],
  slot: { season?: number; episode?: number },
): number => {
  const matching = candidates
    .filter((c) =>
      slot.episode === undefined || (c.season === slot.season && c.episode === slot.episode))
    .filter((c) => typeof c.timestamp === 'number' && Number.isFinite(c.timestamp))
    .sort((a, b) => (b.observedAt ?? 0) - (a.observedAt ?? 0));
  const latest = matching[0];
  if (!latest) return 0;
  const position = latest.timestamp as number;
  if (position < RESUME_MIN_SECONDS) return 0;
  if (latest.duration && position / latest.duration >= RESUME_DONE_RATIO) return 0;
  return position;
};
