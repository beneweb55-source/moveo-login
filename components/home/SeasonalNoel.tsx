"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { fetchDataFromApi } from "@/utils/api";
import MovieCard from "@/components/MovieCard";
import { useLanguage } from "@/context/LanguageContext";

/**
 * « Noël au programme » — module saisonnier, strictement optionnel.
 *
 * Rendu uniquement si la classe `is-seasonal` est posée sur <html>
 * (décision serveur : date du 1er déc. au 6 jan. ou MOVEO_SEASONAL).
 * Les titres viennent d'une recherche de mots-clés TMDB réels
 * (« noël » / « christmas ») : si TMDB ne répond pas, le module
 * n'affiche rien plutôt que de fabriquer une sélection.
 */
// La classe `is-seasonal` vit sur <html> (décision serveur + bascule du
// layout) : on la lit comme un store externe plutôt que par un setState dans
// un effet — le composant suit ainsi aussi une bascule en cours de session.
const subscribeSeasonal = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
};
const readSeasonal = () => document.documentElement.classList.contains("is-seasonal");

const SeasonalNoel = () => {
  const { language } = useLanguage();
  const isFr = language === "fr";
  const active = useSyncExternalStore(subscribeSeasonal, readSeasonal, () => false);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;

    const load = async () => {
      try {
        const queries = isFr ? ["noël", "christmas"] : ["christmas", "noël"];
        const keywordResults = await Promise.all(
          queries.map((q) =>
            fetchDataFromApi("/search/keyword", { query: q }).catch(() => null)
          )
        );
        const ids: string[] = [];
        keywordResults.forEach((res: any) => {
          const exact = (res?.results || []).find((k: any) =>
            ["noël", "noel", "christmas"].includes((k.name || "").toLowerCase())
          );
          if (exact && !ids.includes(String(exact.id))) ids.push(String(exact.id));
        });
        if (ids.length === 0) {
          if (!cancelled) setLoading(false);
          return;
        }

        const discover = await fetchDataFromApi("/discover/movie", {
          with_keywords: ids.slice(0, 2).join("|"),
          language: isFr ? "fr-FR" : "en-US",
          sort_by: "popularity.desc",
          "vote_count.gte": 40,
          "primary_release_date.lte": new Date().toISOString().split("T")[0],
        });
        const results = (discover?.results || []).filter((m: any) => m.poster_path);
        if (!cancelled) {
          setItems(results.slice(0, 10));
          setLoading(false);
        }
      } catch {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [active, isFr]);

  if (!active || (items.length === 0 && !loading)) return null;

  return (
    <section className="mv-seasonal-band" aria-label={isFr ? "Noël au programme" : "Christmas programme"}>
      <div className="mv-seasonal-inner">
        <div className="mv-garland" aria-hidden="true"><span /><span /><span /></div>
        <div className="mv-section-head">
          <span className="mv-section-idx" aria-hidden="true" style={{ color: "#c2371c" }}>08</span>
          <h2 className="mv-seasonal-title">{isFr ? "Noël au programme" : "Christmas programme"}</h2>
          <span className="mv-section-rule" aria-hidden="true" style={{ background: "rgba(23,19,15,.16)" }} />
          <Link href="/films" className="mv-section-link">
            {isFr ? "Tout voir" : "See all"}
            <ArrowUpRight aria-hidden="true" />
          </Link>
        </div>
        <p className="mv-seasonal-desc">
          {isFr
            ? "Les films de fêtes du catalogue, réunis pour la saison — une sélection TMDB, actualisée avec le programme."
            : "The catalogue's holiday films, gathered for the season — a TMDB selection, kept in step with the programme."}
        </p>

        <div className="mt-6" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: "clamp(.8rem,1.4vw,1.35rem)" }}>
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="mv-skeleton aspect-[2/3] w-full" />)
            : items.map((m) => <MovieCard key={m.id} data={m} mediaType="movie" />)}
        </div>
      </div>
    </section>
  );
};

export default SeasonalNoel;
