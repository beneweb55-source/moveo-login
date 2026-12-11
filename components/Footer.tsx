"use client";

import Link from "next/link";
import { Logo } from "@/components/Logo";
import { useLanguage } from "@/context/LanguageContext";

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
    <footer className="moveo-footer mt-20 border-t border-white/10 bg-[#080a09] pb-24 pt-12 md:pb-8 md:pt-16">
      <div className="mx-auto grid w-full max-w-[1480px] gap-10 px-5 sm:px-8 lg:grid-cols-[1.4fr_1fr_1fr] lg:px-12">
        <div className="max-w-md">
          <Link href="/" className="inline-flex items-center gap-2 transition-opacity hover:opacity-80"><Logo /></Link>
          <p className="mt-5 max-w-sm text-sm leading-6 text-white/50">{t.footer.description}</p>
          <p className="mt-6 text-[11px] tracking-wide text-white/65">© {new Date().getFullYear()} MOVEO</p>
        </div>
        <nav aria-label={french ? "Catalogues" : "Catalogues"}>
          <h2 className="mb-4 text-xs font-bold uppercase tracking-[.18em] text-white/75">{french ? "Catalogues" : "Catalogues"}</h2>
          <ul className="grid grid-cols-2 gap-x-5 gap-y-3 text-sm text-white/50">
            {catalogue.map(([href, label]) => <li key={href}><Link className="transition-colors hover:text-white" href={href}>{label}</Link></li>)}
          </ul>
        </nav>
        <nav aria-label={french ? "Explorer MOVEO" : "Explore MOVEO"}>
          <h2 className="mb-4 text-xs font-bold uppercase tracking-[.18em] text-white/75">{french ? "Explorer" : "Explore"}</h2>
          <ul className="grid gap-3 text-sm text-white/50">
            {explore.map(([href, label]) => <li key={href}><Link className="transition-colors hover:text-white" href={href}>{label}</Link></li>)}
            <li className="pt-2 text-xs leading-5 text-white/60">{informationalLabels.join(" · ")}</li>
          </ul>
        </nav>
      </div>
    </footer>
  );
};

export default Footer;
