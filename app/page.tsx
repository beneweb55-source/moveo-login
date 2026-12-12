"use client";

import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import HeroBanner from "@/components/HeroBanner";
import Carousel from "@/components/Carousel";
import CTA from "@/components/CTA";
import HistorySection from "@/components/HistorySection";
import DiscoveryRail from "@/components/DiscoveryRail";
import EditorialSelection from "@/components/home/EditorialSelection";
import TopTen from "@/components/home/TopTen";
import UniversMosaic from "@/components/home/UniversMosaic";
import SeasonalNoel from "@/components/home/SeasonalNoel";
import ChristmasRail from "@/components/home/ChristmasRail";
import DecemberClub from "@/components/home/DecemberClub";
import { fetchDataFromApi } from "@/utils/api";
import { getApiConfiguration, getGenres } from "@/store/homeSlice";
import { useLanguage } from "@/context/LanguageContext";
import { useMoveoCore } from "@/hooks/useMoveoCore";

import { sortItems, getUserWatchedIds, extractUserGenresFromItems, mixCatalog } from "@/utils/sorting";

/**
 * ACCUEIL — composition « LE PROGRAMME ».
 *
 * Rythme : hero (plan image) → bande programme → salle de projection
 * (sélection éditoriale) → rayons indexés → Top 10 → mosaïque
 * univers & sagas → rayons de niche → module saisonnier → invitation.
 * Chaque section a une composition propre et des données réelles ;
 * les sections éditoriales se masquent quand TMDB n'a rien renvoyé.
 */
