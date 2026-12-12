"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Film, Clapperboard, Sparkles, Heart, Globe2, CalendarDays } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { FilmStripLights } from "@/components/seasonal/Deco";

const destinations = [
  { href: "/explore/movie", icon: Compass, label: { fr: "Explorer", en: "Explore" } },
  { href: "/films", icon: Film, label: { fr: "Films", en: "Movies" } },
  { href: "/series", icon: Clapperboard, label: { fr: "Séries", en: "Series" } },
  { href: "/animes", icon: Sparkles, label: { fr: "Anime", en: "Anime" } },
  { href: "/kdrama", icon: Heart, label: { fr: "K-Drama", en: "K-Drama" } },
  { href: "/turkiye", icon: Globe2, label: { fr: "Turquie", en: "Türkiye" } },
  { href: "/my-list", icon: CalendarDays, label: { fr: "Ma liste", en: "My list" } },
];

/**
 * Bande programme : la ligne de navigation du jour, sous le hero.
 * Une seule ligne, filets haut/bas, destinations réelles uniquement.
 */
export default function DiscoveryRail() {
  const { language } = useLanguage();
  const pathname = usePathname();
  const isFrench = language === "fr";

  return (
    <nav className="moveo-programme" aria-label={isFrench ? "Programme du jour" : "Today's programme"}>
      <FilmStripLights />
      <div className="moveo-programme-inner">
        <span className="moveo-programme-label">{isFrench ? "Le programme" : "The programme"}</span>
        {destinations.map(({ href, icon: Icon, label }) => (
          <Link
            key={href}
            href={href}
            className="moveo-programme-link"
            aria-current={pathname === href || (href !== "/" && pathname.startsWith(href)) ? "page" : undefined}
          >
            <Icon aria-hidden="true" />
            <span>{isFrench ? label.fr : label.en}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
