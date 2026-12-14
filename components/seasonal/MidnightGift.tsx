"use client";

import Link from "next/link";
import { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { useChristmasCatalog } from "@/components/seasonal/useChristmasCatalog";
import { GiftBow } from "@/components/seasonal/Deco";
import { soundtrack } from "@/components/audio/winterSoundtrack";

/**
 * « CADEAU DE MINUIT » — micro-surprise du pied de page.
 *
 * Un paquet posé près du programme : au clic (ou clavier), le papier froisse,
 * le nœud s'écarte et un billet de séance sort avec un film de Noël tiré du
 * catalogue TMDB réel. Chaque ouverture offre un film différent. Aucun écran
 * bloquant, aucun popup : le billet vit dans le flux du footer.
 */

const pickFilm = (items: any[], excludeId?: number) => {
  const pool = items.filter(
    (m: any) => (m.poster_path || m.backdrop_path) && m.id !== excludeId,
  );
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
};

export default function MidnightGift() {
  const { active, items } = useChristmasCatalog();
  const { language } = useLanguage();
  const isFr = language === "fr";
  const [film, setFilm] = useState<any>(null);
  const [opening, setOpening] = useState(false);

  if (!active || items.length < 4) return null;

  const open = () => {
    soundtrack.playSfx("paper");
    setOpening(true);
    setFilm((current: any) => pickFilm(items, current?.id) ?? current);
    window.setTimeout(() => setOpening(false), 950);
  };

  return (
    <div className={`mv-mg${film ? " is-open" : ""}${opening ? " is-opening" : ""}`}>
      <button
        type="button"
        className="mv-mg-btn"
        onClick={open}
        aria-expanded={Boolean(film)}
        aria-label={
          film
            ? isFr
              ? "Ouvrir un autre cadeau de minuit"
              : "Open another midnight gift"
            : isFr
              ? "Ouvrir le cadeau de minuit"
              : "Open the midnight gift"
        }
      >
        <span className="mv-mg-box" aria-hidden="true">
          <span className="mv-mg-lid" />
          <GiftBow className="mv-mg-bow" />
          <span className="mv-mg-seal">M</span>
        </span>
        <span className="mv-mg-label">
          <strong>{isFr ? "Cadeau de minuit" : "Midnight gift"}</strong>
          <em>
            {film
              ? isFr
                ? "Encore un ?"
                : "Another one?"
              : isFr
                ? "À ouvrir"
                : "To open"}
          </em>
        </span>
      </button>

      {film && (
        <div className="mv-mg-ticket">
          <span className="mv-mg-stub" aria-hidden="true">
            ★
          </span>
          <span className="mv-mg-info">
            <span className="mv-mg-eyebrow">
              {isFr ? "Billet de séance" : "Screening ticket"}
            </span>
            <Link href={`/movie/${film.id}`} className="mv-mg-title">
              {film.title || film.name}
            </Link>
            <span className="mv-mg-meta">
              {(film.release_date || film.first_air_date || "").slice(0, 4)}
              {" · "}
              {isFr ? "Regarder" : "Watch"} →
            </span>
          </span>
        </div>
      )}
    </div>
  );
}
