"use client";

import Link from "next/link";
import { ArrowDown, Compass, Film, Clapperboard, Sparkles, Heart } from "lucide-react";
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
    fr: { title: "Anime", description: "Explorez les titres d’animation japonaise disponibles dans le catalogue.", eyebrow: "Univers animés" },
    en: { title: "Anime", description: "Explore Japanese animation titles available in the catalogue.", eyebrow: "Animated worlds" },
  },
  kdrama: {
    fr: { title: "K-Drama", description: "Parcourez les séries et films coréens présents dans le catalogue.", eyebrow: "Histoires coréennes" },
    en: { title: "K-Drama", description: "Browse Korean series and films currently represented in the catalogue.", eyebrow: "Korean stories" },
  },
};

const icons = { films: Film, series: Clapperboard, anime: Sparkles, kdrama: Heart };
const hrefs: Record<CatalogKind, string> = { films: "/films", series: "/series", anime: "/animes", kdrama: "/kdrama" };

export default function CatalogPageIntro({ kind }: { kind: CatalogKind }) {
  const { language } = useLanguage();
  const french = language === "fr";
  const text = copy[kind][french ? "fr" : "en"];
  const Icon = icons[kind];
  return (
    <section className={`moveo-catalog-intro moveo-catalog-intro-${kind}`} aria-labelledby="catalog-title">
      <div className="moveo-catalog-intro-inner">
        <div className="moveo-catalog-intro-copy">
          <div className="moveo-catalog-breadcrumb"><Link href="/">MOVEO</Link><span aria-hidden="true">/</span><span>{text.title}</span></div>
          <p className="moveo-catalog-eyebrow"><Icon aria-hidden="true" />{text.eyebrow}</p>
          <h1 id="catalog-title">{text.title}</h1>
          <p className="moveo-catalog-description">{text.description}</p>
        </div>
        <a className="moveo-catalog-jump" href="#catalog-results">
          <span>{french ? "Explorer les titres" : "Explore titles"}</span><ArrowDown aria-hidden="true" />
        </a>
        <div className="moveo-catalog-orbit" aria-hidden="true"><span /><span /><span /></div>
      </div>
    </section>
  );
}
