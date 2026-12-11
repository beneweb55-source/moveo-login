"use client";

import Link from "next/link";
import { ArrowDown, Film, Clapperboard, Sparkles, Heart } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

type CatalogKind = "films" | "series" | "anime" | "kdrama";

const copy: Record<CatalogKind, { fr: { title: string; description: string; eyebrow: string }; en: { title: string; description: string; eyebrow: string } }> = {
  films: {
    fr: { title: "Films", description: "Parcourez les films du catalogue, puis affinez par genre et popularité.", eyebrow: "Le catalogue MOVEO" },
    en: { title: "Films", description: "Browse the movie catalogue, then narrow it down by genre and popularity.", eyebrow: "The MOVEO catalogue" },
  },
  series: {
    fr: { title: "Séries", description: "Trouvez votre prochaine série parmi les titres TV du catalogue.", eyebrow: "À suivre" },
    en: { title: "Series", description: "Find your next series among the TV titles in the catalogue.", eyebrow: "Your next series" },
  },
  anime: {
    fr: { title: "Anime", description: "Explorez les titres d'animation japonaise disponibles dans le catalogue.", eyebrow: "Univers animés" },
    en: { title: "Anime", description: "Explore Japanese animation titles available in the catalogue.", eyebrow: "Animated worlds" },
  },
  kdrama: {
    fr: { title: "K-Drama", description: "Parcourez les séries et films coréens présents dans le catalogue.", eyebrow: "Histoires coréennes" },
    en: { title: "K-Drama", description: "Browse Korean series and films currently represented in the catalogue.", eyebrow: "Korean stories" },
  },
};

const icons = { films: Film, series: Clapperboard, anime: Sparkles, kdrama: Heart };

/**
 * Tête de page catalogue : fil d'ariane mono, titre serif, description,
 * ancre vers les résultats. Décor sobre — aucune forme gratuite.
 */
export default function CatalogPageIntro({ kind }: { kind: CatalogKind }) {
  const { language } = useLanguage();
  const french = language === "fr";
  const text = copy[kind][french ? "fr" : "en"];
  const Icon = icons[kind];
  return (
    <section className="mv-catalog-intro" aria-labelledby="catalog-title">
      <div className="mv-stars" aria-hidden="true" />
      <div className="mv-catalog-intro-inner">
        <div className="mv-catalog-breadcrumb">
          <Link href="/">MOVEO</Link>
          <span aria-hidden="true">/</span>
          <span>{french ? "Catalogue" : "Catalogue"}</span>
          <span aria-hidden="true">/</span>
          <span>{text.title}</span>
        </div>
        <p className="mv-eyebrow mv-eyebrow-accent flex items-center gap-2"><Icon className="w-3.5 h-3.5" aria-hidden="true" />{text.eyebrow}</p>
        <h1 id="catalog-title" className="mt-3">{text.title}</h1>
        <p className="mv-catalog-description">{text.description}</p>
        <a className="mv-catalog-jump" href="#catalog-results">
          <span>{french ? "Explorer les titres" : "Explore titles"}</span><ArrowDown aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
