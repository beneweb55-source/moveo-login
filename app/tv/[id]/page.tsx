"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { fetchDataFromApi } from "@/utils/api";
import ContentWrapper from "@/components/ContentWrapper";
import PlayerSurface from "@/components/player/PlayerSurface";
import StartedEpisodes from "@/components/StartedEpisodes";
import ActionButtons from "@/components/ActionButtons";
import CastList from "@/components/CastList";
import BottomSheet from "@/components/BottomSheet";
import { Star, ArrowLeft, Calendar, Layers, Play, Info, ChevronDown, Tv, RefreshCw, X, Film, Loader2, Plus, Check } from "lucide-react";
import Image from "next/image";
import { motion, useScroll, useTransform, AnimatePresence } from "motion/react";
import Carousel from "@/components/Carousel";

import { useLanguage } from "@/context/LanguageContext";
import WatchTimer from "@/components/WatchTimer";
import { getWatchHistoryItem, saveWatchHistory } from "@/utils/historyManager";
import { chooseSlot, parseSlotQuery } from "@/lib/episodeSlot";
import { watchRecord } from "@/lib/watchRecord";

export default function TvDetails() {
  const { id } = useParams();
  const router = useRouter();
  const { language, t } = useLanguage();
  const langParam = language === "fr" ? "fr-FR" : "en-US";
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [playerKey, setPlayerKey] = useState(0);
  const playerRef = useRef<HTMLDivElement>(null);
  const [showTrailer, setShowTrailer] = useState(false);
  
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [selectedEpisode, setSelectedEpisode] = useState(1);
  const [episodesCount, setEpisodesCount] = useState(1);
  const [episodesData, setEpisodesData] = useState<any[]>([]);
  const [isEpisodeDropdownOpen, setIsEpisodeDropdownOpen] = useState(false);
  const [isSeasonDropdownOpen, setIsSeasonDropdownOpen] = useState(false);
  const episodeDropdownRef = useRef<HTMLDivElement>(null);
  const seasonDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (episodeDropdownRef.current && !episodeDropdownRef.current.contains(event.target as Node)) {
        setIsEpisodeDropdownOpen(false);
      }
      if (seasonDropdownRef.current && !seasonDropdownRef.current.contains(event.target as Node)) {
        setIsSeasonDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 500], [0, 200]);

  /**
   * The season/episode this page should open on, resolved ONCE per mount.
   *
   * Read here rather than during render on purpose. `window` does not exist on
   * the server, and the server renders this component too: reading storage or
   * the address bar while rendering would make the first client render disagree
   * with the markup that was sent, which is a hydration error, not a restore.
   *
   * `window.location.search` is used instead of `useSearchParams()` because the
   * value is only ever needed inside an effect, where the two are equivalent —
   * and `useSearchParams` would opt this route into a Suspense boundary it does
   * not have.
   */
  const requestedSlotRef = useRef<{ season: number; episode: number } | null>(null);
  /**
   * The slot the page actually OPENED on, after validation against the real
   * season list. A later season/episode that differs from this one was chosen
   * by the viewer; one that matches it was restored.
   */
  const restoredSlotRef = useRef<{ season: number; episode: number } | null>(null);

  useEffect(() => {
    const mediaId = String(id);

    // What the address bar asks for. Parsed by lib/episodeSlot.ts so the rule is
    // testable; a malformed link asks for nothing and the fallback below answers.
    const fromUrl = parseSlotQuery(window.location.search);
    if (fromUrl) {
      requestedSlotRef.current = fromUrl;
      return;
    }

    // No slot in the address bar. That is the case after a reload of a URL that
    // was never rewritten, or a visit from a bookmark — and it is exactly the
    // case §10 names, where the page used to restart at S1E1 and throw away a
    // 32-minute position. Fall back to wherever this device stopped.
    const stored = getWatchHistoryItem("tv", mediaId);
    if (typeof stored?.season === "number" && typeof stored.episode === "number") {
      requestedSlotRef.current = { season: stored.season, episode: stored.episode };
    }
  }, [id]);

  useEffect(() => {
    if (data?.name) {
      document.title = `${data.name} - Moveo`;
    } else {
      document.title = 'Moveo';
    }

    return () => {
      document.title = 'Moveo';
    };
  }, [data]);

  useEffect(() => {
    if (data?.name && selectedSeason !== undefined && selectedEpisode !== undefined) {
      document.title = `${data.name} S${selectedSeason}E${selectedEpisode} - Moveo`;
    }
  }, [data, selectedSeason, selectedEpisode]);

  useEffect(() => {
    const fetchDetails = async () => {
      setLoading(true);
      setLoadFailed(false);
      setData(null);
      try {
        const res = await fetchDataFromApi(`/tv/${id}`, { 
          language: langParam,
          append_to_response: "videos,credits,recommendations"
        });
        setData(res);

        // The slot the viewer asked for — by URL or by having been there before
        // — wins over the S1E1 default, but ONLY if that season exists on this
        // title, and every fallback in that sentence is lib/episodeSlot.ts,
        // where it is testable. This only wires the answer to state.
        const requested = requestedSlotRef.current;
        const chosen = chooseSlot(requested, res.seasons || []);

        if (chosen) {
          setSelectedSeason(chosen.season);
          // Only a REQUEST moves the episode. This effect re-runs when the
          // language changes, and on the season-1 fallback — no slot in the
          // address bar and none stored — writing 1 here would pull a viewer who
          // had navigated to a later episode back to the first one. A fallback
          // chooses the season; it does not choose the episode. The distinction
          // is reported by chooseSlot so it stays a tested rule.
          if (chosen.fromRequest) setSelectedEpisode(chosen.episode);
          // `?? 1` because this state drives `Array.from({length: episodesCount})`
          // for the episode list, so an `undefined` count renders as NO episodes
          // rather than as an unknown one. lib/episodeSlot.ts passes the declared
          // count through unchanged — absent means TMDB has not published it —
          // and 1 is both what this state already holds and what the real
          // episode list replaces as soon as it arrives.
          setEpisodesCount(chosen.episodeCount ?? 1);
          restoredSlotRef.current = { season: chosen.season, episode: chosen.episode };
        }
      } catch (error) {
        console.error("Error fetching details:", error);
        setLoadFailed(true);
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [id, langParam, loadAttempt]);

  const [isFetchingSeason, setIsFetchingSeason] = useState(false);

  useEffect(() => {
    if (!data || selectedSeason === undefined) return;

    /**
     * Set by the cleanup below, and the reason this is not a plain async call.
     *
     * Changing season starts a second request while the first is still in
     * flight, and a response cannot tell which season the viewer is looking at
     * by the time it lands. Whichever resolves last used to win: the abandoned
     * season's episode list was written under the new season's heading, its
     * count replaced the new season's, and the clamp below ran against a list
     * the viewer was not on — leaving the player pointed at an episode number
     * from a different season (audit finding R3-F3). Nothing about that failure
     * is visible in the UI, which is what makes it worth a flag.
     */
    let cancelled = false;

    const fetchSeasonDetails = async () => {
      setIsFetchingSeason(true);
      // Clear episodes data while fetching to prevent showing old episodes
      setEpisodesData([]);
      try {
        const res = await fetchDataFromApi(`/tv/${id}/season/${selectedSeason}`, { language: langParam });
        // Before any state is written, not after: a late response must be a
        // no-op, and a single early return is easier to keep correct than four
        // guarded setters.
        if (cancelled) return;
        if (res && res.episodes) {
          const sortedEpisodes = [...res.episodes].sort((a: any, b: any) => a.episode_number - b.episode_number);
          setEpisodesCount(sortedEpisodes.length);
          setEpisodesData(sortedEpisodes);
          // The real episode list is authoritative. TMDB's `episode_count` on
          // the season object is sometimes higher than the episodes it actually
          // returns, and a stored episode can outlive the season it belonged to.
          // Either way the player must not be pointed at an episode the season
          // does not contain. Written as an updater so this effect does not need
          // `selectedEpisode` in its dependencies — which would make it re-run,
          // and re-fetch, on every episode change.
          setSelectedEpisode((current) =>
            current > sortedEpisodes.length ? 1 : current,
          );
        }
      } catch (error) {
        if (cancelled) return;
        console.error("Error fetching season details:", error);
        const seasonInfo = data.seasons?.find((s: any) => s.season_number === selectedSeason);
        if (seasonInfo) {
          // `?? 1` for the same reason as in the details effect above: this is
          // the season request that FAILED, so the declared count is all there
          // is, and an absent one must not become an empty episode list.
          setEpisodesCount(seasonInfo.episode_count ?? 1);
          setEpisodesData([]);
        }
      } finally {
        // NOT cleared when cancelled: a newer request is in flight and owns this
        // flag. The cleanup and the next effect body run in the same synchronous
        // commit, so the newer request has already set it before this line could
        // run — clearing it here would hide the new season's spinner.
        if (!cancelled) setIsFetchingSeason(false);
      }
    };

    fetchSeasonDetails();

    return () => {
      cancelled = true;
    };
  }, [selectedSeason, id, data, langParam]);

  /**
   * Mirrors the selected slot into the address bar, and — when the viewer chose
   * it — into watch history.
   *
   * One effect for the nine places that can change the slot (both dropdowns,
   * both season lists, both episode grids, prev, next, and any added later),
   * rather than the same two lines copied into each. What defines "the viewer
   * chose it" is that it differs from the slot the page opened on, so no handler
   * has to remember to announce anything.
   *
   * `window.history.replaceState` and NOT `router.replace`: the router would
   * re-render the route, remount the player and interrupt playback — the defect
   * the viewer reported on a phone. replaceState changes the address bar and
   * nothing else, and it keeps `router.back()` meaning "the previous page",
   * which is what the back button in the hero promises.
   */
  useEffect(() => {
    if (!data?.name) return;

    const url = new URL(window.location.href);
    url.searchParams.set("s", String(selectedSeason));
    url.searchParams.set("e", String(selectedEpisode));
    window.history.replaceState(null, "", url.toString());

    // A slot the viewer did not choose is not written to history. Opening a
    // series page is not watching it, and recording the default would fill
    // Continue Watching with titles that were merely looked at — the same rule
    // §13 states for progress, applied to the slot.
    const restored = restoredSlotRef.current;
    if (
      restored &&
      restored.season === selectedSeason &&
      restored.episode === selectedEpisode
    ) {
      return;
    }

    try {
      // No `timestamp` and no `duration`: nothing has been measured for this
      // episode. The entry claims exactly what is known — which episode the
      // viewer is on — and the UI reads the absence as "no position to resume",
      // so the card offers "Regarder" rather than a "Reprendre" it cannot
      // honour. The current provider is carried over so switching episode does
      // not blank a badge the viewer has already seen.
      const existing = getWatchHistoryItem("tv", String(id));
      saveWatchHistory({
        id: String(id),
        type: "tv",
        title: data.name,
        poster_path: data.poster_path || "",
        season: selectedSeason,
        episode: selectedEpisode,
        provider: existing?.provider ?? "",
        last_watched: Date.now(),
      });
    } catch (error) {
      // The store is a convenience; a browser that refuses to write must not
      // break the page. The slot is still in the URL above.
      console.error("[tv] could not record the selected episode", error);
    }
  }, [selectedSeason, selectedEpisode, data, id]);

  const scrollToPlayer = () => {
    playerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  /**
   * THE VIEWER CHOSE TO WATCH THIS EPISODE — so the page records it.
   *
   * WHY THE EFFECT ABOVE WAS NOT ENOUGH. It writes only when the slot DIFFERS
   * from the one the page opened on, which is the right rule for a slot the
   * viewer did not choose — but it left the ordinary way to watch a series
   * unrecorded. Opening a show and pressing play on the episode in front of you
   * changes no slot, so nothing was written at all, and a viewer's own report on
   * 2026-09-23 was exactly that: one row in the whole history, a film and a
   * series both absent.
   *
   * WHY THIS MOMENT. Pressing Regarder is a deliberate act, and the entry it
   * writes claims only what that act establishes — "this is the episode you are
   * starting" — with no position, because none has been measured. The mount
   * still stays silent: an iframe `load`, a mounted player and a clock are not
   * playback evidence (§13). See lib/watchRecord.ts.
   */
  const handleWatch = () => {
    scrollToPlayer();
    try {
      const existing = getWatchHistoryItem("tv", String(id));
      const record = watchRecord({
        type: "tv",
        id,
        title: data?.name,
        posterPath: data?.poster_path,
        // Carried over so a later visit does not blank a badge the viewer has
        // already seen. An episode opened for the first time claims no provider.
        provider: existing?.provider,
        season: selectedSeason,
        episode: selectedEpisode,
        now: Date.now(),
      });
      // `announce` is what makes the entry appear: the lists on this page read
      // the local store through `lib/useWatchHistory.ts`, which re-reads on mount
      // and on `HISTORY_UPDATED_EVENT` and on nothing else. The player's own
      // writes stay silent on purpose (§14); this one is the viewer's deliberate
      // act and happens once per visit.
      if (record) saveWatchHistory(record, { announce: true });
    } catch (error) {
      // The store is a convenience: a browser that refuses to write must not
      // break the page, and the player below still scrolls into view.
      console.error("[tv] could not record the episode the viewer started", error);
    }
  };

  const handleHardRefresh = () => {
    setPlayerKey(prev => prev + 1);
  };

  if (loading) {
    return (
      <div className="moveo-route-loading"><span className="moveo-route-spinner" role="status" aria-label={language === "fr" ? "Chargement de la série" : "Loading series"} /></div>
    );
  }

  if (!data || data.error) {
    return (
      <section className="moveo-route-state moveo-detail-error" aria-labelledby="detail-load-title">
        <span className="moveo-route-state-icon"><Film aria-hidden="true" /></span>
        <p className="moveo-page-eyebrow">MOVEO <span aria-hidden="true">/</span> {language === "fr" ? "Fiche de la série" : "Series details"}</p>
        <h1 id="detail-load-title" className="mb-4 text-3xl font-bold sm:text-4xl">{loadFailed ? (language === "fr" ? "Impossible de charger ce titre" : "Could not load this title") : (language === "fr" ? "Contenu indisponible" : "Title unavailable")}</h1>
        <p role="alert" className="mb-8 max-w-xl text-white/65">{loadFailed ? (language === "fr" ? "La requête du catalogue a échoué. Vérifie la connexion ou la configuration du service, puis réessaie." : "The catalogue request failed. Check the service connection or configuration, then try again.") : (language === "fr" ? "Les informations de ce titre ne sont pas disponibles." : "Details for this title are not available.")}</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)} className="min-h-11 rounded-md bg-[#e50914] px-6 py-3 font-bold transition-colors hover:bg-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">{language === "fr" ? "Réessayer" : "Try again"}</button>
          <button type="button" onClick={() => router.push('/')} className="min-h-11 rounded-md border border-white/25 px-6 py-3 font-bold transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">{language === "fr" ? "Retour à l’accueil" : "Back to home"}</button>
        </div>
      </section>
    );
  }

  const backdropUrl = data?.backdrop_path ? `https://image.tmdb.org/t/p/original${data.backdrop_path}` : null;
    
  const posterUrl = data?.poster_path
    ? `https://image.tmdb.org/t/p/w500${data.poster_path}`
    : null;

  const releaseDate = data?.first_air_date;
  const year = releaseDate ? new Date(releaseDate).getFullYear() : "";
  const rating = typeof data?.vote_average === "number" && data.vote_average > 0 ? data.vote_average.toFixed(1) : null;
  const seasonsCount = data?.number_of_seasons || 0;

  const availableSeasons = [...(data?.seasons || [])].sort((a: any, b: any) => a.season_number - b.season_number);

  const cast = data?.credits?.cast?.slice(0, 10) || [];
  
  const videos = data?.videos?.results || [];
  const trailer = videos.find((v: any) => v.type === "Trailer" && v.site === "YouTube") 
    || videos.find((v: any) => v.type === "Teaser" && v.site === "YouTube");

  const recommendations = data?.recommendations?.results?.slice(0, 10) || [];

  const currentSeasonIndex = availableSeasons.findIndex((s: any) => s.season_number === selectedSeason);
  const hasPrev = selectedEpisode > 1 || currentSeasonIndex > 0;
  const hasNext = selectedEpisode < episodesCount || currentSeasonIndex < availableSeasons.length - 1;

  const handlePrev = () => {
    if (selectedEpisode > 1) {
      setSelectedEpisode(selectedEpisode - 1);
    } else if (currentSeasonIndex > 0) {
      const prevSeason = availableSeasons[currentSeasonIndex - 1];
      setSelectedSeason(prevSeason.season_number);
      setSelectedEpisode(prevSeason.episode_count);
    }
  };

  const handleNext = () => {
    if (selectedEpisode < episodesCount) {
      setSelectedEpisode(selectedEpisode + 1);
    } else if (currentSeasonIndex < availableSeasons.length - 1) {
      const nextSeason = availableSeasons[currentSeasonIndex + 1];
      setSelectedSeason(nextSeason.season_number);
      setSelectedEpisode(1);
    }
  };

  return (
    <div className="moveo-detail moveo-series-detail min-h-screen bg-black text-white font-sans selection:bg-[#e50914] selection:text-white pb-20 overflow-x-hidden">
      {/*
        Same reason as the movie page, plus the slot.

        WatchTimer is the only writer that always carries a `session_id`, so it
        is the one /api/watch-time can attribute for a viewer whose session it
        cannot verify — and it was mounted with `mediaType` and `mediaId` alone,
        so it posted `title: null` and the row it created could never be returned
        by the GET (measured: 107 of 108 rows title-less, all invisible).

        `season`/`episode` are passed for the case the effect above cannot cover:
        that write is the one that records the slot, and when it does not reach
        the server, the row this timer creates would carry a title and no episode
        — a series entry that cannot say which episode it is. They are safe to
        send because a minute count is not a position: /api/watch-time reads a
        numeric slot as a progression, and the shared guard then only ever lands
        it on a row that has none (a row holding a position for another slot
        wins, and a row holding one for this slot wins). Nothing here can move a
        stored position, which is the §1 rule.
      */}
      <WatchTimer
        mediaType="tv"
        mediaId={id as string}
        title={data?.name}
        posterPath={data?.poster_path}
        season={selectedSeason}
        episode={selectedEpisode}
      />
      {/* Navigation */}
      <motion.nav
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="absolute top-24 left-4 md:left-8 z-40"
      >
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 bg-black/50 hover:bg-[#e50914] text-white px-4 py-2 rounded-full backdrop-blur-md border border-white/10 transition-all duration-300 group shadow-lg"
        >
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          <span className="font-medium hidden sm:inline">{t.details.back}</span>
        </button>
      </motion.nav>

      {/* Hero Section */}
      <section className="moveo-detail-hero relative w-full min-h-[60vh] md:min-h-[70vh] xl:min-h-[85vh] flex items-start pt-20 pb-12 xl:items-start xl:pt-32 xl:pb-12">
        {/* Parallax Backdrop */}
        <div className="absolute inset-0 overflow-hidden">
            <motion.div style={{ y }} className="relative w-full h-[120%] -top-[10%]">
                {backdropUrl && <Image src={backdropUrl} alt={`${data?.name} backdrop`} fill sizes="100vw" className="object-cover opacity-45 blur-[1px]" priority referrerPolicy="no-referrer" />}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/50 to-transparent" />
            </motion.div>
        </div>

        <ContentWrapper>
            <div className="relative z-10 grid grid-cols-1 xl:grid-cols-[320px_1fr] gap-8 xl:gap-16 items-start mt-16 xl:mt-0 px-4 sm:px-0">
                {/* Poster - Hidden on mobile/tablet, visible on xl */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
                    className="moveo-detail-poster relative aspect-[2/3] w-[145px] sm:w-[190px] xl:w-full xl:max-w-[320px] mx-auto xl:mx-0 rounded-lg overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,.55)] border border-white/10 group"
                >
                     {posterUrl ? (
                        <Image
                            src={posterUrl}
                            alt={data?.name}
                            fill
                            className="object-cover transition-transform duration-1000 group-hover:scale-110"
                            referrerPolicy="no-referrer"
                        />
                    ) : (
                        <div className="w-full h-full bg-zinc-900 flex items-center justify-center">
                            <Film className="w-20 h-20 text-white/20" />
                        </div>
                    )}
                </motion.div>

                {/* Info */}
                <div className="flex flex-col gap-6 md:gap-10 min-w-0">
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 1, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    >
                        {/* Badges */}
                        <div className="flex flex-wrap items-center gap-3 md:gap-4 mb-6 md:mb-8">
                            {data?.status && (
                                <span className="px-4 py-1.5 md:px-6 md:py-2 text-[10px] md:text-xs font-black uppercase tracking-[0.2em] bg-[#e50914] text-white rounded-full shadow-2xl shadow-red-900/40">
                                    {data.status}
                                </span>
                            )}
                            {data?.genres?.map((g: any) => (
                                <span key={g.id} className="px-4 py-1.5 md:px-6 md:py-2 text-[10px] md:text-xs font-bold uppercase tracking-widest bg-white/5 backdrop-blur-2xl border border-white/10 rounded-full text-white/80">
                                    {g.name}
                                </span>
                            ))}
                        </div>

                        <h1 className="text-4xl md:text-5xl xl:text-7xl font-black tracking-tighter leading-[1.1] mb-6 md:mb-10 drop-shadow-2xl break-words">
                            {data?.name}
                        </h1>

                        {data?.tagline && (
                            <p className="text-lg md:text-xl xl:text-2xl text-white/50 italic font-serif mb-8 md:mb-12 leading-relaxed max-w-4xl">
                                &ldquo;{data.tagline}&rdquo;
                            </p>
                        )}

                        <div className="flex flex-wrap items-center gap-4 md:gap-8 text-xs md:text-sm xl:text-lg font-black text-white/60 mb-10 md:mb-16">
                            {rating && <div className="flex items-center gap-2 md:gap-3 bg-white/5 px-3 py-2 rounded-md border border-white/10"><Star className="w-4 h-4 text-[var(--moveo-gold)] fill-current" /><span className="text-white">{rating}</span></div>}
                            {year && <div className="flex items-center gap-2 md:gap-3"><Calendar className="w-4 h-4 text-[var(--moveo-accent)]" /><span className="tracking-wide">{year}</span></div>}
                            {data?.number_of_seasons && (
                                <div className="flex items-center gap-2 md:gap-3">
                                    <Layers className="w-4 h-4 md:w-5 md:h-5 text-[#e50914]" />
                                    <span className="tracking-widest capitalize">{data.number_of_seasons} {t.details.season}{data.number_of_seasons > 1 ? 's' : ''}</span>
                                </div>
                            )}
                        </div>

                        {/* Actions */}
                        <div className="flex flex-col sm:flex-row flex-wrap items-center gap-4 md:gap-6 mb-12 md:mb-20">
                            <button
                                onClick={handleWatch}
                                className="w-full sm:w-auto flex items-center justify-center gap-4 bg-[var(--accent)] text-white hover:bg-[var(--accent-deep)] shadow-[0_14px_40px_-14px_rgba(229,9,20,0.85)] px-8 py-3 md:py-4 rounded-full font-black transition-all duration-500 shadow-2xl hover:scale-105 active:scale-95 group cursor-pointer"
                            >
                                <Play className="w-5 h-5 fill-current" />
                                <span className="uppercase tracking-widest text-sm md:text-base">{t.details.watch}</span>
                            </button>

                            {trailer && (
                                <button
                                    onClick={() => setShowTrailer(true)}
                                    className="w-full sm:w-auto flex items-center justify-center gap-4 bg-transparent hover:bg-white/10 border-2 border-white/20 text-white px-8 py-3 md:py-4 rounded-full font-black transition-all duration-500 shadow-2xl hover:border-white hover:scale-105 active:scale-95 group"
                                >
                                    <Play className="w-5 h-5" />
                                    <span className="uppercase tracking-widest text-sm md:text-base">{t.details.watchTrailer}</span>
                                </button>
                            )}

                            <ActionButtons
                                id={id as string}
                                type="tv"
                                title={data?.name}
                                posterPath={data?.poster_path}
                            />
                        </div>

                        {/* Synopsis */}
                        {data?.overview && (
                            <div className="max-w-4xl mb-12 md:mb-16 xl:mb-20">
                                <h3 className="text-xl md:text-2xl font-black mb-4 md:mb-6 flex items-center gap-3 uppercase tracking-tighter">
                                    <span className="w-1 h-6 md:h-8 bg-[#e50914] rounded-full" />
                                    {t.details.synopsis}
                                </h3>
                                <p className="text-base md:text-lg xl:text-xl text-white/70 leading-relaxed font-medium">
                                    {data.overview}
                                </p>
                            </div>
                        )}

                        {/* Cast */}
                        <CastList cast={data?.credits?.cast || []} />

                    </motion.div>
                </div>
            </div>
        </ContentWrapper>
      </section>

      {/* Player Section */}
      <div ref={playerRef} className="moveo-player-section relative z-20 bg-[var(--ink)]">
        <ContentWrapper>
            <div className="py-20 border-t border-white/5 mt-10">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                    <div className="flex items-center gap-4">
                        <div className="w-1 h-8 bg-[#e50914] rounded-full" />
                        {/* Names the section, not a playback state — same
                            correction and the same measurement as the movie
                            page's heading. See lib/translations.ts. */}
                        <h2 className="text-3xl font-bold">{t.details.videoPlayer}</h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                        <button 
                            onClick={handleHardRefresh}
                            className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-full text-xs font-medium transition-all duration-300 border border-white/5 hover:border-white/20 group cursor-pointer"
                            title={t.details.reloadPlayer}
                        >
                            <RefreshCw className="w-3.5 h-3.5 group-hover:rotate-180 transition-transform duration-500" />
                            <span>{t.details.reload}</span>
                        </button>

                        {/* Selectors */}
                        <div className="flex flex-wrap gap-4">
                            {/* Season Selector */}
                            <div className="relative group" ref={seasonDropdownRef}>
                                <button
                                    onClick={() => {
                                        setIsSeasonDropdownOpen(!isSeasonDropdownOpen);
                                        setIsEpisodeDropdownOpen(false);
                                    }}
                                    className="flex items-center justify-between bg-[#1a1a1a] hover:bg-[#252525] border border-white/10 text-white pl-5 pr-4 py-3 rounded-xl outline-none cursor-pointer font-medium transition-all focus:border-[#e50914] min-w-[160px]"
                                >
                                    {/*
                                      Season 0 must read "Hors-série" here, exactly as the
                                      dropdown option that selected it does (below). It previously
                                      rendered a bare "Saison 0" while the option the user clicked
                                      was labelled "Hors-série" — two names for one choice, and the
                                      closed state was the one showing the less meaningful of them.
                                      This only became reachable once season 0 stopped being
                                      rewritten to season 1 in lib/providers.ts.
                                    */}
                                    <span>
                                      {selectedSeason === 0
                                        ? (t.details.specials || "Hors-série")
                                        : `${t.details.season} ${selectedSeason}`}
                                    </span>
                                    <ChevronDown className={`w-4 h-4 text-white/50 transition-transform ${isSeasonDropdownOpen ? 'rotate-180' : ''}`} />
                                </button>

                                {/* Desktop Season Dropdown */}
                                <AnimatePresence>
                                    {isSeasonDropdownOpen && (
                                        <motion.div 
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 10 }}
                                            className="hidden lg:block absolute left-0 top-full mt-2 w-full min-w-[160px] max-h-[60vh] overflow-y-auto bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl z-50 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-white/20"
                                        >
                                            {availableSeasons.map((season: any) => (
                                                <div
                                                    key={season.id}
                                                    onClick={() => {
                                                        setSelectedSeason(season.season_number);
                                                        setSelectedEpisode(1);
                                                        setIsSeasonDropdownOpen(false);
                                                    }}
                                                    className={`p-3 cursor-pointer transition-colors ${
                                                        selectedSeason === season.season_number 
                                                            ? 'bg-[#e50914]/20 border-l-2 border-[#e50914]' 
                                                            : 'hover:bg-white/5 border-l-2 border-transparent'
                                                    }`}
                                                >
                                                    <span className="text-sm font-medium">
                                                        {season.season_number === 0 ? (t.details.specials || "Hors-série") : `${t.details.season} ${season.season_number}`}
                                                    </span>
                                                </div>
                                            ))}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* Episode Selector */}
                            <div className="relative group" ref={episodeDropdownRef}>
                                <button
                                    onClick={() => {
                                        setIsEpisodeDropdownOpen(!isEpisodeDropdownOpen);
                                        setIsSeasonDropdownOpen(false);
                                    }}
                                    className="flex items-center justify-between bg-[#1a1a1a] hover:bg-[#252525] border border-white/10 text-white pl-5 pr-4 py-3 rounded-xl outline-none cursor-pointer font-medium transition-all focus:border-[#e50914] min-w-[160px] md:min-w-[200px]"
                                >
                                    <span>{t.details.episode} {selectedEpisode}</span>
                                    <ChevronDown className={`w-4 h-4 text-white/50 transition-transform ${isEpisodeDropdownOpen ? 'rotate-180' : ''}`} />
                                </button>

                                {/* Desktop Episode Dropdown */}
                                <AnimatePresence>
                                    {isEpisodeDropdownOpen && (
                                        <motion.div 
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 10 }}
                                            className="hidden lg:block absolute left-0 top-full mt-2 w-[400px] max-h-[60vh] overflow-y-auto bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl z-50 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-white/20"
                                        >
                                            {isFetchingSeason ? (
                                                <div className="flex justify-center p-4">
                                                    <Loader2 className="w-6 h-6 animate-spin text-white/50" />
                                                </div>
                                            ) : episodesData.length > 0 ? (
                                                episodesData.map((ep: any) => (
                                                    <div
                                                        key={ep.id}
                                                        onClick={() => {
                                                            setSelectedEpisode(ep.episode_number);
                                                            setIsEpisodeDropdownOpen(false);
                                                        }}
                                                        className={`flex gap-3 p-3 cursor-pointer transition-colors ${
                                                            selectedEpisode === ep.episode_number 
                                                                ? 'bg-[#e50914]/20 border-l-2 border-[#e50914]' 
                                                                : 'hover:bg-white/5 border-l-2 border-transparent'
                                                        }`}
                                                    >
                                                        <div className="relative w-24 h-16 flex-shrink-0 rounded-md overflow-hidden bg-zinc-800">
                                                            {ep.still_path ? (
                                                                <Image
                                                                    src={`https://image.tmdb.org/t/p/w300${ep.still_path}`}
                                                                    alt={ep.name}
                                                                    fill
                                                                    className="object-cover"
                                                                    referrerPolicy="no-referrer"
                                                                />
                                                            ) : (
                                                                <div className="w-full h-full flex items-center justify-center text-zinc-600">
                                                                    <Play className="w-6 h-6" />
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <h4 className="text-sm font-semibold text-white truncate">
                                                                {ep.episode_number}. {ep.name}
                                                            </h4>
                                                            <p className="text-xs text-zinc-400 line-clamp-2 mt-1">
                                                                {ep.overview || "Aucune description disponible."}
                                                            </p>
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                Array.from({ length: episodesCount }, (_, i) => i + 1).map((ep) => (
                                                    <div
                                                        key={ep}
                                                        onClick={() => {
                                                            setSelectedEpisode(ep);
                                                            setIsEpisodeDropdownOpen(false);
                                                        }}
                                                        className={`p-3 cursor-pointer transition-colors ${
                                                            selectedEpisode === ep 
                                                                ? 'bg-[#e50914]/20 border-l-2 border-[#e50914]' 
                                                                : 'hover:bg-white/5 border-l-2 border-transparent'
                                                        }`}
                                                    >
                                                        <span className="text-sm font-medium">{t.details.episode} {ep}</span>
                                                    </div>
                                                ))
                                            )}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>

                        {/* Mobile Bottom Sheets */}
                        <BottomSheet
                            isOpen={isSeasonDropdownOpen}
                            onClose={() => setIsSeasonDropdownOpen(false)}
                            title={`${t.details.season}s`}
                        >
                            <div className="flex flex-col gap-2">
                                {availableSeasons.map((season: any) => (
                                    <button
                                        key={season.id}
                                        onClick={() => {
                                            setSelectedSeason(season.season_number);
                                            setSelectedEpisode(1);
                                            setIsSeasonDropdownOpen(false);
                                        }}
                                        className={`w-full p-4 rounded-xl text-left transition-all ${
                                            selectedSeason === season.season_number 
                                                ? 'bg-[#e50914]/20 border border-[#e50914]/50 text-white' 
                                                : 'bg-white/5 border border-transparent text-white/60 hover:bg-white/10'
                                        }`}
                                    >
                                        <span className="text-base font-bold">
                                            {season.season_number === 0 ? (t.details.specials || "Hors-série") : `${t.details.season} ${season.season_number}`}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </BottomSheet>

                        <BottomSheet
                            isOpen={isEpisodeDropdownOpen}
                            onClose={() => setIsEpisodeDropdownOpen(false)}
                            title={`${t.details.episode}s`}
                        >
                            <div className="flex flex-col gap-3">
                                {isFetchingSeason ? (
                                    <div className="flex justify-center p-4">
                                        <Loader2 className="w-6 h-6 animate-spin text-white/50" />
                                    </div>
                                ) : episodesData.length > 0 ? (
                                    episodesData.map((ep: any) => (
                                        <button
                                            key={ep.id}
                                            onClick={() => {
                                                setSelectedEpisode(ep.episode_number);
                                                setIsEpisodeDropdownOpen(false);
                                            }}
                                            className={`flex gap-4 p-3 rounded-xl text-left transition-all ${
                                                selectedEpisode === ep.episode_number 
                                                    ? 'bg-[#e50914]/20 border border-[#e50914]/50' 
                                                    : 'bg-white/5 border border-transparent hover:bg-white/10'
                                            }`}
                                        >
                                            <div className="relative w-28 h-16 flex-shrink-0 rounded-lg overflow-hidden bg-zinc-800">
                                                {ep.still_path ? (
                                                    <Image
                                                        src={`https://image.tmdb.org/t/p/w300${ep.still_path}`}
                                                        alt={ep.name}
                                                        fill
                                                        className="object-cover"
                                                        referrerPolicy="no-referrer"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-zinc-600">
                                                        <Play className="w-6 h-6" />
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0 flex flex-col justify-center">
                                                <h4 className="text-sm font-bold text-white truncate">
                                                    {ep.episode_number}. {ep.name}
                                                </h4>
                                                <p className="text-xs text-zinc-400 line-clamp-2 mt-1">
                                                    {ep.overview || "Aucune description disponible."}
                                                </p>
                                            </div>
                                        </button>
                                    ))
                                ) : (
                                    Array.from({ length: episodesCount }, (_, i) => i + 1).map((ep) => (
                                        <button
                                            key={ep}
                                            onClick={() => {
                                                setSelectedEpisode(ep);
                                                setIsEpisodeDropdownOpen(false);
                                            }}
                                            className={`w-full p-4 rounded-xl text-left transition-all ${
                                                selectedEpisode === ep 
                                                    ? 'bg-[#e50914]/20 border border-[#e50914]/50 text-white' 
                                                    : 'bg-white/5 border border-transparent text-white/60 hover:bg-white/10'
                                            }`}
                                        >
                                            <span className="text-base font-bold">{t.details.episode} {ep}</span>
                                        </button>
                                    ))
                                )}
                            </div>
                        </BottomSheet>
                    </div>
                </div>

                {/* The other episodes of THIS series the viewer has started
                    (§18). It sits above the player rather than below it because
                    it is a way to CHOOSE what to watch next, not a summary of
                    what was just watched. It reads the per-slot store in
                    localStorage and, for a signed-in viewer, the per-slot rows
                    on the server — and it renders nothing at all until it has
                    something true to show. */}
                <StartedEpisodes
                    id={id as string}
                    season={selectedSeason}
                    episode={selectedEpisode}
                />

                <div className="bg-[#141414] rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
                    <PlayerSurface 
                        key={playerKey}
                        id={id as string} 
                        type="tv" 
                        season={selectedSeason} 
                        episode={selectedEpisode}
                        title={data?.name}
                        originalTitle={data?.original_name}
                        /* TMDB's original language, which is what tells the player
                           this is a Korean drama or an anime rather than a Western
                           series. The player picks a different first source for
                           each, on measured grounds — see lib/playerStrategy.ts.
                           Combined with `season === 0` in the player, this also
                           selects the specials-aware order. */
                        originalLanguage={data?.original_language}
                        year={year ? String(year) : undefined}
                        genres={data?.genres}
                        posterPath={data?.poster_path}
                        hasNext={hasNext}
                        hasPrev={hasPrev}
                        onNext={handleNext}
                        onPrev={handlePrev}
                    />
                </div>
            </div>
        </ContentWrapper>
      </div>

      {/* Recommendations Section */}
      {recommendations.length > 0 && (
        <div className="relative z-20 bg-[var(--ink)] pb-10">
          <ContentWrapper>
            <Carousel 
              data={recommendations} 
              loading={false} 
              endpoint="tv" 
              title={t.home.youMightLike || "You might also like"} 
            />
          </ContentWrapper>
        </div>
      )}

      {/* Trailer Modal */}
      {/* Trailer Modal */}
      <AnimatePresence>
        {showTrailer && trailer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4"
            onClick={() => setShowTrailer(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-5xl aspect-video bg-black rounded-xl overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button 
                onClick={() => setShowTrailer(false)}
                className="absolute top-4 right-4 z-10 p-2 bg-black/50 hover:bg-[#e50914] text-white rounded-full transition-colors duration-300"
              >
                <X className="w-6 h-6" />
              </button>
              <iframe
                src={`https://www.youtube.com/embed/${trailer.key}?autoplay=1`}
                title="Trailer"
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