export default function Home() {
  const dispatch = useDispatch();
  const [trending, setTrending] = useState<any[]>([]);
  const [topFrance, setTopFrance] = useState<any[]>([]);
  const [popularMovies, setPopularMovies] = useState<any[]>([]);
  const [topRatedTv, setTopRatedTv] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [homeError, setHomeError] = useState(false);
  const [reloadSeed, setReloadSeed] = useState(0);
  const { language, t } = useLanguage();
  const profile = useMoveoCore();
  const [customHero, setCustomHero] = useState<any>(null);
  const [pinnedSections, setPinnedSections] = useState<any[]>([]);
  const [sectionData, setSectionData] = useState<Record<string | number, any[]>>({});

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        // /api/settings, not /api/admin/content. Both read content_settings, but
        // the admin route is guarded by checkAdminAccess('access_admin_panel'),
        // so it answered 401 to every visitor without that permission and
        // `res.ok` was false: the hero an admin saved never reached the
        // storefront at all, making the "edit the hero" feature write-only.
        // /api/settings is the public reader for the same table, restricted to
        // the keys the storefront needs.
        const res = await fetch('/api/settings');
        if (res.ok) {
          const data = await res.json();
          if (data.hero_movie) {
            try {
              setCustomHero(typeof data.hero_movie === 'string' ? JSON.parse(data.hero_movie) : data.hero_movie);
            } catch (e) {
              setCustomHero(data.hero_movie);
            }
          }
        }
      } catch (e) {
        console.error('Failed to fetch settings', e);
      }
    };
    fetchSettings();
  }, []);

  useEffect(() => {
    const fetchPinned = async () => {
      try {
        const res = await fetch('/api/admin/sections');
        if (res.ok) {
          const data = await res.json();
          setPinnedSections(data);

          const langParam = language === 'fr' ? 'fr-FR' : 'en-US';

          const results = await Promise.all(data.map(async (section: any) => {
            const [path, queryString] = section.endpoint.split('?');
            const params = Object.fromEntries(new URLSearchParams(queryString));
            const resData = await fetchDataFromApi(path, { ...params, language: langParam });
            return { id: section.id, data: resData?.results || [] };
          }));

          const newData: Record<string | number, any[]> = {};
          results.forEach(r => newData[r.id] = r.data);
          setSectionData(prev => ({ ...prev, ...newData }));
        }
      } catch (e) {
        console.error('Failed to fetch pinned sections', e);
      }
    };
    fetchPinned();
  }, [language]);

  useEffect(() => {
    const fetchGenres = async () => {
      try {
        const langParam = language === 'fr' ? 'fr-FR' : 'en-US';
        const [movieGenres, tvGenres] = await Promise.all([
          fetchDataFromApi("/genre/movie/list", { language: langParam }),
          fetchDataFromApi("/genre/tv/list", { language: langParam }),
        ]);

        const allGenres: any = {};
        movieGenres?.genres?.forEach((item: any) => (allGenres[item.id] = item.name));
        tvGenres?.genres?.forEach((item: any) => (allGenres[item.id] = item.name));

        dispatch(getGenres(allGenres));
      } catch (error) {
        console.error("Failed to fetch genres:", error);
      }
    };

    fetchGenres();
  }, [dispatch, language]);

  useEffect(() => {
    const fetchAllData = async () => {
      setLoading(true);
      setHomeError(false);
      try {
        const langParam = language === 'fr' ? 'fr-FR' : 'en-US';

        // Use Discover endpoint for trending to support genre filtering
        // This replaces the static /trending/all/day
        const trendingEndpoint = "/trending/all/day";
        const trendingParams: any = {
          language: langParam,
        };
        if (!profile.genreIds?.includes(16)) {
          trendingParams.without_genres = "16";
        }

        const [trendingRes, topFranceRes, popularRes, topRatedTvRes, animesRes, kdramasRes] = await Promise.all([
          fetchDataFromApi("/discover/movie", { ...trendingParams, sort_by: "popularity.desc", "vote_count.gte": 10 }),
          fetchDataFromApi("/discover/movie", { region: "FR", language: langParam, sort_by: "popularity.desc", without_genres: "16", "vote_count.gte": 10 }),
          fetchDataFromApi("/discover/movie", { language: langParam, sort_by: "popularity.desc", without_genres: "16", "vote_count.gte": 10 }),
          fetchDataFromApi("/discover/tv", { language: langParam, sort_by: "vote_average.desc", "vote_count.gte": 200, without_genres: "16" }),
          fetchDataFromApi("/discover/tv", { with_genres: "16", with_original_language: "ja", language: langParam, "vote_count.gte": 10 }),
          fetchDataFromApi("/discover/tv", { with_original_language: "ko", without_genres: "16", language: langParam, "vote_count.gte": 10 }),
        ]);

        let rawTrending = trendingRes?.results || [];
        let rawTopFrance = topFranceRes?.results || [];
        let rawPopularMovies = popularRes?.results || [];
        let rawTopRatedTv = topRatedTvRes?.results || [];
        let rawAnimes = animesRes?.results || [];
        let rawKdramas = kdramasRes?.results || [];

        // Intelligent Sorting Logic
        let userGenres = new Set<number>();
        try {
          const watchedIds = await getUserWatchedIds();
          const allItems = [...rawTrending, ...rawTopFrance, ...rawPopularMovies, ...rawTopRatedTv, ...rawAnimes, ...rawKdramas];
          userGenres = extractUserGenresFromItems(allItems, watchedIds);
        } catch (e) {
          // Ignore error, proceed without user prefs
        }

        setTrending(mixCatalog(sortItems(rawTrending, userGenres, { minVoteCount: 0, minVoteAverage: 0, excludeGenres: false })));
        setTopFrance(sortItems(rawTopFrance, userGenres)); // Top 10 usually doesn't need mixing
        setPopularMovies(mixCatalog(sortItems(rawPopularMovies, userGenres)));
        setTopRatedTv(mixCatalog(sortItems(rawTopRatedTv, userGenres)));

        // Add extra data for fallback sections
        setSectionData(prev => ({
          ...prev,
          'animes': mixCatalog(sortItems(rawAnimes, userGenres)),
          'kdramas': mixCatalog(sortItems(rawKdramas, userGenres))
        }));

      } catch (error) {
        console.error("Failed to fetch homepage data:", error);
        setHomeError(true);
      } finally {
        setLoading(false);
      }
    };

    if (profile.id) {
        fetchAllData();
    }
  }, [language, profile, reloadSeed]);

  // Sélection éditoriale : un titre de chaque pool, sans doublon —
  // le lead et les deux compagnons viennent de données TMDB réelles.
  const editorialItems = (() => {
    const pools = [trending, topRatedTv, popularMovies];
    const picked: any[] = [];
    const seen = new Set<string>();
    for (const pool of pools) {
      for (const item of pool) {
        const key = `${item.media_type || "movie"}-${item.id}`;
        if (!seen.has(key) && (item.backdrop_path || item.poster_path)) {
          seen.add(key);
          picked.push(item);
          break;
        }
      }
      if (picked.length >= 3) break;
    }
    return picked;
  })();

  const viewAll = language === "fr" ? "Tout voir" : "See all";

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden" style={{ background: "var(--ink)", color: "var(--text)" }}>
      <HeroBanner
        endpoint="/discover/movie"
        params={{
            with_genres: profile.genreIds?.join(","),
            without_genres: profile.genreIds?.includes(16) ? undefined : "16",
            sort_by: "popularity.desc",
            "vote_count.gte": 100
        }}
        headline={profile.headline}
        themeColor={profile.color}
        customMovie={customHero}
      />

      <section className="moveo-home flex-1 relative z-20 w-full pb-16 md:pb-24">
        {/* Bande programme */}
        <DiscoveryRail />

        {homeError && (
          <div role="alert" className="mx-auto mt-8 w-[min(100%,var(--content))] px-[var(--gutter)]">
            <div className="mv-notice">
              <p>{language === "fr" ? "Le catalogue n'a pas pu être chargé. Vérifie ta connexion puis réessaie." : "The catalogue could not be loaded. Check your connection and try again."}</p>
              <button type="button" onClick={() => setReloadSeed((value) => value + 1)} className="mv-btn mv-btn-ghost">
                {language === "fr" ? "Réessayer" : "Try again"}
              </button>
            </div>
          </div>
        )}

        {/* Rubrique de fêtes — « La séance de minuit » puis le rail
            « Films de Noël » :2e temps du site, rendus seulement en saison. */}
        <SeasonalNoel />
        <ChristmasRail />
        {/* Calendrier de l'Avent cinéphile — « The December Movie Club ». */}
        <DecemberClub />

        {/* Reprendre la lecture — la bande de programme de chacun */}
        <div className="w-[min(100%,var(--content))] mx-auto px-[var(--gutter)] relative z-40 mt-10 md:mt-14">
          <HistorySection />
        </div>

        {/* Rupture de rythme : salle de projection éditoriale */}
        <EditorialSelection items={editorialItems} loading={loading} />

        {/* Rayons indexés */}
        <div className="mt-12 md:mt-16">
          {(loading || trending.length > 0) && (
            <Carousel
              index={1}
              title={language === "fr" ? "Tendances de la semaine" : "Trending this week"}
              subtitle={language === "fr" ? "ce que le catalogue regarde" : "what the catalogue is watching"}
              data={trending}
              loading={loading}
              href="/explore/movie"
              viewLabel={viewAll}
            />
          )}

          <TopTen items={topFrance} loading={loading} href="/films" />

          <UniversMosaic />

          {pinnedSections.length > 0 ? (
            pinnedSections.filter((section) => loading || (sectionData[section.id]?.length ?? 0) > 0).map((section, i) => (
              <Carousel
                key={section.id}
                index={4 + i}
                title={section.title}
                data={sectionData[section.id] || []}
                loading={!sectionData[section.id]}
                endpoint={section.endpoint.includes('/tv/') || section.endpoint.startsWith('tv/') ? 'tv' : 'movie'}
                href="/explore/movie"
                viewLabel={viewAll}
              />
            ))
          ) : (
            <>
              {(loading || topRatedTv.length > 0) && (
                <Carousel
                  index={4}
                  title={language === "fr" ? "Séries à suivre" : "Series to follow"}
                  subtitle={language === "fr" ? "les mieux notées du moment" : "the highest-rated right now"}
                  data={topRatedTv}
                  loading={loading}
                  endpoint="tv"
                  href="/series"
                  viewLabel={viewAll}
                />
              )}
              {(loading || Boolean(sectionData['animes']?.length)) && (
                <Carousel
                  index={5}
                  title="Anime"
                  subtitle={language === "fr" ? "productions japonaises" : "Japanese animation"}
                  data={sectionData['animes'] || []}
                  loading={loading}
                  endpoint="tv"
                  href="/animes"
                  viewLabel={viewAll}
                />
              )}
              {(loading || Boolean(sectionData['kdramas']?.length)) && (
                <Carousel
                  index={6}
                  title="K-Drama"
                  subtitle={language === "fr" ? "séries coréennes" : "Korean series"}
                  data={sectionData['kdramas'] || []}
                  loading={loading}
                  endpoint="tv"
                  href="/kdrama"
                  viewLabel={viewAll}
                />
              )}
              {(loading || popularMovies.length > 0) && (
                <Carousel
                  index={7}
                  title={t.home.popularMovies}
                  subtitle={language === "fr" ? "les plus vus en ce moment" : "most watched right now"}
                  data={popularMovies}
                  loading={loading}
                  endpoint="movie"
                  href="/films"
                  viewLabel={viewAll}
                />
              )}
            </>
          )}

        </div>

        {/* Invitation */}
        <CTA />
      </section>
    </div>
  );
}
