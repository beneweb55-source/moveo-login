"use client";

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { Activity, Clock3, Film, Users, UserRound, Globe2, Radio, RefreshCw, AlertTriangle, ShieldAlert } from 'lucide-react';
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
  const [retry, setRetry] = useState(0);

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
    const pollPresence = async () => {
      try {
        const response = await fetch('/api/admin/online', { cache: 'no-store' });
        if (!response.ok) return;
        const data = await response.json();
        if (!disposed) { setPresence(data); setUpdatedAt(new Date()); }
      } catch { /* Keep the last known values; the timestamp signals their age. */ }
    };
    void loadStats(); void pollPresence();
    const liveTimer = window.setInterval(pollPresence, 10_000);
    const statsTimer = window.setInterval(loadStats, 60_000);
    return () => { disposed = true; window.clearInterval(liveTimer); window.clearInterval(statsTimer); };
  }, [loadStats, retry]);

  const people = [...(presence?.registeredUsers ?? []).map((u) => ({ ...u, guest: false })), ...(presence?.anonymousUsers ?? []).map((u) => ({ ...u, guest: true }))]
    .sort((a, b) => new Date(b.last_ping).getTime() - new Date(a.last_ping).getTime());

  if (error === 'forbidden') return <div className="rounded-2xl border border-amber-400/20 bg-[#11151b] p-7 text-amber-200"><ShieldAlert className="mb-3"/><h2 className="font-semibold">{t.admin.unauthorized}</h2><p className="mt-1 text-sm text-white/60">{t.admin.dashboardPermissionDenied}</p></div>;
  if (error === 'unavailable' && !stats) return <div className="rounded-2xl border border-white/10 bg-[#11151b] p-7"><AlertTriangle className="mb-3 text-amber-400"/><p className="text-white">{t.admin.statsUnavailable}</p><button onClick={() => setRetry(v => v + 1)} className="mt-4 flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-sm text-white"><RefreshCw size={15}/>{t.admin.retry}</button></div>;

  const cards = [
    { label: 'En ligne maintenant', value: presence?.totalOnline ?? '—', note: 'Actualisation toutes les 10 s', Icon: Radio, accent: 'text-emerald-300', live: true },
    { label: 'Comptes connectés', value: presence?.registeredCount ?? '—', note: `${presence?.anonymousCount ?? '—'} visiteurs`, Icon: Users, accent: 'text-sky-300' },
    { label: 'Comptes Moveo', value: stats?.totalUsers.toLocaleString() ?? '—', note: `+${stats?.newUsersThisWeek ?? '—'} cette semaine`, Icon: UserRound, accent: 'text-violet-300' },
    { label: 'Temps de visionnage', value: stats ? formatWatchTime(stats.totalWatchTime) : '—', note: `${stats?.totalTitlesWatched.toLocaleString() ?? '—'} titres vus`, Icon: Clock3, accent: 'text-amber-300' },
  ];

  return <main className="space-y-7 text-white">
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><p className="mb-2 text-xs font-semibold uppercase tracking-[.2em] text-emerald-300">MOVEo · OVERVIEW</p><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t.admin.dashboard}</h1><p className="mt-2 text-sm text-white/50">L’essentiel de l’activité, en direct.</p></div>
      <div className="flex items-center gap-2 self-start rounded-full border border-white/10 bg-white/[.04] px-3 py-2 text-xs text-white/60 sm:self-auto"><span className={`h-2 w-2 rounded-full ${presence ? 'animate-pulse bg-emerald-400' : 'bg-amber-400'}`}/>{presence ? `Mis à jour ${updatedAt?.toLocaleTimeString()}` : 'Connexion en cours'}</div>
    </header>

    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, note, Icon, accent, live }) => <article key={label} className="group rounded-2xl border border-white/[.08] bg-gradient-to-br from-[#171c25] to-[#11151b] p-5 shadow-lg shadow-black/10 transition hover:border-white/15">
        <div className="flex items-center justify-between"><span className="text-sm text-white/55">{label}</span><Icon size={18} className={accent}/></div><div className="mt-5 flex items-baseline gap-2"><strong className="text-3xl font-semibold tracking-tight">{value}</strong>{live && presence && <span className="text-[10px] font-medium uppercase tracking-wider text-emerald-300">LIVE</span>}</div><p className="mt-2 text-xs text-white/40">{note}</p>
      </article>)}
    </section>

    <section className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
      <article className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#11151b]">
        <div className="flex items-center justify-between border-b border-white/[.07] px-5 py-4"><div><h2 className="font-semibold">Présence en temps réel</h2><p className="mt-1 text-xs text-white/40">Utilisateurs actifs · activité récente de moins de 2 minutes</p></div><Activity className="text-emerald-300" size={19}/></div>
        <div className="max-h-[440px] divide-y divide-white/[.05] overflow-y-auto">
          {people.map((person, i) => <div key={person.session_id ?? `${person.user_id}-${i}`} className="flex items-center gap-3 px-5 py-3.5">
            {person.guest ? <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/[.06]"><Globe2 size={16} className="text-white/50"/></div> : person.avatar_url ? <Image src={person.avatar_url} width={36} height={36} alt="" className="h-9 w-9 rounded-full object-cover" unoptimized/> : <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sky-400/10 text-xs font-semibold text-sky-200">{(person.name || '?').slice(0,1).toUpperCase()}</div>}
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{person.guest ? 'Visiteur' : person.name || 'Compte Moveo'}</p><p className="truncate text-xs text-white/40">{person.guest ? 'Visiteur non connecté' : person.email || person.role_name || 'Membre'}</p>{person.current_movie_title && <p className="mt-1 truncate text-xs text-emerald-200/80">Regarde · {person.current_movie_title}</p>}</div>
            <span className="shrink-0 text-xs tabular-nums text-white/40">{person.last_ping ? new Date(person.last_ping).toLocaleTimeString() : '—'}</span>
          </div>)}
          {people.length === 0 && <div className="px-5 py-12 text-center"><Users className="mx-auto mb-3 text-white/20"/><p className="text-sm text-white/50">{presence ? 'Aucun utilisateur actif pour le moment.' : 'Chargement des connexions…'}</p></div>}
        </div>
      </article>

      <article className="rounded-2xl border border-white/[.08] bg-[#11151b] p-5"><div className="mb-5 flex items-center justify-between"><div><h2 className="font-semibold">Les plus regardés</h2><p className="mt-1 text-xs text-white/40">Tous les formats confondus</p></div><Film className="text-violet-300" size={19}/></div>
        <div className="space-y-3">{(stats?.topTitles ?? []).map((title, index) => <div key={`${title.media_type}:${title.media_id}`} className="flex items-center gap-3 rounded-xl bg-white/[.03] p-3"><span className="w-5 text-xs text-white/30">{String(index + 1).padStart(2, '0')}</span>{title.poster_path ? <Image src={`https://image.tmdb.org/t/p/w92${title.poster_path}`} width={34} height={48} alt="" className="h-12 w-[34px] rounded object-cover" unoptimized/> : <div className="h-12 w-[34px] rounded bg-white/10"/>}<div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{title.title}</p><p className="mt-1 text-xs text-white/40">{title.viewer_count} spectateurs</p></div><span className="shrink-0 text-xs text-white/60">{formatWatchTime(title.total_minutes)}</span></div>)}{!stats && <div className="py-10 text-center text-sm text-white/40">Chargement des statistiques…</div>}{stats?.topTitles.length === 0 && <div className="py-10 text-center text-sm text-white/40">Aucune donnée de visionnage pour le moment.</div>}</div>
      </article>
    </section>
    {error === 'unavailable' && <p className="text-xs text-amber-300">Les statistiques ne sont pas à jour. Les données de présence continuent de se rafraîchir.</p>}
  </main>;
}
