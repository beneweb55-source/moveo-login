"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { fetchDataFromApi } from "@/utils/api";
import { useLanguage } from "@/context/LanguageContext";

/** Franchises réellement présentes sur TMDB — recherchées, jamais inventées. */
const SAGA_QUERIES = ["Star Wars", "Harry Potter", "Le Seigneur des Anneaux", "Jurassic Park", "James Bond"];

/** Décennies : liens filtrés vers /explore/movie (paramètres from/to). */
const DECADES = [
  { from: 1980, to: 1989, fr: "années 80", en: "the 80s" },
  { from: 1990, to: 1999, fr: "années 90", en: "the 90s" },
  { from: 2000, to: 2009, fr: "années 2000", en: "the 2000s" },
  { from: 2010, to: 2019, fr: "années 2010", en: "the 2010s" },
];

/**
 * Réalisateurs dont on vérifie la filmographie à l'affichage :
 * un ID TMDB erroné ou une filmographie vide fait disparaître la
 * spotlight, jamais afficher de faux contenus.
 */
const DIRECTOR_CANDIDATES = [
  { id: 9339, fr: "Denis Villeneuve", en: "Denis Villeneuve" },
  { id: 131635, fr: "Christopher Nolan", en: "Christopher Nolan" },
  { id: 1032, fr: "Martin Scorsese", en: "Martin Scorsese" },
  { id: 6885, fr: "Hayao Miyazaki", en: "Hayao Miyazaki" },
];

const TileSkeleton = ({ className = "" }: { className?: string }) => (
  <div className={`mv-skeleton ${className}`} />
);

/**
 * « Univers & sagas » — mosaïque asymétrique :
 * tuiles sagas (collections TMDB réelles), tuiles décennies
 * (typographiques, liens filtrés), puis une spotlight réalisateur.
 */
