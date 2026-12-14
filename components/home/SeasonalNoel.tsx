"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import MovieCard from "@/components/MovieCard";
import { useLanguage } from "@/context/LanguageContext";
import { SnowEdge, ReelOrnament, FirSprig, TicketStub, GiftBow } from "@/components/seasonal/Deco";
import { useChristmasCatalog } from "@/components/seasonal/useChristmasCatalog";

/**
 * « LA SÉANCE DE MINUIT » — grande rubrique de fêtes, couche 2.
 *
 * Une séance imaginée pour les soirées de Noël : trois films offerts en
 * cadeau (ruban + nœud sur l'affiche), puis trois sous-rubriques éditoriaux
 * (hors-séance, petits matins, coffrets). Les titres viennent uniquement de
 * la recherche TMDB réelle (mots-clés « noël » / « christmas ») : si TMDB ne
 * répond pas, le module s'efface plutôt que de fabriquer une sélection.
 *
 * Animations : faisceaux de projecteurs (CSS), balançoire de bobine,
 * nœud de ruban qui grandit au survol — tout en transform/opacity.
 * Désactivé hors classe `is-seasonal` sur <html>.
 */

/** Notes éditoriales tournantes — jamais inventées sur les titres eux-mêmes. */
const HOOKS = {
  midnight: [
    "Quand la ville s'endort, la séance commence.",
    "Le dernier écran de la nuit vous attend.",
    "Noir, précis, impitoyable.",
    "Un final qui réveille.",
  ],
  morning: [
    "Le café est prêt, l'écran aussi.",
    "Un réveil en douceur, zéro spoiler.",
    "Matin paresseux, intrigue intacte.",
    "Rythme tranquille, plaisir sûr.",
  ],
  gifts: [
    "À ouvrir en famille, ruban compris.",
    "Pour rire aux éclats ensemble.",
    "Un cadeau qui se regarde deux fois.",
    "Le grand classique du 25.",
  ],
};

const isAnimation = (m: any): boolean => {
  const ids: any[] = m?.genre_ids || [];
  const genres: any[] = m?.genres || [];
  return (
    ids.includes(16) ||
    genres.some((g) => {
      const name = typeof g === "string" ? g : g?.name || g?.name_fr || "";
      return /animation|family|famille/i.test(name);
    })
  );
};

const noteFor = (pool: string[], i: number) => pool[i % pool.length];

