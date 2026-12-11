"use client";

import Link from "next/link";
import { Compass, Film, Clapperboard, Sparkles, Heart, Globe2 } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

const destinations = [
  { href: "/explore/movie", icon: Compass, label: { fr: "Explorer", en: "Explore" } },
  { href: "/films", icon: Film, label: { fr: "Films", en: "Movies" } },
  { href: "/series", icon: Clapperboard, label: { fr: "Séries", en: "Series" } },
  { href: "/animes", icon: Sparkles, label: { fr: "Anime", en: "Anime" } },
  { href: "/kdrama", icon: Heart, label: { fr: "K-Drama", en: "K-Drama" } },
  { href: "/turkiye", icon: Globe2, label: { fr: "Turquie", en: "Türkiye" } },
];

export default function DiscoveryRail() {
  const { language } = useLanguage();
  const isFrench = language === "fr";

  return (
    <nav className="moveo-discovery-rail" aria-label={isFrench ? "Explorer le catalogue" : "Explore the catalogue"}>
      <div className="moveo-discovery-inner">
        <div className="moveo-discovery-intro">
          <span className="moveo-discovery-kicker">{isFrench ? "À vous de choisir" : "Find your next watch"}</span>
          <span className="moveo-discovery-caption">{isFrench ? "Parcourir par univers" : "Browse by collection"}</span>
        </div>
        <div className="moveo-discovery-links">
          {destinations.map(({ href, icon: Icon, label }) => (
            <Link key={href} href={href} className="moveo-discovery-link">
              <Icon aria-hidden="true" />
              <span>{isFrench ? label.fr : label.en}</span>
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