const UniversMosaic = () => {
  const { language } = useLanguage();
  const isFr = language === "fr";
  const [sagas, setSagas] = useState<any[]>([]);
  const [director, setDirector] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        // Sagas : recherche de collections réelles, une par franchise.
        const sagaResults = await Promise.all(
          SAGA_QUERIES.map((q) =>
            fetchDataFromApi("/search/collection", { query: q, language: isFr ? "fr-FR" : "en-US" })
              .then((res: any) => res?.results?.[0] || null)
              .catch(() => null)
          )
        );
        const validSagas = sagaResults.filter(Boolean).slice(0, 5);

        // Spotlight réalisateur : premier ID dont la filmographie répond.
        let spot: any = null;
        for (const candidate of DIRECTOR_CANDIDATES) {
          try {
            const res = await fetchDataFromApi("/discover/movie", {
              with_people: String(candidate.id),
              language: isFr ? "fr-FR" : "en-US",
              sort_by: "vote_average.desc",
              "vote_count.gte": 120,
              without_genres: "16",
            });
            const movies = (res?.results || []).filter((m: any) => m.backdrop_path || m.poster_path);
            if (movies.length >= 3) {
              spot = { ...candidate, movies: movies.slice(0, 4) };
              break;
            }
          } catch {
            /* candidate suivant */
          }
        }

        if (!cancelled) {
          setSagas(validSagas);
          setDirector(spot);
          setLoading(false);
        }
      } catch {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [isFr]);

  const sectionTitle = isFr ? "Univers & sagas" : "Universes & sagas";
  const sectionSub = isFr ? "franchises, décennies, cinéastes" : "franchises, decades, filmmakers";

  // La première saga occupe 2×2 cellules (4), les autres 1 each ; les
  // décennies 1 each. On complète jusqu'à un multiple de 4 (colonnes).
  const mosaicCells =
    (sagas.length > 0 ? 4 + (sagas.length - 1) : 0) + DECADES.length;
  const mosaicFillers = (4 - (mosaicCells % 4)) % 4;

  return (
    <section className="moveo-rail mv-rail" aria-label={sectionTitle}>
      <div className="mv-section-head">
        <span className="mv-section-idx" aria-hidden="true">03</span>
        <h2 className="mv-section-title">{sectionTitle}</h2>
        <span className="mv-section-sub">{sectionSub}</span>
        <span className="mv-section-rule" aria-hidden="true" />
        <Link href="/explore/movie" className="mv-section-link">
          {isFr ? "Explorer" : "Explore"}
          <ArrowUpRight aria-hidden="true" />
        </Link>
      </div>

      <div className="mv-mosaic">
        {/* Sagas (collections réelles TMDB) */}
        {loading
          ? Array.from({ length: 3 }).map((_, i) => (
              <TileSkeleton key={`s${i}`} className={i === 0 ? "mv-tile-span2 mv-tile-row2" : ""} />
            ))
          : sagas.map((saga, i) => (
              <Link
                key={saga.id}
                href={`/search/${encodeURIComponent(saga.name)}`}
                className={`mv-tile ${i === 0 ? "mv-tile-span2 mv-tile-row2" : ""}`}
              >
                {saga.backdrop_path && (
                  <div className="mv-tile-media">
                    <Image
                      src={`https://image.tmdb.org/t/p/w780${saga.backdrop_path}`}
                      alt=""
                      fill
                      sizes={i === 0 ? "(max-width: 1000px) 100vw, 50vw" : "(max-width: 1000px) 50vw, 25vw"}
                      className="object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}
                <div className="mv-tile-body">
                  <div className="mv-tile-kicker">{isFr ? "Saga" : "Franchise"}</div>
                  <div className="mv-tile-title">{saga.name}</div>
                </div>
              </Link>
            ))}

        {/* Décennies : tuiles typographiques, aucun contenu fabriqué */}
        {DECADES.map((d) => (
          <Link
            key={d.from}
            href={`/explore/movie?from=${d.from}&to=${d.to}`}
            className="mv-tile mv-tile-decade"
          >
            <div className="mv-tile-body">
              <div className="mv-tile-kicker">{isFr ? "Décennie" : "Decade"}</div>
              <div className="mv-tile-decade-num">{d.from}s</div>
              <div className="mv-tile-decade-rule" aria-hidden="true" />
              <div className="mv-tile-meta">{isFr ? d.fr : d.en}</div>
            </div>
          </Link>
        ))}

        {/* Combleur : la mosaïque est une grille dense de 4 colonnes ; si une
            collection échoue en production, la dernière ligne reste pleine au
            lieu de laisser un trou. */}
        {Array.from({ length: mosaicFillers }).map((_, i) => (
          <Link key={`filler-${i}`} href="/explore/movie" className="mv-tile mv-tile-decade">
            <div className="mv-tile-body">
              <div className="mv-tile-kicker">{isFr ? "Catalogue" : "Catalogue"}</div>
              <div className="mv-tile-decade-num">→</div>
              <div className="mv-tile-decade-rule" aria-hidden="true" />
              <div className="mv-tile-meta">{isFr ? "Tous les titres" : "All titles"}</div>
            </div>
          </Link>
        ))}
      </div>

      {/* Spotlight réalisateur — filmographie réelle, masquée si vide */}
      {director && (
        <div className="mv-spotlight mt-[clamp(0.7rem,1.2vw,1.1rem)]">
          <div className="mv-spotlight-media">
            {director.movies[0]?.backdrop_path && (
              <Image
                src={`https://image.tmdb.org/t/p/w780${director.movies[0].backdrop_path}`}
                alt=""
                fill
                sizes="100vw"
                className="object-cover"
                referrerPolicy="no-referrer"
              />
            )}
          </div>
          <div className="mv-spotlight-body">
            <div>
              <div className="mv-eyebrow mv-eyebrow-accent">{isFr ? "Cinéaste" : "Filmmaker"}</div>
              <div className="font-display mt-2" style={{ fontSize: "clamp(1.8rem, 3.4vw, 3rem)", lineHeight: 1.02 }}>
                {isFr ? director.fr : director.en}
              </div>
              <p className="mt-3 text-sm leading-relaxed" style={{ color: "rgba(237,231,220,.72)", maxWidth: "44ch" }}>
                {isFr
                  ? "Une filmographie choisie parmi les titres les mieux notés du catalogue."
                  : "A curated filmography from the catalogue's highest-rated titles."}
              </p>
              <Link href={`/person/${director.id}`} className="mv-section-link mt-4 inline-flex">
                {isFr ? "Voir la filmographie" : "View filmography"}
                <ArrowUpRight aria-hidden="true" />
              </Link>
            </div>
            <div className="mv-spotlight-posters">
              {director.movies.slice(0, 4).map((m: any) => (
                <Link key={m.id} href={`/movie/${m.id}`} className="mv-poster">
                  <div className="mv-poster-frame">
                    {m.poster_path && (
                      <Image
                        src={`https://image.tmdb.org/t/p/w342${m.poster_path}`}
                        alt={m.title || m.name}
                        fill
                        sizes="(max-width: 860px) 40vw, 12vw"
                        className="object-cover"
                        referrerPolicy="no-referrer"
                      />
                    )}
                  </div>
                  <div className="mv-poster-info">
                    <div className="mv-poster-title">{m.title || m.name}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default UniversMosaic;
