"use client";

/**
 * The viewer's own media: files from this device, or a direct HLS/MP4 link they
 * have the right to play. Nothing is uploaded.
 */
import { useEffect, useState } from 'react';
import NativePlayer from '@/components/player/NativePlayer';
import { useLanguage } from '@/context/LanguageContext';
import { readPref, writePref } from '@/lib/player/prefs';
import { isAllowedMediaUrl, kindFromUrl, type PlayableSource } from '@/lib/player/sources';

interface Opened {
  source: PlayableSource;
  key: string;
}

export default function LocalPlayer() {
  const { language } = useLanguage();
  const fr = language !== 'en';
  const [opened, setOpened] = useState<Opened | null>(null);
  const [link, setLink] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => () => {
    if (opened?.source.kind === 'file') URL.revokeObjectURL(opened.source.url);
  }, [opened]);

  const openFile = (file: File) => {
    const key = `file:${file.name}:${file.size}`;
    setOpened({ key, source: { id: key, url: URL.createObjectURL(file), kind: 'file', label: file.name } });
  };

  const openLink = (event: React.FormEvent) => {
    event.preventDefault();
    const url = link.trim();
    const kind = kindFromUrl(url);
    if (!isAllowedMediaUrl(url) || !kind) {
      setError(true);
      return;
    }
    setError(false);
    setOpened({ key: `url:${url}`, source: { id: url, url, kind, label: url.split('/').pop() ?? url } });
  };

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl space-y-4 px-4 pb-16 pt-24 text-white">
      <h1 className="text-2xl font-black">{fr ? 'Mon lecteur' : 'My player'}</h1>
      <p className="text-sm text-white/60">
        {fr
          ? 'Lisez une vidéo de votre appareil ou un lien direct (.m3u8, .mp4, .webm) que vous avez le droit de regarder. Rien n’est envoyé sur nos serveurs.'
          : 'Play a video from your device or a direct link (.m3u8, .mp4, .webm) you are allowed to watch. Nothing is uploaded.'}
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="cursor-pointer rounded-lg bg-[var(--accent)] px-4 py-2 text-center text-sm font-bold">
          {fr ? 'Choisir un fichier' : 'Choose a file'}
          <input type="file" accept="video/*,.mkv" className="hidden" data-testid="video-file" onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) openFile(file);
            e.target.value = '';
          }} />
        </label>
        <form onSubmit={openLink} className="flex flex-1 gap-2">
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…/video.m3u8" aria-label="URL" className="min-w-0 flex-1 rounded-lg bg-white/10 px-3 py-2 text-sm" />
          <button type="submit" className="rounded-lg bg-white/15 px-4 py-2 text-sm font-bold">{fr ? 'Lire' : 'Play'}</button>
        </form>
      </div>
      {error && <p role="alert" className="text-sm text-amber-300">{fr ? 'Lien non reconnu : https et .m3u8, .mp4 ou .webm.' : 'Unsupported link: https and .m3u8, .mp4 or .webm.'}</p>}
      {opened && (
        <NativePlayer
          key={opened.key}
          sources={[opened.source]}
          title={opened.source.label}
          resumeAt={readPref<number>(`pos:${opened.key}`, 0)}
          onProgress={(time, duration) => writePref(`pos:${opened.key}`, time / duration >= 0.95 ? 0 : time)}
        />
      )}
    </main>
  );
}
