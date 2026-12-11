"use client";

import { useRef } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import MovieCard from "@/components/MovieCard";
import { useLanguage } from "@/context/LanguageContext";

/**
 * Top 10 — chiffres géants en contour derrière les affiches.
 * Référence assumée des classements Movix/MIAW, exécutée dans le
 * système MOVEO (contour ivoire, survol vermillon).
 */
const TopTen = ({ items, loading, href }: { items: any[]; loading: boolean; href?: string }) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const { language } = useLanguage();

  const scroll = (dir: "prev" | "next") => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollTo({ left: el.scrollLeft + (dir === "next" ? 1 : -1) * (el.offsetWidth + 24), behavior: "smooth" });
  };

  const title = language === "fr" ? "Top 10 de la semaine" : "Weekly top 10";
  const sub = language === "fr" ? "les plus regardés en ce moment" : "most watched right now";

  if (!loading && items.length === 0) return null;

  return (
    <section className="moveo-rail mv-rail mv-top10" aria-label={title}>
      <div className="mv-section-head">
        <span className="mv-section-idx" aria-hidden="true">02</span>
        <h2 className="mv-section-title">{title}</h2>
        <span className="mv-section-sub">{sub}</span>
        <span className="mv-section-rule" aria-hidden="true" />
        {href && (
          <Link href={href} className="mv-section-link">
            {language === "fr" ? "Tout voir" : "See all"}
            <ArrowUpRight aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className="mv-rail-track group">
        <button type="button" data-dir="prev" aria-label={language === "fr" ? "Précédents" : "Previous"} onClick={() => scroll("prev")} className="mv-rail-nav">
          <ChevronLeft aria-hidden="true" />
        </button>
        <button type="button" data-dir="next" aria-label={language === "fr" ? "Suivants" : "Next"} onClick={() => scroll("next")} className="mv-rail-nav">
          <ChevronRight aria-hidden="true" />
        </button>
        <div className="mv-rail-scroller" ref={trackRef}>
          {(loading ? Array.from({ length: 10 }) : items.slice(0, 10)).map((item: any, i: number) => (
            <div key={item?.id ?? i} className="mv-rail-item">
              {loading ? (
                <div className="mv-skeleton aspect-[2/3] w-full" />
              ) : (
                <MovieCard data={item} mediaType="movie" rank={i + 1} />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TopTen;
