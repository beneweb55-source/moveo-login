"use client";

import { useState, useEffect, useRef } from "react";
import InfiniteScroll from "react-infinite-scroll-component";
import { fetchDataFromApi } from "@/utils/api";
import ContentWrapper from "@/components/ContentWrapper";
import MovieCard from "@/components/MovieCard";
import { useLanguage } from "@/context/LanguageContext";
import { ChevronDown } from "lucide-react";
import { motion } from "motion/react";
import HeroBanner from "@/components/HeroBanner";
import SkeletonCard from "@/components/SkeletonCard";
import { sortItems, getUserWatchedIds, extractUserGenresFromItems, mixCatalog, sameIdSet } from "@/utils/sorting";

const sortOptions = [
  { value: "popularity.desc", label: "popularity" },
  { value: "vote_average.desc", label: "rating" },
  { value: "primary_release_date.desc", label: "releaseDate" },
];

const Films = () => {
  const [data, setData] = useState<any>(null);
  const [pageNum, setPageNum] = useState(1);
  const [loading, setLoading] = useState(false);
  const [initialLoadFailed, setInitialLoadFailed] = useState(false);
  const [initialLoadAttempt, setInitialLoadAttempt] = useState(0);
  const [sortBy, setSortBy] = useState<string>("popularity.desc");
  const [watchedIds, setWatchedIds] = useState<Set<string>>(new Set());
  const userGenresRef = useRef<Set<number>>(new Set());
  const [genres, setGenres] = useState<any[]>([]);
  const [genreLoadFailed, setGenreLoadFailed] = useState(false);
  const [selectedGenre, setSelectedGenre] = useState<string>("");
  const pageRef = useRef(1);
  // Pagination failure handling — see fetchNextPageData. Two guards, because a
  // rejected Promise.all used to leave the loader spinning AND leave pageRef
  // unadvanced, so InfiniteScroll re-fired `next` against the same failing page.
  const [loadMoreFailed, setLoadMoreFailed] = useState(false);
  const loadingMoreRef = useRef(false);
  const failedPageRef = useRef<number | null>(null);

  const { language, t } = useLanguage();

  useEffect(() => {
    const fetchGenres = async () => {
      try {
        setGenreLoadFailed(false);
        const langParam = language === 'fr' ? 'fr-FR' : 'en-US';
      const res = await fetchDataFromApi(`/genre/movie/list`, { language: langParam });
      if (!Array.isArray(res?.genres) || res.genres.length === 0) throw new Error("TMDB did not return genre options");
      setGenres(res.genres);
      } catch (error) {
        setGenreLoadFailed(true);
        console.error("[films] failed to load genre filters:", error);
      }
    };
    fetchGenres();
  }, [language]);

  useEffect(() => {
    // Store only a real change: sameIdSet keeps object identity, so an unchanged
    // (e.g. empty, logged-out) list does not re-run the initial-fetch effect below.
    getUserWatchedIds().then(ids => setWatchedIds(prev => (sameIdSet(prev, ids) ? prev : ids)));
  }, []);

  useEffect(() => {
    const fetchInitialData = () => {
      setLoading(true);
      setInitialLoadFailed(false);
      setData(null);
      pageRef.current = 1;
      setPageNum(1);
      // A new filter/sort selection is a fresh start: clear any give-up state
      // from a previous pagination failure, otherwise the new list paginates
      // no further than the old one did.
      setLoadMoreFailed(false);
      failedPageRef.current = null;

      const langParam = language === 'fr' ? 'fr-FR' : 'en-US';
      const now = new Date().toISOString().split('T')[0];

      const params: any = {
        language: langParam,
        sort_by: sortBy,
        with_genres: selectedGenre || undefined,
        "primary_release_date.lte": now,
        "vote_count.gte": 50,
      };

      if (sortBy === "vote_average.desc") {
        params["vote_count.gte"] = 200;
      }
      
      Promise.all([
        fetchDataFromApi(`/discover/movie`, { ...params, page: 1 }),
        fetchDataFromApi(`/discover/movie`, { ...params, page: 2 }),
        fetchDataFromApi(`/discover/movie`, { ...params, page: 3 })
      ]).then(([page1, page2, page3]) => {
        const combinedResults = [...(page1?.results || []), ...(page2?.results || []), ...(page3?.results || [])];
        const res = {
          ...page1,
          results: combinedResults,
          total_pages: page1?.total_pages || 1
        };

        const newGenres = extractUserGenresFromItems(res.results, watchedIds);
        newGenres.forEach(g => userGenresRef.current.add(g));

        if (res.results) {
            const sorted = sortItems(res.results, userGenresRef.current, { sortBy });
            res.results = sortBy === "popularity.desc" ? mixCatalog(sorted) : sorted;
        }

        setData(res);
        pageRef.current = 4;
        setPageNum(4);
      }).catch((error) => {
        // fetchDataFromApi re-throws (utils/api.ts:16), so any failed or hung TMDB
        // response rejects this promise. Without a handler the rejection was
        // unhandled AND setLoading(false) never ran, because it sat inside the
        // .then — so the page showed skeletons forever, with no error and no retry.
        console.error("[films] failed to load the initial catalogue:", error);
        setInitialLoadFailed(true);
      }).finally(() => {
        setLoading(false);
      });
    };

    fetchInitialData();
  }, [language, sortBy, watchedIds, selectedGenre, initialLoadAttempt]);

  const fetchNextPageData = () => {
    // Guard 1: one in-flight request at a time. InfiniteScroll can fire `next`
    // again before the first response lands, which double-appends a page.
    if (loadingMoreRef.current) return;
    // Guard 2: do not auto-retry a page that just failed. The page counter does
    // not advance on failure, so without this the scroll observer keeps calling
    // back into the same failing request for as long as the user sits at the
    // bottom — one transient TMDB failure became a retry storm.
    if (failedPageRef.current === pageRef.current) return;
    loadingMoreRef.current = true;

    const langParam = language === 'fr' ? 'fr-FR' : 'en-US';
    const now = new Date().toISOString().split('T')[0];

    const params: any = {
      language: langParam,
      sort_by: sortBy,
      with_genres: selectedGenre || undefined,
      "primary_release_date.lte": now,
      "vote_count.gte": 50,
    };

    if (sortBy === "vote_average.desc") {
      params["vote_count.gte"] = 200;
    }
    
    Promise.all([
      fetchDataFromApi(`/discover/movie`, { ...params, page: pageRef.current }),
      fetchDataFromApi(`/discover/movie`, { ...params, page: pageRef.current + 1 })
    ]).then(
      ([page1, page2]) => {
        const combinedResults = [...(page1?.results || []), ...(page2?.results || [])];
        const res = {
          ...page1,
          results: combinedResults
        };

        if (data?.results) {
          const newGenres = extractUserGenresFromItems(res.results, watchedIds);
          newGenres.forEach(g => userGenresRef.current.add(g));

          const sortedNewResults = sortItems(res.results, userGenresRef.current, { sortBy });
          const mixedNewResults = sortBy === "popularity.desc" ? mixCatalog(sortedNewResults) : sortedNewResults;

          setData({
            ...data,
            results: [...data.results, ...mixedNewResults],
          });
        } else {
          setData(res);
        }
        pageRef.current += 2;
        setPageNum(pageRef.current);
      }
    ).catch((error) => {
      // fetchDataFromApi re-throws (utils/api.ts:16), so any failed or hung TMDB
      // response rejects this promise. Without this handler the rejection was
      // unhandled, the loader skeleton never resolved, and — because pageRef did
      // not advance — the scroll observer kept re-firing `next` at the same
      // failing page. Stop the loader and offer a deliberate retry instead.
      console.error("[films] failed to load more of the catalogue:", error);
      failedPageRef.current = pageRef.current;
      setLoadMoreFailed(true);
    }).finally(() => {
      loadingMoreRef.current = false;
    });
  };

  // Clearing the failure lets fetchNextPageData try the same page again — this
  // is the only path that does, so a retry is always a deliberate user action.
  const retryNextPage = () => {
    failedPageRef.current = null;
    setLoadMoreFailed(false);
    fetchNextPageData();
  };

  return (
    <div className="moveo-catalog min-h-screen bg-[#0A0A0A]">
      <HeroBanner endpoint="/discover/movie" params={{ "vote_count.gte": 50 }} />
      <div className="moveo-catalog-content pt-10 pb-10">
        <ContentWrapper>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
          <h1 className="moveo-page-title text-3xl md:text-4xl font-bold text-white capitalize tracking-tight">
            {t.nav.movies}
          </h1>
          
          <div className="flex flex-wrap gap-4 w-full md:w-auto">
            {/* Genre Select */}
            <div className="relative group">
              <select
                aria-label={genreLoadFailed ? (language === "fr" ? "Genres indisponibles" : "Genres unavailable") : (language === "fr" ? "Filtrer par genre" : "Filter by genre")}
                disabled={genreLoadFailed}
                value={selectedGenre}
                onChange={(e) => setSelectedGenre(e.target.value)}
                className="appearance-none bg-zinc-900 text-white px-6 py-3 pr-12 rounded-xl border border-zinc-800 focus:border-[#E50914] focus:outline-none cursor-pointer hover:bg-zinc-800 transition-all duration-300 text-sm font-medium min-w-[160px] shadow-lg"
              >
                <option value="">{genreLoadFailed ? (language === "fr" ? "Genres indisponibles" : "Genres unavailable") : t.explore.allGenres}</option>
                {genres.map((genre) => (
                  <option key={genre.id} value={genre.id}>
                    {genre.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50 pointer-events-none group-hover:text-[#E50914] transition-colors" />
            </div>

            {/* Sort By Select */}
            <div className="relative group">
              <select
                aria-label={language === "fr" ? "Trier les résultats" : "Sort results"}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="appearance-none bg-zinc-900 text-white px-6 py-3 pr-12 rounded-xl border border-zinc-800 focus:border-[#E50914] focus:outline-none cursor-pointer hover:bg-zinc-800 transition-all duration-300 text-sm font-medium min-w-[160px] shadow-lg"
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t.explore.sortOptions[option.label as keyof typeof t.explore.sortOptions]}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50 pointer-events-none group-hover:text-[#E50914] transition-colors" />
            </div>
          </div>
        </div>

        <div className="moveo-catalog-summary mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <p className="text-sm text-white/55">{language === "fr" ? "Parcours le catalogue avec les genres et le tri." : "Browse films by genre or change the sort order."}</p>
            <p className="mt-1 text-xs font-medium tracking-wide text-white/65" aria-live="polite">
              {loading ? (language === "fr" ? "Chargement du catalogue…" : "Loading catalogue…") : initialLoadFailed ? (language === "fr" ? "Catalogue indisponible" : "Catalogue unavailable") : `${(data?.total_results ?? data?.results?.length ?? 0).toLocaleString(language === "fr" ? "fr-FR" : "en-US")} ${language === "fr" ? "titres" : "titles"}`}
            </p>
          </div>
          {selectedGenre && <button type="button" onClick={() => setSelectedGenre("")} className="rounded border border-white/15 px-3 py-2 text-xs font-semibold text-white/75 transition-colors hover:border-white/40 hover:text-white">{language === "fr" ? "Effacer le genre" : "Clear genre"} · {genres.find((genre: any) => String(genre.id) === selectedGenre)?.name}</button>}
        </div>
        {loading && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 md:gap-8">
            {[...Array(10)].map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        )}
        
        {!loading && (
          <>
            {initialLoadFailed ? (
              <div className="my-12 flex flex-col items-center gap-4 rounded-xl border border-red-400/25 bg-red-950/20 px-6 py-10 text-center" role="alert">
                <p className="max-w-xl text-white/80">{language === "fr" ? "Le catalogue n’a pas pu être chargé. Vérifie ta connexion ou la configuration du service, puis réessaie." : "The catalogue could not be loaded. Check the service connection or configuration, then try again."}</p>
                <button type="button" onClick={() => setInitialLoadAttempt((attempt) => attempt + 1)} className="min-h-11 rounded-md border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">{language === "fr" ? "Réessayer" : "Try again"}</button>
              </div>
            ) : data?.results?.length > 0 ? (
              <InfiniteScroll
                dataLength={data?.results?.length || 0}
                next={fetchNextPageData}
                // hasMore must also go false when a page failed, otherwise the
                // observer keeps calling `next` — the guards in fetchNextPageData
                // would each return early, but the loader skeleton would stay on
                // screen forever, which reads as "still loading" rather than
                // "stopped, retry available".
                hasMore={data && pageNum <= data.total_pages && data.total_pages > 0 && !loadMoreFailed}
                loader={
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 md:gap-8 mt-6 col-span-full w-full">
                    {[...Array(5)].map((_, i) => (
                      <SkeletonCard key={i} />
                    ))}
                  </div>
                }
                style={{ overflow: "visible" }}
                scrollThreshold={0.8}
              >
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 md:gap-8">
                  {data?.results?.map((item: any, index: number) => (
                    <motion.div
                      key={`${item.id}-${index}`}
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.6, delay: (index % 10) * 0.05, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full"
                    >
                      <MovieCard
                        data={item}
                        mediaType="movie"
                      />
                    </motion.div>
                  ))}
                </div>
                {/* Only reachable after fetchNextPageData actually failed, so this
                    is the one deliberate path that retries the same page. */}
                {loadMoreFailed && (
                  <div className="flex flex-col items-center gap-4 mt-12">
                    <p className="text-sm text-white/40 text-center">{t.explore.loadMoreFailed}</p>
                    <button
                      type="button"
                      onClick={retryNextPage}
                      className="rounded-xl border border-zinc-800 bg-zinc-900 px-6 py-3 text-sm font-medium text-white transition-all duration-300 hover:bg-zinc-800 hover:border-[#E50914]"
                    >
                      {t.explore.retry}
                    </button>
                  </div>
                )}
              </InfiniteScroll>
            ) : (
              <div className="flex flex-col items-center justify-center py-40 text-center">
                {/* Was a hardcoded French string, which stayed French in English
                    mode. /animes and /explore already use the translated one. */}
                <span className="text-xl text-white/40 font-medium">{t.explore.noResults}</span>
              </div>
            )}
          </>
        )}
        </ContentWrapper>
      </div>
    </div>
  );
};

export default Films;
