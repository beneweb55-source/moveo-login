"use client";

import Carousel from "@/components/Carousel";
import { useChristmasCatalog } from "@/components/seasonal/useChristmasCatalog";
import { useLanguage } from "@/context/LanguageContext";

/**
 * Rail « Films de Noël » — juste après la séance : les mêmes titres réels
 * que le reste de la rubrique (catalogue TMDB partagé, mis en cache),
 * présentés en affiches scrollables. Rendu seulement en saison.
 */
const ChristmasRail = () => {
  const { language } = useLanguage();
  const { items, loading, active } = useChristmasCatalog();

  if (!active) return null;
  if (!loading && items.length === 0) return null;

  return (
    <div className="mt-10 md:mt-14">
      <Carousel
        title={language === "fr" ? "Films de Noël" : "Christmas films"}
        subtitle={
          language === "fr"
            ? "à lancer dès les génériques de fêtes"
            : "to start the moment the holiday credits roll"
        }
        data={items}
        loading={loading}
        endpoint="movie"
        href="/films"
        viewLabel={language === "fr" ? "Tout voir" : "See all"}
      />
    </div>
  );
};

export default ChristmasRail;
