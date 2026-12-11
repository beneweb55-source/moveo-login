"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

const yearOf = (m: any) => {
  const d = m.release_date || m.first_air_date || "";
  return d && !Number.isNaN(Date.parse(d)) ? new Date(d).getFullYear() : null;
};

const EditoCard = ({ item, size }: { item: any; size: "lead" | "small" }) => {
  const { language } = useLanguage();
  const [errored, setErrored] = useState(false);
  const path = item.backdrop_path || item.poster_path;
  const type = item.media_type === "tv" || (!item.media_type && item.first_air_date) ? "tv" : "movie";
  const year = yearOf(item);
  const typeLabel =
    type === "tv" ? (language === "fr" ? "Série" : "Series") : language === "fr" ? "Film" : "Movie";

  return (
    <Link
      href={`/${type}/${item.id}`}
      className={`mv-edito-card ${size === "lead" ? "mv-edito-lead-card" : "mv-edito-small"}`}
    >
      <div className="mv-edito-media">
        {path && !errored ? (
          <Image
            src={`https://image.tmdb.org/t/p/w780${path}`}
            alt={item.title || item.name}
            fill
            sizes={size === "lead" ? "(max-width: 900px) 100vw, 55vw" : "(max-width: 900px) 100vw, 30vw"}
            className="object-cover"
            referrerPolicy="no-referrer"
            onError={() => setErrored(true)}
          />
        ) : (
          <div className="absolute inset-0 bg-[#1d1d24]" />
        )}
      </div>
      <div className="mv-edito-kicker">
        <span>{typeLabel}</span>
        {year && <span aria-hidden="true">·</span>}
        {year && <span>{year}</span>}
        {typeof item.vote_average === "number" && item.vote_average > 0 && (
          <>
            <span aria-hidden="true">·</span>
            <span>★ {item.vote_average.toFixed(1)}</span>
          </>
        )}
      </div>
      <h3 className="mv-edito-title">{item.title || item.name}</h3>
      {item.overview && <p className="mv-edito-desc">{item.overview}</p>}
    </Link>
  );
};

/**
 * Bande éditoriale « Sélection » — la rupture de rythme de l'accueil.
 * Salle de projection : fond nuit, halo rouge, cartes 16:9. Les métadonnées et synopsis
 * affichés sont celles renvoyées par TMDB : rien n'est rédigé à la place
 * du film.
 */
const EditorialSelection = ({ items, loading }: { items: any[]; loading: boolean }) => {
  const { language } = useLanguage();
  const [lead, ...rest] = items;
  const side = rest.slice(0, 2);

  if (loading && items.length === 0) {
    return (
      <section className="mv-paper" aria-hidden="true">
        <div className="mv-paper-inner">
          <div className="mv-skeleton mb-6 h-4 w-40 opacity-40" />
          <div className="mv-edito-lead">
            <div className="mv-skeleton aspect-video w-full" />
            <div className="mv-edito-side">
              <div className="mv-skeleton aspect-[16/10] w-full" />
              <div className="mv-skeleton aspect-[16/10] w-full" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!lead) return null;

  return (
    <section className="mv-paper" aria-label={language === "fr" ? "La sélection MOVEO" : "The MOVEO selection"}>
      <div className="mv-paper-inner">
        <div className="mv-section-head">
          <span className="mv-section-idx" aria-hidden="true">00</span>
          <h2 className="mv-section-title">
            {language === "fr" ? "La sélection" : "The selection"}
          </h2>
          <span className="mv-section-sub">
            {language === "fr" ? "notre rendez-vous du moment" : "our pick of the moment"}
          </span>
          <span className="mv-section-rule" aria-hidden="true" />
          <Link href="/explore/movie" className="mv-section-link">
            {language === "fr" ? "Explorer" : "Explore"}
            <ArrowUpRight aria-hidden="true" />
          </Link>
        </div>

        <div className="mv-edito-lead">
          <EditoCard item={lead} size="lead" />
          <div className="mv-edito-side">
            {side.map((item) => (
              <EditoCard key={item.id} item={item} size="small" />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default EditorialSelection;
