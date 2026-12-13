"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useChristmasCatalog } from "@/components/seasonal/useChristmasCatalog";
import { FirSprig } from "@/components/seasonal/Deco";
import { soundtrack } from "@/components/audio/winterSoundtrack";
import {
  eligiblePool,
  planVisit,
  resolveFilmId,
  type ClubPlan,
} from "@/components/seasonal/clubReveal";

/**
 * « THE DECEMBER MOVIE CLUB » — une visite, une porte, un film.
 *
 * Plus de grille de24 affiches : une seule porte de bois et de laiton,
 * une seule alcôve éclairée, un seul film révélé par session de visite.
 * La progression vit en localStorage (fermeture/reouverture conservées),
 * le marqueur de session en sessionStorage (un refresh ne débloque rien).
 * Hors saison, catalogue vide ou épuisé, la rubrique s'efface ou bascule
 * sur son état final — jamais de film fabriqué, jamais de redémarrage.
 */

const MAX_DOORS = 24;
const pad = (n: number) => String(n).padStart(2, "0");

export default function DecemberClub() {
  const { items, loading, active } = useChristmasCatalog();
  const { language } = useLanguage();
  const isFr = language === "fr";
  const [plan, setPlan] = useState<ClubPlan | null>(null);
  const [filmId, setFilmId] = useState<number | null>(null);
  const [opening, setOpening] = useState(false);

  const pool = useMemo(() => eligiblePool(items), [items]);
  const film = filmId != null ? (items.find((m: any) => m.id === filmId) ?? null) : null;

  useEffect(() => {
    if (loading || pool.length < 2) return;
    let cancelled = false;
    // Frontière asynchrone : le plan s'applique hors du corps d'effet
    // (lint set-state-in-effect) et se réexécute proprement après cleanup.
    queueMicrotask(() => {
      if (cancelled) return;
      const p = planVisit(pool);
      const id = resolveFilmId(p.door, pool);
      const resolved: ClubPlan = p.door > 0 && id == null ? { door: 0, fresh: p.fresh } : p;
      setPlan(resolved);
      setFilmId(resolved.door > 0 ? id : null);

      const reduce =
        typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!p.fresh || reduce) {
        setOpening(true); // refresh ou mouvement réduit : état final, sans rejouer
        return;
      }
      // Nouvelle visite : la porte reste fermée un instant, puis s'ouvre.
      window.setTimeout(() => setOpening(true), 420);
      window.setTimeout(() => soundtrack.playSfx("paper"), 560);
    });
    return () => {
      cancelled = true;
    };
  }, [loading, pool]);

  if (!active || loading || !plan || pool.length < 2) return null;

  const door = plan.door;
  const isFinale = door === 0;
  const isLast = door === MAX_DOORS;
  const progress = isFinale ? 100 : Math.round((door / MAX_DOORS) * 100);

  return (
    <section className="mv-club" aria-labelledby="mv-club-title">
      <div className="mv-club-head">
        <p className="mv-eyebrow">The December Movie Club</p>
        <h2 id="mv-club-title">{isFr ? "Une porte, chaque soir" : "A door, every night"}</h2>
        <p className="mv-club-lead">
          {isFr
            ? "Chaque visite du club en ouvre une nouvelle : un film choisi pour la soirée, à regarder quand la ville s'endort."
            : "Every visit to the club opens one more: a film picked for the evening, to watch as the city falls asleep."}
        </p>
      </div>

      <div
        className={`mv-stage${isFinale ? " is-finale" : ""}${isLast ? " is-last" : ""}${
          opening ? " is-open" : ""
        }`}
      >
        <div className="mv-reveal">
          {/* Alcôve : l'intérieur éclairé derrière la porte */}
          <div className="mv-alcove">
            <span className="mv-alcove-glow" aria-hidden="true" />
            {film && (
              <Image
                src={`https://image.tmdb.org/t/p/w342${film.poster_path}`}
                alt={
                  isFr
                    ? `Affiche de ${film.title || film.name}`
                    : `Poster of ${film.title || film.name}`
                }
                fill
                sizes="(max-width: 939px) 64vw, 264px"
                className="mv-alcove-poster"
                referrerPolicy="no-referrer"
              />
            )}
          </div>

          {/* La porte : bois sombre, plaque de laiton, galandage */}
          <div className="mv-door" aria-hidden="true">
            <div className="mv-door-front">
              <span className="mv-door-plate">
                <em>{isFr ? "Décembre" : "December"}</em>
                <strong>{isFinale ? "★" : pad(door)}</strong>
              </span>
              <span className="mv-door-knob" />
            </div>
            <div className="mv-door-back" />
          </div>
        </div>

        <div className="mv-club-info">
          <div className="mv-club-progress">
            <span>
              {isFinale
                ? isFr
                  ? "Saison achevée"
                  : "Season complete"
                : isFr
                  ? `Porte ${pad(door)} · sur ${MAX_DOORS}`
                  : `Door ${pad(door)} · of ${MAX_DOORS}`}
            </span>
            <i aria-hidden="true">
              <b style={{ width: `${progress}%` }} />
            </i>
          </div>

          {film && !isFinale ? (
            <article className="mv-club-ticket">
              <span className="mv-club-ticket-stub" aria-hidden="true">
                ★
              </span>
              <div className="mv-club-ticket-body">
                <p className="mv-club-ticket-eyebrow">
                  {isLast
                    ? isFr
                      ? "Dernière porte · ce soir"
                      : "Last door · tonight"
                    : isFr
                      ? "Ce soir à l'affiche"
                      : "Tonight's screening"}
                </p>
                <h3>{film.title || film.name}</h3>
                <p className="mv-club-meta">
                  {(film.release_date || film.first_air_date || "").slice(0, 4)}
                  {" · "}
                  <span aria-hidden="true">★</span>{" "}
                  {typeof film.vote_average === "number" ? film.vote_average.toFixed(1) : "—"}
                </p>
                <Link className="mv-btn mv-btn-primary" href={`/movie/${film.id}`}>
                  {isFr ? "Regarder" : "Watch"}
                </Link>
              </div>
            </article>
          ) : (
            <div className="mv-club-finale">
              <h3>{isFr ? "Le club referme ses portes." : "The club closes its doors."}</h3>
              <p>
                {isFr
                  ? "Vingt-quatre portes se sont ouvertes, un film derrière chacune. Le calendrier ne se rouvre pas — mais la séance continue : le programme de fêtes reste à vous."
                  : "Twenty-four doors opened, one film behind each. The calendar won't reopen — but the screening goes on: the holiday programme is still yours."}
              </p>
              <Link href="/films" className="mv-section-link">
                {isFr ? "Tout le programme de fêtes" : "The full holiday programme"}
                <ArrowUpRight aria-hidden="true" />
              </Link>
            </div>
          )}

          <FirSprig className="mv-club-fir" berries={false} />
        </div>
      </div>
    </section>
  );
}
