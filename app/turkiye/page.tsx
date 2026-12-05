"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Search, SlidersHorizontal, Star, ChevronDown, Film, Tv, Loader2, ArrowRight, Clapperboard } from "lucide-react";
import { fetchDataFromApi } from "@/utils/api";
import ContentWrapper from "@/components/ContentWrapper";
import MovieCard from "@/components/MovieCard";
import { useLanguage } from "@/context/LanguageContext";

type Kind = "movie" | "tv";
type TurkishTitle = Record<string, any>;
const SORTS = [
  { value: "popularity.desc", label: "Populaires" },
  { value: "vote_average.desc", label: "Mieux notés" },
  { value: "primary_release_date.desc", label: "Plus récents" },
];
const IMAGE = "https://image.tmdb.org/t/p/";
const dedupe = (items: TurkishTitle[]) => [...new Map(items.filter(x => x?.id).map(x => [String(x.id), x])).values()];

export default function TurkiyePage() {
  const { language } = useLanguage();
  const [kind, setKind] = useState<Kind>("tv");
  const [sort, setSort] = useState(SORTS[0].value);
  const [genre, setGenre] = useState("");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [items, setItems] = useState<TurkishTitle[]>([]);
  const [genres, setGenres] = useState<{id: number; name: string}[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const langParam = language === "fr" ? "fr-FR" : "en-US";

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let active = true;
    fetchDataFromApi(`/genre/${kind}/list`, { language: langParam })
      .then(data => { if (active) setGenres(data?.genres ?? []); })
      .catch(() => { if (active) setGenres([]); });
    return () => { active = false; };
  }, [kind, langParam]);

  const load = useCallback(async (nextPage: number, append: boolean) => {
    setLoading(true); setError(false);
    try {
      let result: TurkishTitle[] = [];
      let pages = 1;
      if (debouncedQuery) {
        // TMDB multi-search indexes localized/original/alternative titles. Keep only
        // actual Turkish-origin records; translation availability is not origin.
        const data = await fetchDataFromApi("/search/multi", { query: debouncedQuery, language: langParam, page: nextPage, include_adult: false });
        result = (data?.results ?? []).filter((x: TurkishTitle) =>
          (x.media_type === "movie" || x.media_type === "tv") &&
          (x.original_language === "tr" || x.origin_country?.includes("TR")) &&
          (kind === "movie" ? x.media_type === "movie" : x.media_type === "tv")
        );
        pages = data?.total_pages ?? 1;
      } else {
        const now = new Date().toISOString().slice(0, 10);
        const dateKey = kind === "movie" ? "primary_release_date.lte" : "first_air_date.lte";
        const effectiveSort = sort === "primary_release_date.desc" || sort === "first_air_date.desc" ? (kind === "movie" ? "primary_release_date.desc" : "first_air_date.desc") : sort;
        const params = { language: langParam, sort_by: effectiveSort, page: nextPage, with_genres: genre || undefined, "vote_count.gte": sort === "vote_average.desc" ? 50 : 5, [dateKey]: now };
        const [byLanguage, byCountry] = await Promise.all([
          fetchDataFromApi(`/discover/${kind}`, { ...params, with_original_language: "tr" }),
          fetchDataFromApi(`/discover/${kind}`, { ...params, with_origin_country: "TR" }),
        ]);
        result = dedupe([...(byLanguage?.results ?? []), ...(byCountry?.results ?? [])]);
        pages = Math.max(byLanguage?.total_pages ?? 1, byCountry?.total_pages ?? 1);
      }
      setItems(prev => append ? dedupe([...prev, ...result]) : result);
      setTotalPages(pages); setPage(nextPage);
    } catch (e) {
      console.error("[turkiye] TMDB catalogue request failed", e);
      setError(true);
      if (!append) setItems([]);
    } finally { setLoading(false); }
  }, [kind, sort, genre, debouncedQuery, langParam]);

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
            <p className="mt-4 max-w-xl text-sm leading-6 text-white/65 sm:text-base">Explorez films et séries produits en Turquie, avec les métadonnées officielles TMDB et une recherche dans leurs titres localisés.</p>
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
            <label className="flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3"><span className="text-xs text-white/45">Genre</span><select value={genre} onChange={e => setGenre(e.target.value)} className="max-w-40 bg-transparent text-sm outline-none"><option className="bg-[#151515]" value="">Tous</option>{genres.map(g => <option className="bg-[#151515]" key={g.id} value={g.id}>{g.name}</option>)}</select><ChevronDown size={13} className="text-white/40"/></label>
          </div>
        </div>

        <div className="mt-8 flex items-end justify-between gap-4">
          <div><p className="text-[10px] font-bold uppercase tracking-[.23em] text-red-200/70">Catalogue TMDB · Origine Turquie</p><h2 className="mt-1 text-2xl font-bold sm:text-3xl">{query ? `Résultats pour « ${query} »` : title}</h2></div>
          <span className="text-xs text-white/40">{displayed.length} titre{displayed.length === 1 ? "" : "s"} affiché{displayed.length === 1 ? "" : "s"}</span>
        </div>
        {error && <div className="mt-8 rounded-2xl border border-rose-300/15 bg-rose-400/5 p-5 text-sm text-rose-100">Le catalogue TMDB n’a pas pu être chargé. <button onClick={() => void load(1, false)} className="ml-2 underline">Réessayer</button></div>}
        {loading && displayed.length === 0 && <div className="flex min-h-64 items-center justify-center text-white/55"><Loader2 className="mr-2 animate-spin"/>Chargement du catalogue turc…</div>}
        {!loading && !error && displayed.length === 0 && <div className="py-20 text-center text-white/50">Aucun résultat. Essayez un autre titre ou filtre.</div>}
        {displayed.length > 0 && <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-5 xl:grid-cols-6">{displayed.map(item => {
          const mediaType = item.media_type || kind;
          return <div key={`${mediaType}-${item.id}`} className="min-w-0"><MovieCard data={{...item, media_type: mediaType}}/><p className="-mt-2 truncate px-1 text-[11px] text-white/40" title={item.original_title || item.original_name}>Original : {item.original_title || item.original_name || "—"}</p></div>;
        })}</div>}
        {page < totalPages && <div className="mt-12 flex justify-center"><button disabled={loading} onClick={() => void load(page + 1, true)} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[.05] px-6 py-3 text-sm font-semibold transition hover:border-white/30 hover:bg-white/10 disabled:opacity-50">{loading ? <Loader2 size={16} className="animate-spin"/> : <ArrowRight size={16}/>} Charger plus</button></div>}
        <p className="mt-12 border-t border-white/10 pt-5 text-xs leading-5 text-white/35">Les résultats sont identifiés par langue originale turque ou pays d’origine Turquie (TMDB). Les badges de sous-titres ne sont pas affichés dans ce catalogue tant qu’une disponibilité par titre/épisode n’est pas vérifiée.</p>
      </ContentWrapper>
    </main>
  );
}
