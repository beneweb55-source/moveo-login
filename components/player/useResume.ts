"use client";

/**
 * Resume position and progress saving, on Moveo's existing history: this device
 * first, plus the account's rows so another device picks up where this one was.
 */
import { useCallback, useEffect, useState } from 'react';
import {
  getEpisodesForTitle,
  getServerWatchHistory,
  getWatchHistoryItem,
  saveWatchHistory,
} from '@/utils/historyManager';
import { markPlaybackObserved } from '@/lib/playbackSignal';
import { pickResumePosition, type ResumeCandidate } from '@/lib/player/resume';
import type { PlayerMedia } from './useSubtitles';

const SERVER_TIMEOUT_MS = 3000;

const localCandidates = (media: PlayerMedia): ResumeCandidate[] => {
  const pointer = getWatchHistoryItem(media.type, media.tmdbId);
  const entries = media.type === 'tv' ? [...getEpisodesForTitle('tv', media.tmdbId)] : [];
  if (pointer) entries.push(pointer as (typeof entries)[number]);
  return entries.map((e) => ({
    season: e.season, episode: e.episode, timestamp: e.timestamp, duration: e.duration, observedAt: e.last_watched,
  }));
};

const serverCandidates = async (media: PlayerMedia): Promise<ResumeCandidate[]> => {
  if (media.type === 'movie') {
    return (await getServerWatchHistory())
      .filter((e) => e.type === 'movie' && e.id === media.tmdbId)
      .map((e) => ({ timestamp: e.timestamp, duration: e.duration, observedAt: e.last_watched }));
  }
  const response = await fetch(`/api/watch-time/episodes?media_type=tv&media_id=${encodeURIComponent(media.tmdbId)}`);
  const body = await response.json();
  return (body.episodes ?? []).map((row: Record<string, unknown>) => ({
    season: Number(row.season),
    episode: Number(row.episode),
    timestamp: row.current_time === null ? null : Number(row.current_time),
    duration: row.total_duration === null ? null : Number(row.total_duration),
    observedAt: Date.parse(String(row.last_updated)),
  }));
};

export function useResume(media: PlayerMedia, title: string | undefined, posterPath: string | undefined) {
  const [found, setFound] = useState<{ slot: string; at: number } | null>(null);
  const { tmdbId, type, season, episode } = media;

  useEffect(() => {
    let cancelled = false;
    const key = `${type}:${tmdbId}:${season}:${episode}`;
    const slot = type === 'tv' ? { season, episode } : {};
    const local = localCandidates({ tmdbId, type, season, episode });
    const timeout = new Promise<ResumeCandidate[]>((resolve) => window.setTimeout(() => resolve([]), SERVER_TIMEOUT_MS));
    void Promise.race([serverCandidates({ tmdbId, type, season, episode }).catch(() => []), timeout]).then((server) => {
      if (!cancelled) setFound({ slot: key, at: pickResumePosition([...local, ...server], slot) });
    });
    return () => {
      cancelled = true;
    };
  }, [tmdbId, type, season, episode]);

  const save = useCallback((time: number, duration: number) => {
    markPlaybackObserved(type, tmdbId);
    try {
      saveWatchHistory({
        id: tmdbId, type, title: title ?? '', poster_path: posterPath ?? '', season, episode,
        provider: 'Moveo', last_watched: Date.now(), timestamp: time, duration,
      });
    } catch (error) {
      console.error('[player] could not persist watch progress', error);
    }
  }, [tmdbId, type, season, episode, title, posterPath]);

  const resumeAt = found?.slot === `${type}:${tmdbId}:${season}:${episode}` ? found.at : null;
  return { resumeAt, save };
}