const SeasonalNoel = () => {
  const { language } = useLanguage();
  const isFr = language === "fr";
  // Catalogue TMDB partagé (hero + séance + rail), mis en cache par langue.
  const { items: catalog, loading, active } = useChristmasCatalog();
  const items = catalog.filter((m: any) => m.poster_path);

  if (!active) return null;

  // --- Trio de la séance : les mieux notés du lot ---
  const byScore = [...items].sort(
    (a, b) => (b.vote_average || 0) - (a.vote_average || 0)
  );
  const midnight = byScore.slice(0, 3);
  const rest = byScore.slice(3);
  const gifts = rest.filter(isAnimation).slice(0, 5);
  const morning = rest.filter((m) => !gifts.includes(m)).slice(0, 5);
  const extras = rest.filter((m) => !gifts.includes(m)).slice(5, 10);

  const rubrics = [
    {
      key: "extras",
      title: isFr ? "Les hors-séance" : "The off-programme",
      note: isFr
        ? "Après la projection, quand même — pour ceux qui ne rentreront pas avant l'aube."
        : "After the screening, anyway — for those not heading home before dawn.",
      list: extras,
      pool: HOOKS.midnight,
    },
    {
      key: "morning",
      title: isFr ? "Le programme des petits matins" : "The early-morning programme",
      note: isFr
        ? "Réveils doux, café au lait, génériques à peine ouverts."
        : "Gentle wake-ups, milky coffee, credits barely opened.",
      list: morning,
      pool: HOOKS.morning,
    },
    {
      key: "gifts",
      title: isFr ? "Coffrets à ouvrir" : "Gift sets to unwrap",
      note: isFr
        ? "Pour rire, rêver ou pleurer ensemble — le ruban est déjà noué."
        : "To laugh, dream or cry together — the ribbon is already tied.",
      list: gifts,
      pool: HOOKS.gifts,
    },
  ].filter((r) => r.list.length >= 2);

  if (items.length === 0 && !loading) return null;

  return (
    <section className="mv-seasonal-band" aria-label={isFr ? "La séance de minuit" : "The midnight screening"}>
      <SnowEdge />
      <ReelOrnament />

      <div className="mv-band-motes" aria-hidden="true">
        {[
          { l: 9, t: 6, d: 11.5, dl: -2, s: 3 },
          { l: 17, t: 22, d: 14, dl: -7, s: 2 },
          { l: 26, t: 11, d: 9.5, dl: -4, s: 2.5 },
          { l: 34, t: 30, d: 13, dl: -11, s: 2 },
          { l: 41, t: 7, d: 10.5, dl: -1, s: 3 },
          { l: 47, t: 19, d: 15, dl: -6, s: 2 },
          { l: 55, t: 9, d: 12, dl: -9, s: 2.5 },
          { l: 62, t: 26, d: 10, dl: -3, s: 2 },
          { l: 69, t: 14, d: 14.5, dl: -12, s: 3 },
          { l: 76, t: 33, d: 11, dl: -5, s: 2 },
          { l: 83, t: 8, d: 13.5, dl: -8, s: 2.5 },
          { l: 90, t: 21, d: 9, dl: -10, s: 2 },
          { l: 14, t: 38, d: 12.5, dl: -13, s: 2 },
          { l: 87, t: 40, d: 10.8, dl: -2.5, s: 2.5 },
        ].map((m, i) => (
          <span
            key={i}
            style={{
              left: `${m.l}%`,
              top: `${m.t}%`,
              width: m.s,
              height: m.s,
              animationDuration: `${m.d}s`,
              animationDelay: `${m.dl}s`,
            }}
          />
        ))}
      </div>
      <div className="mv-seasonal-inner">
        {/* Bandeau d'ouverture */}
        <header className="flex flex-wrap items-end justify-between gap-6 mb-10">
          <div>
            <p className="mv-eyebrow">
              {isFr ? "Noël chez Moveo · 24 déc. → 6 jan." : "Christmas at Moveo · Dec 24 → Jan 6"}
            </p>
            <h2 className="mv-seasonal-title">
              {isFr ? (
                <>
                  LA SÉANCE <em>DE MINUIT</em>
                </>
              ) : (
                <>
                  THE <em>MIDNIGHT</em> SCREENING
                </>
              )}
            </h2>
            <p className="mv-seasonal-desc">
              {isFr
                ? "Trois films offerts en ruban, trois rituels pour les fêtes. Les titres viennent du catalogue — la séance, elle, commence quand la ville s'endort."
                : "Three films wrapped in ribbon, three holiday rituals. The titles come from the catalogue — the screening starts when the city falls asleep."}
            </p>
          </div>
          <TicketStub
            fr="HALL 01 · 24 DÉC · 00:30"
            en="SCREEN 01 · DEC 24 · 00:30"
          />
        </header>

        {/* Les trois cadeaux de la séance */}
        {loading ? (
          <div className="grid gap-6 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="mv-skeleton aspect-[2/3] w-full" />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 md:gap-8 md:grid-cols-3">
            {midnight.map((m, i) => (
              <article key={m.id} className="mv-seance mv-gift">
                <GiftBow className="mv-seancebow" />
                <div className="mv-gift-tag" aria-hidden="true">
                  <span className="mv-gift-string" />
                  <span className="mv-gift-tagbody">
                    <strong>{isFr ? "Offert" : "Compliments"}</strong>
                    <em>MOVEO</em>
                    <i className="mv-gift-seal">M</i>
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-3 mb-3">
                  <span className="mv-eyebrow">
                    {isFr ? "Ordre du soir" : "Evening order"} · N° 0{i + 1}
                  </span>
                  <span className="mv-eyebrow" style={{ color: "var(--amber)" }}>
                    ★ {typeof m.vote_average === "number" ? m.vote_average.toFixed(1) : "—"}
                  </span>
                </div>
                <MovieCard data={m} mediaType="movie" />
                <p className="mt-3 text-[12px] leading-relaxed text-[var(--muted)]">
                  {noteFor(HOOKS.midnight, i)}
                </p>
              </article>
            ))}
          </div>
        )}

        {items.length > 0 && (
          <>
            <div className="mv-section-rule my-12" aria-hidden="true" />

            {/* Sous-rubriques éditoriaux */}
            <div
              id="seance-rubriques"
              className={`grid gap-8 md:gap-10 ${
                rubrics.length === 1
                  ? "md:grid-cols-1 max-w-3xl"
                  : rubrics.length === 2
                    ? "md:grid-cols-2"
                    : "md:grid-cols-3"
              }`}
            >
              {rubrics.map((rubric) => (
                  <div key={rubric.key}>
                    <h3 className="flex items-center gap-2.5 text-2xl md:text-3xl font-semibold text-white tracking-tight">
                      <FirSprig className="mv-fir-inline" />
                      {rubric.title}
                    </h3>
                    <p className="mt-2 text-[13px] leading-relaxed text-[var(--muted)]">
                      {rubric.note}
                    </p>
                    <ul className="mt-4 space-y-3">
                      {rubric.list.map((m: any, i: number) => (
                        <li key={m.id} className="flex items-baseline gap-3">
                          <Link href={`/film/${m.id}`} className="mv-rubrique-link shrink-0">
                            {m.title || m.name}
                          </Link>
                          <span
                            className="flex-1 border-b border-dotted border-[var(--line)]"
                            aria-hidden="true"
                          />
                          <span className="mv-eyebrow shrink-0">
                            {typeof m.vote_average === "number" && m.vote_average > 0
                              ? `★ ${m.vote_average.toFixed(1)}`
                              : noteFor(rubric.pool, i).split("—")[0]}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
            </div>
          </>
        )}

        <div className="mt-12 flex items-center justify-between gap-6">
          <Link href="/films" className="mv-section-link">
            {isFr ? "Tout le programme de fêtes" : "The full holiday programme"}
            <ArrowUpRight aria-hidden="true" />
          </Link>
          <span className="mv-eyebrow" aria-hidden="true">
            {isFr ? "séance suivante : demain 00:30" : "next screening: tomorrow 00:30"}
          </span>
        </div>
      </div>

    </section>
  );
};

export default SeasonalNoel;
