"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Search, SlidersHorizontal, Star, ChevronDown, Film, Tv, Loader2, ArrowRight, Clapperboard } from "lucide-react";
import ContentWrapper from "@/components/ContentWrapper";
import MovieCard from "@/components/MovieCard";

type Kind = "movie" | "tv";
type TurkishTitle = Record<string, any>;
const SORTS = [
  { value: "popularity.desc", label: "Populaires" },
  { value: "vote_average.desc", label: "Mieux notés" },
  { value: "primary_release_date.desc", label: "Plus récents" },
];
const IMAGE = "https://image.tmdb.org/t/p/";

export default function TurkiyePage() {
  const [kind, setKind] = useState<Kind>("tv");
  const [sort, setSort] = useState(SORTS[0].value);
  const [subtitleLanguage, setSubtitleLanguage] = useState<"all" | "fr" | "ar" | "en">("all");
  const [genre, setGenre] = useState("");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [items, setItems] = useState<TurkishTitle[]>([]);
  const [genres, setGenres] = useState<{id: number; name: string}[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [diagnostics, setDiagnostics] = useState<{catalogRows: number; eligibleTitles: number; eligibleMovies: number; eligibleSeries: number; ingestedProviders: number} | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const load = useCallback(async (nextPage: number, append: boolean) => {
    setLoading(true); setError(false);
    try {
      const params = new URLSearchParams({type: kind, page: String(nextPage), sort: sort === "vote_average.desc" ? "rating" : sort.includes("date") ? "newest" : "popular"});
      if (debouncedQuery) params.set("q", debouncedQuery);
      if (genre) params.set("genre", genre);
      if (subtitleLanguage !== "all") params.set("lang", subtitleLanguage);
      const response = await fetch(`/api/turkish-catalog?${params}`);
      if (!response.ok) throw new Error(`catalogue HTTP ${response.status}`);
      const data = await response.json();
      const result = (data.results ?? []).map((record: TurkishTitle) => ({
        ...record,
        id: record.offers?.find((offer: TurkishTitle) => offer.tmdbId)?.tmdbId ?? `${record.offers?.[0]?.providerId}:${record.offers?.[0]?.providerTitleId}`,
        media_type: record.type,
        original_title: record.originalTitle,
        original_name: record.originalTitle,
        release_date: record.releaseDate,
        first_air_date: record.releaseDate,
        poster_path: record.posterPath,
        backdrop_path: record.backdropPath,
        vote_average: record.voteAverage,
      }));
      setItems(prev => append ? [...prev, ...result] : result);
      setTotalPages(data.totalPages ?? 1); setPage(nextPage);
      setDiagnostics(data.diagnostics ?? null);
      const genreNames = [...new Set<string>((data.results ?? []).flatMap((record: TurkishTitle) => (record.genres ?? []).filter((name: unknown): name is string => typeof name === "string")))].map((name, id) => ({id: id + 1, name}));
      setGenres(genreNames);
    } catch (e) {
      console.error("[turkiye] provider catalogue request failed", e);
      setError(true);
      if (!append) setItems([]);
    } finally { setLoading(false); }
  }, [kind, sort, genre, debouncedQuery, subtitleLanguage]);

  useEffect(() => { void load(1, false); }, [load]);
  const featured = items[0];
  const displayed = useMemo(() => items.filter(item => item.poster_path), [items]);
  const title = kind === "movie" ? "Films turcs" : "Séries turques";
  const formatDate = (item: TurkishTitle) => (item.release_date || item.first_air_date || "").slice(0, 4);

  return (
    <main className="min-h-screen bg-[#08090c] pb-24 text-white">
      <section className="relative isolate min-h-[370px] overflow-hidden border-b border-white/10 sm:min-h-[470px]">
        {featured?.backdrop_path && <Image src={`${IMAGE}original${featured.backdrop_path}`} alt="" fill priority sizes="100vw" className="-z-20 object-cover opacity-35" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#08090c] via-[#08090c]/85 to-[#08090c]/25" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#08090c] via-transparent to-black/15" />
        <ContentWrapper>
          <div className="flex min-h-[370px] flex-col justify-end pb-10 pt-28 sm:min-h-[470px] sm:pb-14">
            <div className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-red-300/20 bg-red-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.24em] text-red-100"><Clapperboard size={14}/> MOVEO · TURQUIE</div>
            <h1 className="max-w-3xl text-4xl font-black tracking-tight sm:text-6xl">Le cinéma turc,<br/><span className="bg-gradient-to-r from-rose-200 via-white to-amber-100 bg-clip-text text-transparent">à découvrir.</span></h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-white/65 sm:text-base">Explorez les titres référencés par des agrégateurs turcs dont l’intégration, les droits et les sous-titres sont vérifiés.</p>
            {featured && <div className="mt-5 flex items-center gap-3 text-sm text-white/75"><Star size={15} className="fill-amber-300 text-amber-300"/>{featured.vote_average?.toFixed?.(1) ?? "—"}<span>·</span>{formatDate(featured)}<span>·</span>{featured.original_title || featured.original_name}</div>}
          </div>
        </ContentWrapper>
      </section>

      <ContentWrapper>
        <div className="-mt-1 flex flex-col gap-5 border-b border-white/10 py-7 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex gap-2 rounded-2xl border border-white/10 bg-white/[.03] p-1">
              {(["tv", "movie"] as Kind[]).map(value => <button key={value} onClick={() => { setKind(value); setGenre(""); setQuery(""); setSort(current => current === "primary_release_date.desc" || current === "first_air_date.desc" ? (value === "movie" ? "primary_release_date.desc" : "first_air_date.desc") : current); }} className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${kind === value ? "bg-white text-black shadow" : "text-white/60 hover:text-white"}`}>{value === "tv" ? <Tv size={16}/> : <Film size={16}/>} {value === "tv" ? "Séries turques" : "Films turcs"}</button>)}
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="flex h-11 min-w-0 items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 sm:w-72"><Search size={16} className="shrink-0 text-white/40"/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Rechercher un titre turc, FR, EN…" className="w-full bg-transparent text-sm outline-none placeholder:text-white/35" /></label>
            <label className="flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3"><SlidersHorizontal size={15} className="text-white/45"/><select value={sort} onChange={e => setSort(e.target.value)} className="bg-transparent text-sm outline-none"><option className="bg-[#151515]" value="popularity.desc">Populaires</option><option className="bg-[#151515]" value="vote_average.desc">Mieux notés</option><option className="bg-[#151515]" value={kind === "movie" ? "primary_release_date.desc" : "first_air_date.desc"}>Plus récents</option></select></label>
            <label className="flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3"><span className="text-xs text-white/45">Genre</span><select value={genre} onChange={e => setGenre(e.target.value)} className="max-w-40 bg-transparent text-sm outline-none"><option className="bg-[#151515]" value="">Tous</option>{genres.map(g => <option className="bg-[#151515]" key={g.id} value={g.name}>{g.name}</option>)}</select><ChevronDown size={13} className="text-white/40"/></label>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-b border-white/10 py-4" role="group" aria-label="Filtrer par sous-titres">
          <span className="mr-1 text-xs text-white/45">Sous-titres :</span>
          {([{id: "all", label: "Tous les contenus disponibles"}, {id: "fr", label: "Français"}, {id: "ar", label: "العربية"}, {id: "en", label: "English"}] as const).map(option => <button key={option.id} type="button" aria-pressed={subtitleLanguage === option.id} onClick={() => setSubtitleLanguage(option.id)} className={`min-h-10 rounded-full border px-3 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${subtitleLanguage === option.id ? "border-rose-200/50 bg-rose-200/10 text-rose-50" : "border-white/10 bg-white/[.025] text-white/55 hover:text-white"}`}>{option.label}</button>)}
        </div>

        <div className="mt-8 flex items-end justify-between gap-4">
          <div><p className="text-[10px] font-bold uppercase tracking-[.23em] text-red-200/70">Catalogue fournisseurs · preuves vérifiées</p><h2 className="mt-1 text-2xl font-bold sm:text-3xl">{query ? `Résultats pour « ${query} »` : title}</h2></div>
          <span className="text-xs text-white/40">{displayed.length} titre{displayed.length === 1 ? "" : "s"} affiché{displayed.length === 1 ? "" : "s"}</span>
        </div>
        {error && <div className="mt-8 rounded-2xl border border-rose-300/15 bg-rose-400/5 p-5 text-sm text-rose-100">Le catalogue vérifié n’a pas pu être chargé. <button onClick={() => void load(1, false)} className="ml-2 underline">Réessayer</button></div>}
        {loading && displayed.length === 0 && <div className="flex min-h-64 items-center justify-center text-white/55"><Loader2 className="mr-2 animate-spin"/>Chargement du catalogue vérifié…</div>}
        {!loading && !error && displayed.length === 0 && <div className="mt-8 rounded-2xl border border-amber-200/15 bg-amber-200/[.04] p-6 text-center text-white/65"><p className="font-semibold text-white">{items.length ? "Aucun résultat avec cette sélection." : "Le catalogue vérifié ne contient actuellement aucun titre."}</p><p className="mx-auto mt-2 max-w-2xl text-sm leading-6">{items.length ? "Aucun titre ne correspond à la recherche ou aux filtres actifs." : diagnostics?.eligibleTitles === 0 ? `La requête a réussi : ${diagnostics.catalogRows} fiche(s) catalogue intégrée(s), mais ${diagnostics.eligibleTitles} titre(s) satisfont les critères de droits, d’intégration et de sous-titres confirmés. ${diagnostics.ingestedProviders} fournisseur(s) intégré(s).` : "La requête a réussi, mais aucun titre affichable ne possède les métadonnées d’affiche requises."}</p><p className="mt-2 text-xs text-white/40">Ce n’est pas une erreur de chargement. Les contenus sans preuve vérifiée ne sont pas affichés.</p></div>}
        {displayed.length > 0 && <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-5 xl:grid-cols-6">{displayed.map(item => {
          const mediaType = item.media_type || kind;
          const languageLabel = (code: string) => ({fr: "FR", ar: "AR", en: "EN"}[code] ?? code.toUpperCase());
          return <div key={`${mediaType}-${item.id}`} className="min-w-0"><MovieCard data={{...item, media_type: mediaType}}/><p className="-mt-2 truncate px-1 text-[11px] text-white/40" title={item.original_title || item.original_name}>Original : {item.original_title || item.original_name || "—"}</p>
            <div className="mt-2 space-y-1 px-1" aria-label="Sous-titres confirmés">
              {mediaType === "movie" ? <div className="flex flex-wrap gap-1">{(item.subtitleLanguages ?? []).map((code: string) => <span key={code} className="rounded border border-white/10 px-1.5 py-0.5 text-[9px] font-semibold text-white/70">{languageLabel(code)}</span>)}</div> : <>
                {(item.episodeSubtitles ?? []).slice(0, 3).map((episode: {providerId: string; episodeId: string; languages: string[]}) => <div key={`${episode.providerId}:${episode.episodeId}`} className="flex items-center justify-between gap-1 text-[9px] text-white/50"><span className="truncate" title={`${episode.providerId} · ${episode.episodeId}`}>{episode.providerId} · {episode.episodeId}</span><span className="flex shrink-0 gap-1">{episode.languages.map(code => <span key={code} className="rounded border border-white/10 px-1 py-0.5 text-white/70">{languageLabel(code)}</span>)}</span></div>)}
                {(item.episodeSubtitles?.length ?? 0) > 3 && <p className="text-[9px] text-white/35">+{item.episodeSubtitles.length - 3} épisodes vérifiés</p>}
              </>}
            </div>
          </div>;
        })}</div>}
        {page < totalPages && <div className="mt-12 flex justify-center"><button disabled={loading} onClick={() => void load(page + 1, true)} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[.05] px-6 py-3 text-sm font-semibold transition hover:border-white/30 hover:bg-white/10 disabled:opacity-50">{loading ? <Loader2 size={16} className="animate-spin"/> : <ArrowRight size={16}/>} Charger plus</button></div>}
        <p className="mt-12 border-t border-white/10 pt-5 text-xs leading-5 text-white/35">Seuls les titres appuyés par une intégration autorisée et des preuves vérifiées par titre/épisode peuvent apparaître. TMDB ne sert qu’à enrichir ces entrées; aucun fournisseur ne satisfait actuellement tous les critères.</p>
      </ContentWrapper>
    </main>
  );
}
