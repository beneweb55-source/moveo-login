"use client";

/**
 * Decides what plays a title: Moveo's native player when there is an authorised
 * source (catalogue or the viewer's own file), otherwise the existing provider
 * selector, unchanged.
 */
import { useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { FileVideo, MonitorPlay, Server } from 'lucide-react';
import VideoPlayer from '@/components/VideoPlayer';
import { useLanguage } from '@/context/LanguageContext';
import type { PlayableSource } from '@/lib/player/sources';
import NativePlayer from './NativePlayer';
import { useResume } from './useResume';
import type { PlayerMedia } from './useSubtitles';

type Props = ComponentProps<typeof VideoPlayer>;

const LOOKUP_TIMEOUT_MS = 8000;

const useCatalogueSources = (media: PlayerMedia) => {
  const [state, setState] = useState<{ key: string; sources: PlayableSource[] } | null>(null);
  const query = `tmdbId=${encodeURIComponent(media.tmdbId)}&type=${media.type}` +
    (media.type === 'tv' ? `&season=${media.season}&episode=${media.episode}` : '');
  useEffect(() => {
    const abort = new AbortController();
    let superseded = false;
    const timer = window.setTimeout(() => abort.abort(), LOOKUP_TIMEOUT_MS);
    void fetch(`/api/media-sources?${query}`, { signal: abort.signal })
      .then((r) => (r.ok ? r.json() : { sources: [] }))
      .catch(() => ({ sources: [] }))
      .then((body) => {
        if (!superseded) setState({ key: query, sources: body.sources ?? [] });
      });
    return () => {
      superseded = true;
      window.clearTimeout(timer);
      abort.abort();
    };
  }, [query]);
  return state?.key === query ? state.sources : null;
};

function Native({ sources, media, ...props }: Props & { sources: PlayableSource[]; media: PlayerMedia }) {
  const { resumeAt, save } = useResume(media, props.title, props.posterPath ?? undefined);
  return (
    <NativePlayer
      sources={sources}
      media={media}
      title={props.title}
      resumeAt={resumeAt}
      onProgress={save}
      onNext={props.onNext}
      onPrev={props.onPrev}
      hasNext={props.hasNext}
      hasPrev={props.hasPrev}
      onReport={async (reason, source, time) => {
        const response = await fetch('/api/playback-reports', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...media, reason, source: source.label, time }),
        }).catch(() => null);
        return response?.ok ? 'sent' : response?.status === 401 ? 'signin' : 'failed';
      }}
    />
  );
}

export default function PlayerSurface(props: Props) {
  const { language } = useLanguage();
  const media = useMemo<PlayerMedia>(
    () => ({ tmdbId: String(props.id), type: props.type, season: props.season, episode: props.episode }),
    [props.id, props.type, props.season, props.episode],
  );
  const slot = `${media.type}:${media.tmdbId}:${media.season ?? 0}:${media.episode ?? 0}`;
  const catalogue = useCatalogueSources(media);
  const [file, setFile] = useState<{ slot: string; source: PlayableSource } | null>(null);
  const [external, setExternal] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    if (file) URL.revokeObjectURL(file.source.url);
  }, [file]);

  const own = file?.slot === slot ? file.source : null;
  const sources = own ? [own, ...(catalogue ?? [])] : catalogue ?? [];
  const native = sources.length > 0 && (!external || own !== null);
  const fr = language !== 'en';
  const chip = (active: boolean) =>
    `flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${active ? 'bg-[var(--accent)] text-white' : 'bg-white/10 text-white/80 hover:bg-white/20'}`;

  return (
    <div className="w-full space-y-2">
      <div className="flex flex-wrap justify-end gap-2">
        {sources.length > 0 && (
          <>
            <button type="button" className={chip(native)} onClick={() => setExternal(false)}>
              <MonitorPlay size={14} /> {fr ? 'Lecteur Moveo' : 'Moveo player'}
            </button>
            <button type="button" className={chip(!native)} onClick={() => { setExternal(true); setFile(null); }}>
              <Server size={14} /> {fr ? 'Serveurs externes' : 'External servers'}
            </button>
          </>
        )}
        <button type="button" className={chip(false)} onClick={() => fileInput.current?.click()}>
          <FileVideo size={14} /> {fr ? 'Lire mon fichier' : 'Play my file'}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="video/*,.mkv"
          className="hidden"
          data-testid="video-file"
          onChange={(event) => {
            const picked = event.target.files?.[0];
            if (picked) {
              setFile({ slot, source: { id: `file-${picked.name}-${picked.size}`, url: URL.createObjectURL(picked), kind: 'file', label: picked.name } });
            }
            event.target.value = '';
          }}
        />
      </div>
      {/* Stays mounted across episodes so that fullscreen survives "next". */}
      <div data-player-host className="w-full [&:fullscreen]:bg-black">
        {catalogue === null && !own ? (
          <div className="aspect-video w-full animate-pulse rounded-xl bg-white/5" />
        ) : native ? (
          <Native key={slot} {...props} sources={sources} media={media} />
        ) : (
          <VideoPlayer key={slot} {...props} />
        )}
      </div>
    </div>
  );
}
