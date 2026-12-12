"use client";

import Link from "next/link";
import { Logo } from "@/components/Logo";
import { useLanguage } from "@/context/LanguageContext";
import { SnowEdge, FirSprig, GarlandLights } from "@/components/seasonal/Deco";
import MidnightGift from "@/components/seasonal/MidnightGift";

/**
 * Pied de page — colonnes sobre sur encre, filets, mono pour les
 * intitulés. Aucune décoration : la page se termine comme un
 * programme imprimé se termine.
 */
const Footer = () => {
  const { t, language } = useLanguage();
  const french = language === "fr";
  const catalogue = [
    ["/films", french ? "Films" : "Movies"],
    ["/series", french ? "Séries" : "Series"],
    ["/animes", "Anime"],
    ["/kdrama", "K-Drama"],
    ["/turkiye", "Türkiye"],
  ];
  const explore = [
    ["/explore/movie", french ? "Explorer les films" : "Explore movies"],
    ["/explore/tv", french ? "Explorer les séries" : "Explore series"],
    ["/my-list", french ? "Ma liste" : "My list"],
  ];
  const informationalLabels = french
    ? ["Mentions légales", "Confidentialité", "À propos", "Blog", "FAQ"]
    : [t.footer.terms, t.footer.privacy, t.footer.about, t.footer.blog, t.footer.faq];

  return (
    <footer className="mv-footer">
      {/* Corniche de neige de saison (auto-désactivée hors is-seasonal) */}
      <SnowEdge />
      <div className="mv-footer-inner">
        <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr]">
          <div className="max-w-md">
            <div className="mv-garland" aria-hidden="true"><GarlandLights /></div>
            <Link href="/" className="inline-flex items-center gap-2 transition-opacity hover:opacity-80">
              <Logo />
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-6" style={{ color: "var(--muted)" }}>
              {t.footer.description}
            </p>
            <p className="mt-6 mv-eyebrow">© {new Date().getFullYear()} MOVEO</p>
          </div>
          <nav aria-label="Catalogues">
            <h2>{french ? "Catalogues" : "Catalogues"}</h2>
            <ul className="grid grid-cols-2 gap-x-5 gap-y-3">
              {catalogue.map(([href, label]) => (
                <li key={href}><Link href={href}>{label}</Link></li>
              ))}
            </ul>
          </nav>
          <nav aria-label={french ? "Explorer MOVEO" : "Explore MOVEO"}>
            <h2>{french ? "Explorer" : "Explore"}</h2>
            <ul className="grid gap-3">
              {explore.map(([href, label]) => (
                <li key={href}><Link href={href}>{label}</Link></li>
              ))}
            </ul>
            <p className="mt-5 text-xs leading-5" style={{ color: "var(--muted)" }}>
              {informationalLabels.join(" · ")}
            </p>
          </nav>
        </div>
        <div className="mv-footer-rule" aria-hidden="true" />
        <div className="flex items-center gap-4 flex-wrap">
          <p className="mv-eyebrow" style={{ letterSpacing: "0.14em" }}>
            {french ? "Le programme continue." : "The programme continues."}
          </p>
          <FirSprig className="mv-fir-footer" />
          <div className="ml-auto">
            <MidnightGift />
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
