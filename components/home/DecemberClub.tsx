"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { useChristmasCatalog } from "@/components/seasonal/useChristmasCatalog";
import { soundtrack } from "@/components/audio/winterSoundtrack";

/**
 * « THE DECEMBER MOVIE CLUB » — calendrier de l'Avent cinéphile.
 *
 * Vingt-quatre portes de papier, du 1er au 24 décembre. Les portes des jours
 * passés laissent entrevoir leur affiche, la porte du jour pulse en or et
 * s'ouvre au clic (une clochette douce), les portes à venir restent givrées.
 * Chaque porte révèle un film du catalogue TMDB de Noël — même source que le
 * hero et le rail. Hors saison ou sans catalogue, la rubrique s'efface.
 *
 * Concept narratif de la saison : « Moveo devient un cinéma magique » —
 * chaque soir de décembre, une porte, un film.
 */

const Snowflake = () => (
  <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
    <g stroke="rgba(238, 242, 248, 0.9)" strokeWidth="1" strokeLinecap="round">
      <path d="M6 1 v10 M1.7 3.5 l8.6 5 M10.3 3.5 l-8.6 5" />
      <path d="M6 3.4 l-1.4 -1.4 M6 3.4 l1.4 -1.4 M6 8.6 l-1.4 1.4 M6 8.6 l1.4 1.4" />
    </g>
  </svg>
);

export default function DecemberClub() {
  const { items, loading, active } = useChristmasCatalog();
  const { language } = useLanguage();
  const isFr = language === "fr";
  const [selected, setSelected] = useState<number | null>(null);

  if (!active || loading) return null;
  const films = items.filter((m: any) => m.poster_path);
  if (films.length < 6) return null;

  const now = new Date();
  const isDecember = now.getMonth() === 11;
  const today = isDecember ? Math.min(now.getDate(), 24) : 24;
  const filmFor = (day: number) => films[((day - 1) * 7 + day) % films.length];
  const chosen = selected != null && selected <= today ? filmFor(selected) : null;

  const openDoor = (day: number) => {
    if (day > today) return;
    soundtrack.playSfx(day === today ? "bell" : "tick");
    setSelected(day);
  };

  const doorLabel = (day: number) => {
    const base = isFr ? `Porte du ${day} décembre` : `Door ${day} December`;
    if (day > today) return isFr ? `${base}, fermée` : `${base}, closed`;
    if (day === today) return isFr ? `${base}, aujourd'hui` : `${base}, today`;
    if (selected === day) return isFr ? `${base}, ouverte` : `${base}, open`;
    return isFr ? `${base}, ouvrir` : `${base}, open it`;
  };

  return (
    <section className="mv-club" aria-labelledby="mv-club-title">
      <div className="mv-club-head">
        <p className="mv-eyebrow">The December Movie Club</p>
        <h2 id="mv-club-title">
          {isFr ? "Une porte, chaque soir" : "A door, every night"}
        </h2>
        <p className="mv-club-lead">
          {isFr
            ? "Tout au long de décembre, le club ouvre une porte : un film choisi pour la soirée, à regarder quand la ville s'endort."
            : "Throughout December, the club opens a door: a film picked for the evening, to watch as the city falls asleep."}
        </p>
      </div>

      <div className="mv-club-body">
        <ol className="mv-club-grid">
          {Array.from({ length: 24 }, (_, i) => i + 1).map((day) => {
            const locked = day > today;
            const seen = day < today;
            const isSelected = selected === day;
            const poster = !locked
              ? `https://image.tmdb.org/t/p/w92${filmFor(day).poster_path}`
              : null;
            return (
              <li key={day}>
                <button
                  type="button"
                  className={
                    `mv-door${day === today ? " is-today" : ""}` +
                    `${seen ? " is-seen" : ""}${locked ? " is-locked" : ""}` +
                    `${isSelected ? " is-selected" : ""}`
                  }
                  disabled={locked}
                  aria-pressed={isSelected}
                  aria-label={doorLabel(day)}
                  onClick={() => openDoor(day)}
                >
                  <span className="mv-door-back" aria-hidden="true">
                    {poster && (
                      <Image
                        src={poster}
                        alt=""
                        fill
                        sizes="110px"
                        className="object-cover"
                        referrerPolicy="no-referrer"
                      />
                    )}
                  </span>
                  <span className="mv-door-face">
                    <span className="mv-door-num">{day}</span>
                    {day === today && (
                      <span className="mv-door-today">
                        {isFr ? "aujourd'hui" : "today"}
                      </span>
                    )}
                    {locked && (
                      <span className="mv-door-lock">
                        <Snowflake />
                      </span>
                    )}
                    <span className="mv-door-micro" aria-hidden="true">
                      {isFr ? "Entrée" : "Admit one"}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <aside className="mv-club-panel" aria-live="polite">
          {chosen ? (
            <div className="mv-club-card">
              <div className="mv-club-poster">
                <Image
                  src={`https://image.tmdb.org/t/p/w342${chosen.poster_path}`}
                  alt=""
                  fill
                  sizes="(max-width: 768px) 130px, 190px"
                  className="object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="mv-club-cardinfo">
                <p className="mv-eyebrow">
                  {isFr ? `Porte ${selected} · ${selected === today ? "ce soir" : "à revoir"}` : `Door ${selected} · ${selected === today ? "tonight" : "rewatch"}`}
                </p>
                <h3>{chosen.title || chosen.name}</h3>
                <p className="mv-club-meta">
                  {(chosen.release_date || chosen.first_air_date || "").slice(0, 4)}
                  {" · "}
                  {isFr ? "séance du club" : "club screening"}
                </p>
                <Link className="mv-btn mv-btn-primary" href={`/movie/${chosen.id}`}>
                  {isFr ? "Regarder" : "Watch"}
                </Link>
              </div>
            </div>
          ) : (
            <p className="mv-club-hint">
              {isFr
                ? "Choisis une porte du club — celle du jour s'ouvre ce soir."
                : "Pick a club door — today's opens tonight."}
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}
