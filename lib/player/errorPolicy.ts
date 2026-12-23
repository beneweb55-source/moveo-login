/**
 * What to do with a fatal playback error: retry in place, drop to a lower
 * quality, or give up on this source and move to the next one.
 */
export type ErrorAction = 'retry-network' | 'recover-media' | 'lower-quality' | 'next-source';

export interface ErrorBudget {
  network: number;
  media: number;
}

export const MAX_NETWORK_RETRIES = 3;
export const MAX_MEDIA_RECOVERIES = 2;

export const decideErrorAction = (
  type: 'network' | 'media' | 'other',
  budget: ErrorBudget,
  context: { manifestFailed?: boolean; hasLowerQuality?: boolean } = {},
): ErrorAction => {
  // A manifest that cannot be fetched will not start existing on the next try.
  if (type === 'network') {
    if (context.manifestFailed) return budget.network < 1 ? 'retry-network' : 'next-source';
    if (budget.network < MAX_NETWORK_RETRIES) return 'retry-network';
  }
  if (type === 'media' && budget.media < MAX_MEDIA_RECOVERIES) return 'recover-media';
  return context.hasLowerQuality ? 'lower-quality' : 'next-source';
};
