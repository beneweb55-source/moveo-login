"use client";

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { Activity, Clock3, Film, Users, UserRound, Globe2, Radio, RefreshCw, AlertTriangle, ShieldAlert, Search } from 'lucide-react';
import { formatWatchTime } from '@/utils/formatDuration';
import { useLanguage } from '@/context/LanguageContext';

type Title = { media_id: number; media_type: string; total_minutes: number; viewer_count: number; title: string; poster_path: string | null; overview: string };
type Stats = { totalUsers: number; totalWatchTime: number; adjustedWatchTime: number; totalTitlesWatched: number; topTitles: Title[]; newUsersThisWeek: number; usersByRank: Record<string, number> };
type Presence = { totalOnline: number; registeredCount: number; anonymousCount: number; registeredUsers: any[]; anonymousUsers: any[] };

export default function Dashboard() {
  const { t } = useLanguage();
  const [stats, setStats] = useState<Stats | null>(null);
  const [presence, setPresence] = useState<Presence | null>(null);
  const [error, setError] = useState<'forbidden' | 'unavailable' | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [presenceStale, setPresenceStale] = useState(false);
  const [retry, setRetry] = useState(0);
  const [query, setQuery] = useState('');
  const [presenceFilter, setPresenceFilter] = useState<'all' | 'members' | 'visitors' | 'with-title'>('all');

  const loadStats = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/stats');
      if (response.status === 401 || response.status === 403) { setError('forbidden'); return; }
      if (!response.ok) throw new Error('Stats unavailable');
      const data = await response.json();
      if (typeof data.totalUsers !== 'number' || !Array.isArray(data.topTitles)) throw new Error('Invalid stats');
      setStats(data); setError(null);
    } catch { setError('unavailable'); }
  }, []);

  useEffect(() => {
    let disposed = false;
    let pollRunning = false;
    const pollPresence = async () => {
      if (pollRunning) return;
      pollRunning = true;
      try {
        const response = await fetch('/api/admin/online', { cache: 'no-store' });
        if (!response.ok) { if (!disposed) setPresenceStale(true); return; }
        const data = await response.json();
        if (!disposed) { setPresence(data); setUpdatedAt(new Date()); setPresenceStale(false); }
      } catch { if (!disposed) setPresenceStale(true); /* Keep the last known values; the timestamp signals their age. */ }
      finally { pollRunning = false; }
    };
    void loadStats(); void pollPresence();
    const liveTimer = window.setInterval(pollPresence, 10_000);
    const statsTimer = window.setInterval(loadStats, 60_000);
    return () => { disposed = true; window.clearInterval(liveTimer); window.clearInterval(statsTimer); };
  }, [loadStats, retry]);

  const people = [...(presence?.registeredUsers ?? []).map((u) => ({ ...u, guest: false })), ...(presence?.anonymousUsers ?? []).map((u) => ({ ...u, guest: true }))]
    .filter((person) => {
      const matchesFilter = presenceFilter === 'all' || (presenceFilter === 'members' && !person.guest) || (presenceFilter === 'visitors' && person.guest) || (presenceFilter === 'with-title' && Boolean(person.current_movie_title));
      const haystack = `${person.name ?? ''} ${person.email ?? ''} ${person.current_movie_title ?? ''}`.toLowerCase();
      return matchesFilter && haystack.includes(query.trim().toLowerCase());
    })
    .sort((a, b) => new Date(b.last_ping).getTime() - new Date(a.last_ping).getTime());

  if (error === 'forbidden') return <div className="rounded-2xl border border-amber-400/20 bg-[#11151b] p-7 text-amber-200"><ShieldAlert className="mb-3"/><h2 className="font-semibold">{t.admin.unauthorized}</h2><p className="mt-1 text-sm text-white/60">{t.admin.dashboardPermissionDenied}</p></div>;
  if (error === 'unavailable' && !stats) return <div className="rounded-2xl border border-white/10 bg-[#11151b] p-7"><AlertTriangle className="mb-3 text-amber-400"/><p className="text-white">{t.admin.statsUnavailable}</p><button onClick={() => setRetry(v => v + 1)} className="mt-4 flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-sm text-white"><RefreshCw size={15}/>{t.admin.retry}</button></div>;

  const cards = [
    { label: 'Présences observées', value: presence?.totalOnline ?? '—', note: '1 ligne par membre + session visiteur · poll 10 s', Icon: Radio, accent: 'text-emerald-300', live: true },
    { label: 'Comptes connectés', value: presence?.registeredCount ?? '—', note: `${presence?.anonymousCount ?? '—'} visiteurs`, Icon: Users, accent: 'text-white/70' },
    { label: 'Comptes inscrits', value: stats?.totalUsers.toLocaleString() ?? '—', note: `+${stats?.newUsersThisWeek ?? '—'} inscrits sur 7 jours`, Icon: UserRound, accent: 'text-[#E50914]' },
    { label: 'Temps cumulé déclaré', value: stats ? formatWatchTime(stats.totalWatchTime) : '—', note: `${stats?.totalTitlesWatched.toLocaleString() ?? '—'} titres · hors ajustements admin`, Icon: Clock3, accent: 'text-white/55' },
  ];

  return <main className="space-y-7 text-white">
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><p className="mb-2 text-xs font-semibold uppercase tracking-[.2em] text-emerald-300">MOVEo · OVERVIEW</p><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t.admin.dashboard}</h1><p className="mt-2 text-sm text-white/50">L’essentiel de l’activité, en direct.</p></div>
      <div className="flex items-center gap-2 self-start rounded-full border border-white/10 bg-white/[.04] px-3 py-2 text-xs text-white/60 sm:self-auto"><span className={`h-2 w-2 rounded-full ${presence && !presenceStale ? 'animate-pulse bg-emerald-400' : 'bg-amber-400'}`}/>{presenceStale ? `Données possiblement périmées · dernière synchro ${updatedAt?.toLocaleTimeString() ?? 'aucune'}` : presence ? `Mis à jour ${updatedAt?.toLocaleTimeString()}` : 'Connexion en cours'}</div>
    </header>

    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, note, Icon, accent, live }) => <article key={label} className="group rounded-2xl border border-white/[.08] bg-gradient-to-br from-[#171c25] to-[#11151b] p-5 shadow-lg shadow-black/10 transition hover:border-white/15">
        <div className="flex items-center justify-between"><span className="text-sm text-white/55">{label}</span><Icon size={18} className={accent}/></div><div className="mt-5 flex items-baseline gap-2"><strong className="text-3xl font-semibold tracking-tight">{value}</strong>{live && presence && <span className="text-[10px] font-medium uppercase tracking-wider text-emerald-300">LIVE</span>}</div><p className="mt-2 text-xs text-white/40">{note}</p>
      </article>)}
    </section>

    <aside className="rounded-xl border border-amber-300/15 bg-amber-300/[.04] px-4 py-3 text-xs leading-relaxed text-amber-100/75"><strong className="font-semibold text-amber-100">Limites de mesure.</strong> L&apos;audience affichée est un instantané des heartbeats (une ligne par compte connecté et par session visiteur), pas une moyenne historique. Aucun historique de présence n&apos;existe encore. Le temps visionné provient de compteurs agrégés à la minute; le statut du lecteur n&apos;est pas vérifié. Les métriques historiques et les spectateurs confirmés nécessitent une nouvelle collecte, elles ne sont pas déduites ici.</aside>

    <section className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
      <article className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#11151b]">
        <div className="border-b border-white/[.07] px-5 py-4"><div className="flex items-center justify-between"><div><h2 className="font-semibold">Présence observée · fenêtre 2 min</h2><p className="mt-1 text-xs text-white/40">Heartbeat navigateur, actualisation ici toutes les 10 s. Ne confirme pas une lecture vidéo.</p></div><Activity className="text-emerald-300" size={19}/></div>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row"><label className="relative flex-1"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Chercher un nom ou contenu…" className="w-full rounded-lg border border-white/10 bg-black/20 py-2 pl-9 pr-3 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-emerald-300/50" aria-label="Chercher une présence"/></label><select aria-label="Filtrer les présences" value={presenceFilter} onChange={(event) => setPresenceFilter(event.target.value as typeof presenceFilter)} className="rounded-lg border border-white/10 bg-[#171c25] px-3 py-2 text-sm text-white/75 outline-none focus:border-emerald-300/50"><option value="all">Tout le monde</option><option value="members">Membres</option><option value="visitors">Visiteurs</option><option value="with-title">Titre renseigné (non vérifié)</option></select></div>
        </div>
        <div className="max-h-[440px] divide-y divide-white/[.05] overflow-y-auto">
          {people.map((person, i) => <div key={`${person.user_id ?? 'visitor'}-${person.created_at ?? person.last_ping}-${i}`} className="flex items-center gap-3 px-5 py-3.5">
            {person.guest ? <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/[.06]"><Globe2 size={16} className="text-white/50"/></div> : person.avatar_url ? <Image src={person.avatar_url} width={36} height={36} alt="" className="h-9 w-9 rounded-full object-cover" unoptimized/> : <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sky-400/10 text-xs font-semibold text-sky-200">{(person.name || '?').slice(0,1).toUpperCase()}</div>}
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{person.guest ? 'Visiteur anonyme' : person.name || 'Compte Moveo'}</p><p className="truncate text-xs text-white/40">{person.guest ? 'Session navigateur · identité non vérifiable' : person.email || person.role_name || 'Membre'}</p>{person.current_movie_title && <p className="mt-1 truncate text-xs text-amber-200/80">Titre déclaré par le client · lecture non vérifiée · {person.current_movie_title}</p>}</div>
            <span className="shrink-0 text-xs tabular-nums text-white/40">{person.last_ping ? new Date(person.last_ping).toLocaleTimeString() : '—'}</span>
          </div>)}
          {people.length === 0 && <div className="px-5 py-12 text-center"><Users className="mx-auto mb-3 text-white/20"/><p className="text-sm text-white/50">{!presence ? 'Chargement des connexions…' : people.length === 0 && (query || presenceFilter !== 'all') ? 'Aucun résultat pour ces filtres.' : 'Aucune présence observée pour le moment.'}</p></div>}
        </div>
      </article>

      <article className="rounded-2xl border border-white/[.08] bg-[#11151b] p-5"><div className="mb-5 flex items-center justify-between"><div><h2 className="font-semibold">Les plus regardés</h2><p className="mt-1 text-xs text-white/40">Tous les formats confondus</p></div><Film className="text-[#E50914]" size={19}/></div>
        <div className="space-y-3">{(stats?.topTitles ?? []).map((title, index) => <div key={`${title.media_type}:${title.media_id}`} className="flex items-center gap-3 rounded-xl bg-white/[.03] p-3"><span className="w-5 text-xs text-white/30">{String(index + 1).padStart(2, '0')}</span>{title.poster_path ? <Image src={`https://image.tmdb.org/t/p/w92${title.poster_path}`} width={34} height={48} alt="" className="h-12 w-[34px] rounded object-cover" unoptimized/> : <div className="h-12 w-[34px] rounded bg-white/10"/>}<div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{title.title}</p><p className="mt-1 text-xs text-white/40">{title.viewer_count} spectateurs</p></div><span className="shrink-0 text-xs text-white/60">{formatWatchTime(title.total_minutes)}</span></div>)}{!stats && <div className="py-10 text-center text-sm text-white/40">Chargement des statistiques…</div>}{stats?.topTitles.length === 0 && <div className="py-10 text-center text-sm text-white/40">Aucune donnée de visionnage pour le moment.</div>}</div>
      </article>
    </section>
    {error === 'unavailable' && <p className="text-xs text-amber-300">Les statistiques ne sont pas à jour. Les données de présence continuent de se rafraîchir.</p>}
  </main>;
}
