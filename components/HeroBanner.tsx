"use client";

import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { fetchDataFromApi } from "@/utils/api";
import { Play, Info, Pencil, Check, X } from "lucide-react";
import { motion } from "motion/react";
import { useSelector } from "react-redux";
import { useLanguage } from "@/context/LanguageContext";
import { useSeasonal, HangingOrnaments, FrostCorner } from "@/components/seasonal/Deco";
import FrostPane from "@/components/seasonal/FrostPane";
import { fetchChristmasCatalog } from "@/components/seasonal/useChristmasCatalog";

/**
 * Synopsis réduit pour le hero : on s'arrête à la fin de phrase la plus
 * proche dans la limite (jamais une coupe au hasard), sinon au dernier
 * espace. Le sens de la phrase d'origine est préservé, rien n'est réécrit.
 */
function shortSynopsis(text: string | undefined, limit: number): string {
  if (!text) return "";
  const clean = text.trim();
  if (clean.length <= limit) return clean;
  const minCut = Math.floor(limit * 0.45);
  const window = clean.slice(0, limit);
  const re = /[.!?…](?:["»”')\]]+)?\s+/g;
  let lastEnd = -1;
  let m: RegExpExecArray | null;
  while ((m = re.exec(window)) !== null) {
    if (m.index >= minCut) lastEnd = m.index + m[0].length;
  }
  if (lastEnd >= minCut) return clean.slice(0, lastEnd).trim();
  const cut = window.lastIndexOf(" ");
  return (cut >= minCut ? window.slice(0, cut) : window).trimEnd() + "…";
}

/**
 * Hero « À l'affiche » — composition du programme :
 * un plan image plein cadre, une colonne encre, une règle de
 * métadonnées et deux actions. L'image participe à la composition
 * (voiles de lisibilité dans globals.css), elle n'est pas qu'un fond.
 */
const HeroBanner = ({ endpoint, params, headline, themeColor, customMovie }: { endpoint?: string, params?: any, headline?: string, themeColor?: string, customMovie?: any }) => {
  const [background, setBackground] = useState("");
  const [movie, setMovie] = useState<any>(null);
  const [heroLoading, setHeroLoading] = useState(true);
  const [heroError, setHeroError] = useState(false);
  const [heroRequestId, setHeroRequestId] = useState(0);
  const [user, setUser] = useState<any>(null);
  const [isUserLoading, setIsUserLoading] = useState(true);
  const [customGreetingColor, setCustomGreetingColor] = useState<string | null>(null);
  const [isEditingColor, setIsEditingColor] = useState(false);
  const [tempColor, setTempColor] = useState<string>("#ffffff");
  const [heroChristmas, setHeroChristmas] = useState(false);
  const router = useRouter();
  const { genres } = useSelector((state: any) => state.home);
  const containerRef = useRef<HTMLElement>(null);
  const { language, t } = useLanguage();
  const seasonal = useSeasonal();

  // Default red if no theme color provided
  const accentColor = themeColor || "#e50914";

  useEffect(() => {
    // Load custom color from localStorage
    const savedColor = localStorage.getItem("moveo_greeting_color");
    if (savedColor) {
      setCustomGreetingColor(savedColor);
    }

    const fetchUser = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        }
      } catch (error) {
        console.error('Failed to fetch user', error);
      } finally {
        setIsUserLoading(false);
      }
    };
    fetchUser();
  }, []);

  const paramsKey = JSON.stringify(params || {});
  const excludesAnimation = Boolean(params?.without_genres?.includes("16"));

  useEffect(() => {
    let cancelled = false;
    setMovie(null);
    setBackground("");
    setHeroLoading(true);
    setHeroError(false);
    setHeroChristmas(false);

    if (customMovie) {
      setMovie(customMovie);
      setBackground(customMovie.backdrop_path ? `https://image.tmdb.org/t/p/original${customMovie.backdrop_path}` : "");
      setHeroLoading(false);
      return () => { cancelled = true; };
    }

    const langParam = language === 'fr' ? 'fr-FR' : 'en-US';
    const fetchEndpoint = endpoint || "/trending/all/day";
    const fetchParams = { language: langParam, ...JSON.parse(paramsKey) };
    const now = Date.now();

    const load = async () => {
      // Saison des fêtes : la une devient un film de Noël du catalogue
      // (mots-clés TMDB réels). Repli sur le flux normal si le catalogue
      // est vide — jamais de titre fabriqué.
      if (seasonal) {
        try {
          const catalog = await fetchChristmasCatalog(language === "fr" ? "fr" : "en");
          const pick = catalog.find((item: any) => {
            const dateStr = item.release_date || item.first_air_date;
            return Boolean(
              item.backdrop_path &&
              (item.title || item.name) &&
              dateStr &&
              !Number.isNaN(Date.parse(dateStr)) &&
              Date.parse(dateStr) <= now
            );
          });
          if (cancelled) return;
          if (pick) {
            const featured = { ...pick, media_type: "movie" };
            setHeroChristmas(true);
            setBackground(`https://image.tmdb.org/t/p/original${featured.backdrop_path}`);
            setMovie(featured);
            setHeroLoading(false);
            return;
          }
        } catch {
          // catalogue indisponible : on enchaîne sur le flux normal
        }
      }

      fetchDataFromApi(fetchEndpoint, fetchParams).then((res) => {
        const results = (res?.results || []).filter((item: any) => {
          const dateStr = item.release_date || item.first_air_date;
          if (!item.backdrop_path || !dateStr || Number.isNaN(Date.parse(dateStr)) || Date.parse(dateStr) > now) return false;
          if (excludesAnimation && item.genre_ids?.includes(16)) return false;
          return Boolean(item.title || item.name);
        });
        if (cancelled) return;
        setHeroLoading(false);
        if (results.length === 0) {
          setHeroError(true);
          return;
        }

        // The first eligible catalogue result is the featured pick. Stable ordering
        // keeps the hero and screenshots consistent instead of selecting a random title.
        const featured = { ...results[0] };
        if (!featured.media_type) featured.media_type = fetchEndpoint.includes('/tv') ? 'tv' : 'movie';
        setBackground(`https://image.tmdb.org/t/p/original${featured.backdrop_path}`);
        setMovie(featured);
      }).catch((error) => {
        if (!cancelled) {
          setHeroLoading(false);
          setHeroError(true);
          console.error("Unable to load featured catalogue title:", error);
        }
      });
    };

    load();

    return () => { cancelled = true; };
  }, [language, customMovie, endpoint, paramsKey, excludesAnimation, heroRequestId, seasonal]);

  const getGenreNames = (genreIds: number[]) => {
    if (!genreIds || !genres) return [];
    return genreIds.map((id: number) => genres[id]).filter((g: any) => g);
  };

  const movieGenres = movie ? getGenreNames(movie.genre_ids) : [];

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (language === 'fr') {
      if (hour >= 5 && hour < 12) return { text: "bonjour,", color: "#E8A33D" };
      if (hour >= 12 && hour < 18) return { text: "bon après-midi,", color: "#EDE7DC" };
      if (hour >= 18 && hour < 22) return { text: "bonsoir,", color: "#e50914" };
      return { text: "toujours debout,", color: "#E8A33D" };
    } else {
      if (hour >= 5 && hour < 12) return { text: "morning sorted,", color: "#E8A33D" };
      if (hour >= 12 && hour < 18) return { text: "afternoon sorted,", color: "#EDE7DC" };
      if (hour >= 18 && hour < 22) return { text: "evening sorted,", color: "#e50914" };
      return { text: "late night sorted,", color: "#E8A33D" };
    }
  };

  const { text: greetingText, color: greetingColor } = getGreeting();
  const finalGreetingColor = customGreetingColor || greetingColor;

  const handleEditClick = () => {
    setTempColor(finalGreetingColor);
    setIsEditingColor(true);
  };

  const handleApplyColor = () => {
    setCustomGreetingColor(tempColor);
    localStorage.setItem("moveo_greeting_color", tempColor);
    setIsEditingColor(false);
  };

  const handleCancelColor = () => {
    setIsEditingColor(false);
  };

  const heroDate = movie?.release_date || movie?.first_air_date;
  const heroYear = heroDate ? new Date(heroDate).getFullYear() : null;

  // Largeur de lecture : mobile = synopsis encore plus court.
  const isNarrow = useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia("(max-width: 640px)");
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(max-width: 640px)").matches,
    () => false
  );
  const synopsis = shortSynopsis(movie?.overview, isNarrow ? 88 : 130);

  return (
    <section
      ref={containerRef}
      className="moveo-hero relative w-full"
      aria-label={movie?.title || movie?.name || "MOVEO featured title"}
    >
      {/* Plan image */}
      <div className="moveo-hero-media">
        {background && (
          <motion.div
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0"
          >
            <Image src={background} alt="" fill priority sizes="100vw" className="object-cover" referrerPolicy="no-referrer" />
          </motion.div>
        )}
      </div>
      <div className="moveo-hero-veil" aria-hidden="true" />

      <FrostPane />

      {/* Décorations de saison (auto-désactivées hors `is-seasonal`) */}
      <HangingOrnaments />
      <FrostCorner className="mv-frost-hero" />

      {/* Colonne programme */}
      <div className="moveo-hero-inner">
        <motion.div
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
        >
          <div className="moveo-hero-kicker">
            <span className="mv-live">
              {heroChristmas
                ? language === "fr"
                  ? "Noël à l'affiche"
                  : "Christmas now showing"
                : language === "fr"
                  ? "À l'affiche"
                  : "Now showing"}
            </span>
          </div>

          {/* Message personnalisé (fonctionnalité existante : couleur éditable) */}
          {isUserLoading ? (
            <div className="mb-5 h-5" />
          ) : user ? (
            <div className="moveo-hero-greeting">
              <span>{greetingText}</span>
              <span className="flex items-center gap-2" style={{ color: isEditingColor ? tempColor : finalGreetingColor }}>
                {user.name?.split(' ')[0]}.
                {isEditingColor ? (
                  <span className="inline-flex items-center gap-1.5 ml-1 border border-white/20 bg-black/50 px-2 py-1 rounded">
                    <input
                      type="color"
                      value={tempColor}
                      onChange={(e) => setTempColor(e.target.value)}
                      className="w-5 h-5 cursor-pointer border-0 p-0 bg-transparent"
                      aria-label={language === "fr" ? "Choisir une couleur" : "Pick a color"}
                    />
                    <button onClick={handleApplyColor} className="text-emerald-400 hover:text-emerald-300 p-1" title="Apply">
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={handleCancelColor} className="text-rose-400 hover:text-rose-300 p-1" title="Cancel">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ) : (
                  <button
                    onClick={handleEditClick}
                    className="text-white/30 hover:text-white transition-colors ml-0.5"
                    title={language === "fr" ? "Changer la couleur" : "Change color"}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
              </span>
            </div>
          ) : headline ? (
            <div className="moveo-hero-greeting" style={{ color: accentColor }}>
              {headline}
            </div>
          ) : null}

          {movie ? (
            <>
              <h1>{movie?.title || movie?.name}</h1>

              <div className="moveo-hero-meta">
                {heroYear && (
                  <span>{heroYear}</span>
                )}
                {typeof movie?.vote_average === "number" && movie.vote_average > 0 && (
                  <>
                    <span className="mv-rule" aria-hidden="true" />
                    <span className="mv-score">★ {movie.vote_average.toFixed(1)}</span>
                  </>
                )}
                {movieGenres.length > 0 && (
                  <>
                    <span className="mv-rule" aria-hidden="true" />
                    <span className="hidden sm:inline">
                      {movieGenres.slice(0, 3).map((g: any) => (typeof g === "object" ? g.name : g)).join(" · ")}
                    </span>
                  </>
                )}
              </div>

              {synopsis && <p className="moveo-hero-synopsis">{synopsis}</p>}

              <div className="moveo-hero-actions">
                <button
                  onClick={() => router.push(`/${movie?.media_type || "movie"}/${movie?.id}`)}
                  className="mv-btn mv-btn-primary"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  {t.home.watchNow}
                </button>
                <button
                  onClick={() => router.push(`/${movie?.media_type || "movie"}/${movie?.id}`)}
                  className="mv-btn mv-btn-ghost"
                >
                  <Info className="w-4 h-4" aria-hidden="true" />
                  {t.home.moreInfo}
                </button>
              </div>
            </>
          ) : (
            <div className={`moveo-hero-fallback ${heroLoading ? "moveo-hero-loading" : ""}`} role="status" aria-live="polite">
              {heroLoading ? (
                <p className="mv-hero-loading-line">
                  {language === "fr" ? "Préparation du programme…" : "Preparing the programme…"}
                </p>
              ) : (
                <>
                  <h1>
                    {language === "fr" ? "Titre à la une indisponible." : "Featured title unavailable."}
                  </h1>
                  <div className="moveo-hero-fallback-actions">
                    {heroError && (
                      <button type="button" onClick={() => setHeroRequestId((id) => id + 1)}>
                        {language === "fr" ? "Réessayer" : "Try again"}
                      </button>
                    )}
                    <Link href="/films">{language === "fr" ? "Explorer les films" : "Browse movies"}</Link>
                  </div>
                </>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
};

export default HeroBanner;
