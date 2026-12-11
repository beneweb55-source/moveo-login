"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { Play, Pause, Star, Calendar, ChevronLeft, ChevronRight, Tv, Film, ImageOff } from "lucide-react";
import { useSelector } from "react-redux";
import { motion, AnimatePresence } from "motion/react";

import { useLanguage } from "@/context/LanguageContext";

const SafeImage = ({ src, alt, className, sizes }: { src: string, alt: string, className?: string, sizes?: string }) => {
  const [errored, setErrored] = useState(false);
  const [currentSrc, setCurrentSrc] = useState(src);
  if (src !== currentSrc) {
    setCurrentSrc(src);
    setErrored(false);
  }

  if (!src || errored) {
    return <div className="absolute inset-0 flex items-center justify-center bg-[#171a18] text-white/20"><ImageOff aria-label={alt} className="h-10 w-10" /></div>;
  }

  return <Image src={src} alt={alt} fill referrerPolicy="no-referrer" className={className} sizes={sizes} onError={() => setErrored(true)} />;
};

interface FeaturedGridProps {
  data: any[];
  loading: boolean;
  title: string;
}

const FeaturedGrid: React.FC<FeaturedGridProps> = ({ data, loading, title }) => {
  const { t, language } = useLanguage();
  const isEnglish = language === "en";
  const [activeIdx, setActiveIdx] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [manuallyPaused, setManuallyPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const paused = hovered || manuallyPaused || reducedMotion;
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const touchStartX = useRef<number | null>(null);

  const slides = data?.slice(0, 8) || [];

  const nextSlide = useCallback(() => {
    setActiveIdx((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const prevSlide = useCallback(() => {
    setActiveIdx((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX.current - touchEndX;

    if (Math.abs(diff) > 50) {
      if (diff > 0) nextSlide();
      else prevSlide();
    }
    touchStartX.current = null;
  };

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => setReducedMotion(query.matches);
    syncPreference();
    query.addEventListener("change", syncPreference);
    return () => query.removeEventListener("change", syncPreference);
  }, []);

  useEffect(() => {
    if (!paused && !reducedMotion && slides.length > 1) {
      intervalRef.current = setInterval(nextSlide, 7000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [paused, reducedMotion, nextSlide, slides.length]);

  const skeletonItem = () => {
    return (
      <div className="relative w-full h-full rounded-xl overflow-hidden bg-zinc-900 animate-pulse">
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
      </div>
    );
  };

  if (loading) {
    return (
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-8 py-8 sm:py-12">
        <h2 className="text-xl sm:text-3xl font-bold mb-4 sm:mb-8 text-white">{title}</h2>
        <div className="w-full aspect-video sm:aspect-[21/7] min-h-[300px] sm:min-h-[500px] mb-4">
          {skeletonItem()}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="flex-shrink-0 w-24 sm:w-[calc(12.5%-10px)] aspect-video">
              {skeletonItem()}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (slides.length === 0) return null;

  const mainItem = slides[activeIdx];

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-8 py-10 sm:py-20 lg:py-24">
      <div className="flex items-center justify-between mb-8 sm:mb-16">
        <h2 className="text-3xl sm:text-5xl lg:text-7xl font-black text-white tracking-tighter uppercase leading-none">
          {title}
        </h2>
        <div className="h-px flex-grow bg-white/10 ml-6 sm:ml-12" />
        <div className="ml-6 text-zinc-500 font-mono text-sm sm:text-xl">
          {activeIdx + 1} / {slides.length}
        </div>
      </div>

      <div
        className="relative group w-full"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Main Card */}
        <div
          className="relative rounded-[1.25rem] sm:rounded-[1.75rem] overflow-hidden shadow-[0_32px_80px_-24px_rgba(0,0,0,0.85)] bg-zinc-900 aspect-[4/5] sm:aspect-[16/10] lg:aspect-[21/8] w-full max-w-full border border-white/10"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeIdx}
              initial={{ opacity: 0, scale: 1.1 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0"
            >
              <SafeImage
                src={mainItem.backdrop_path ? `https://image.tmdb.org/t/p/original${mainItem.backdrop_path}` : (mainItem.poster_path ? `https://image.tmdb.org/t/p/original${mainItem.poster_path}` : "")}
                alt={mainItem.title || mainItem.name}
                className="object-cover transition-transform duration-[10000ms] scale-100 sm:group-hover:scale-110"
                sizes="100vw"
              />
              {/* Enhanced Gradient for better readability */}
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent z-10" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/20 to-transparent z-10 sm:block hidden" />

              <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-12 lg:p-16 z-20 flex flex-col items-center text-center sm:items-start sm:text-left">
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="inline-flex items-center gap-3 bg-[#E50914] text-[10px] sm:text-xs font-black px-4 py-1.5 sm:px-5 sm:py-2 rounded-full mb-4 sm:mb-6 shadow-2xl tracking-[0.2em] uppercase"
                >
                  {mainItem.media_type === 'tv' ? <Tv className="w-3 h-3 sm:w-4 sm:h-4" /> : <Film className="w-3 h-3 sm:w-4 sm:h-4" />}
                  #{activeIdx + 1} {t.home.trending}
                </motion.div>

                <motion.h3
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="text-3xl sm:text-5xl lg:text-6xl font-black text-white mb-4 sm:mb-6 tracking-tighter leading-[0.98] drop-shadow-[0_10px_30px_rgba(0,0,0,0.5)] line-clamp-2 max-w-2xl lg:max-w-4xl"
                >
                  <Link href={`/${mainItem.media_type || "movie"}/${mainItem.id}`} className="rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white hover:text-white/80 transition-colors">
                    {mainItem.title || mainItem.name}
                  </Link>
                </motion.h3>

                <motion.p
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="text-zinc-300 text-sm sm:text-base lg:text-lg line-clamp-2 max-w-xl lg:max-w-2xl mb-6 sm:mb-10 font-medium leading-relaxed opacity-80 sm:block hidden"
                >
                  {mainItem.overview}
                </motion.p>

                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="flex flex-col items-center sm:items-start gap-4 sm:gap-6 w-full sm:w-auto"
                >
                  <Link href={`/${mainItem.media_type || "movie"}/${mainItem.id}`} className="flex items-center justify-center gap-3 bg-white text-black w-[90%] sm:w-auto px-6 sm:px-8 py-3 sm:py-3.5 rounded-lg hover:bg-zinc-200 transition-all active:scale-[.98] shadow-2xl font-bold text-sm sm:text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
                    <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                    {t.home.watchNow}
                  </Link>

                  {/* Grouped Metadata on a single line below the button */}
                  <div className="flex items-center gap-4 text-xs sm:text-sm font-black text-white/60">
                    {typeof mainItem.vote_average === "number" && mainItem.vote_average > 0 && (
                      <div className="flex items-center gap-2">
                        <Star className="w-4 h-4 sm:w-4 sm:h-4 text-[#c7a878] fill-current" />
                        <span>{mainItem.vote_average.toFixed(1)}</span>
                      </div>
                    )}
                    {(mainItem.release_date || mainItem.first_air_date) && (
                      <>
                        {typeof mainItem.vote_average === "number" && mainItem.vote_average > 0 && <div className="w-1 h-1 rounded-full bg-white/20" />}
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 sm:w-4 sm:h-4 text-zinc-400" />
                          <span>{new Date(mainItem.release_date || mainItem.first_air_date).getFullYear()}</span>
                        </div>
                      </>
                    )}
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Decorative element - Hide on mobile */}
          <div className="absolute top-10 right-10 z-20 hidden sm:block">
            <div className="w-32 h-32 rounded-full border-2 border-white/10 flex items-center justify-center backdrop-blur-sm group-hover:border-[#E50914]/50 transition-colors duration-500">
              <Play className="w-12 h-12 text-white group-hover:text-[#E50914] transition-colors duration-500 fill-current" />
            </div>
          </div>

          {!reducedMotion && <button
            type="button"
            aria-label={manuallyPaused ? (isEnglish ? "Resume featured autoplay" : "Reprendre le défilement automatique") : (isEnglish ? "Pause featured autoplay" : "Mettre en pause le défilement automatique")}
            aria-pressed={manuallyPaused}
            onClick={() => setManuallyPaused((value) => !value)}
            className="absolute right-4 top-4 z-30 grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md transition hover:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {manuallyPaused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
          </button>}

          {/* Navigation Arrows — touch users can swipe the featured artwork. */}
          <button
            type="button"
            aria-label={isEnglish ? "Previous title" : "Titre précédent"}
            onClick={prevSlide}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-30 p-2 rounded-full bg-black/60 text-white opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-[var(--moveo-accent)] hidden sm:block"
          >
            <ChevronLeft className="w-8 h-8" />
          </button>
          <button
            type="button"
            aria-label={isEnglish ? "Next title" : "Titre suivant"}
            onClick={nextSlide}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-30 p-2 rounded-full bg-black/60 text-white opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-[var(--moveo-accent)] hidden sm:block"
          >
            <ChevronRight className="w-8 h-8" />
          </button>

          {/* Progress Bar */}
          <div className="absolute bottom-0 left-0 w-full h-1 bg-white/20 z-30">
            <AnimatePresence mode="wait">
              {!paused && (
                <motion.div
                  key={activeIdx}
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 6, ease: "linear" }}
                  className="h-full bg-[#E50914]"
                />
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Thumbnails */}
        <div className="flex gap-2 mt-4 overflow-x-auto pb-4 scrollbar-hide snap-x">
          {slides.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              aria-label={`Afficher le titre ${idx + 1} : ${item.title || item.name}`}
              aria-pressed={activeIdx === idx}
              className={`relative flex-shrink-0 w-20 sm:w-[calc(12.5%-10px)] aspect-video rounded-lg overflow-hidden cursor-pointer transition-all duration-300 snap-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${activeIdx === idx ? 'ring-2 ring-[var(--moveo-accent)] scale-105 opacity-100 z-10' : 'opacity-60 hover:opacity-100'}`}
            >
              <SafeImage
                src={item.backdrop_path ? `https://image.tmdb.org/t/p/w500${item.backdrop_path}` : (item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : "")}
                alt={item.title || item.name}
                className="object-cover"
                sizes="(max-width: 768px) 100px, 200px"
              />
              <div className="absolute bottom-1 left-1 bg-black/80 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                #{idx + 1}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FeaturedGrid;
