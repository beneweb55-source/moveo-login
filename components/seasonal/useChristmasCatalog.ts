"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { fetchDataFromApi } from "@/utils/api";
import { useLanguage } from "@/context/LanguageContext";

/**
 * Catalogue de Noël — source unique partagée par le hero, la séance et le
 * rail : une recherche de mots-clés TMDB réels (« noël » / « christmas »)
 * puis un discover, mis en cache par langue pour la session.
 *
 * Si TMDB ne répond pas, le catalogue est vide : les composants s'effacent
 * plutôt que d'afficher des titres fabriqués.
 */

const subscribeSeasonal = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
};
const readSeasonal = () =>
  typeof document !== "undefined" && document.documentElement.classList.contains("is-seasonal");

type LangKey = "fr" | "en";

const cache = new Map<LangKey, any[]>();
const inflight = new Map<LangKey, Promise<any[]>>();

async function fetchChristmasCatalog(lang: LangKey): Promise<any[]> {
  const hit = cache.get(lang);
  if (hit) return hit;
  const pending = inflight.get(lang);
  if (pending) return pending;

  const task = (async () => {
    try {
      const queries = lang === "fr" ? ["noël", "christmas"] : ["christmas", "noël"];
      const keywordResults = await Promise.all(
        queries.map((q) => fetchDataFromApi("/search/keyword", { query: q }).catch(() => null))
      );
      const ids: string[] = [];
      keywordResults.forEach((res: any) => {
        const exact = (res?.results || []).find((k: any) =>
          ["noël", "noel", "christmas"].includes((k.name || "").toLowerCase())
        );
        if (exact && !ids.includes(String(exact.id))) ids.push(String(exact.id));
      });
      if (ids.length === 0) return [];

      const discover = await fetchDataFromApi("/discover/movie", {
        with_keywords: ids.slice(0, 2).join("|"),
        language: lang === "fr" ? "fr-FR" : "en-US",
        sort_by: "popularity.desc",
        "vote_count.gte": 40,
        "primary_release_date.lte": new Date().toISOString().split("T")[0],
      });
      const results = (discover?.results || []).filter(
        (m: any) => m.poster_path || m.backdrop_path
      );
      const catalog = results.slice(0, 24);
      cache.set(lang, catalog);
      return catalog;
    } catch {
      return [];
    } finally {
      inflight.delete(lang);
    }
  })();

  inflight.set(lang, task);
  return task;
}

/** Catalogue de Noël actif en saison, vide hors saison ou sans réponse TMDB. */
export function useChristmasCatalog() {
  const seasonal = useSyncExternalStore(subscribeSeasonal, readSeasonal, () => false);
  const { language } = useLanguage();
  const lang: LangKey = language === "fr" ? "fr" : "en";
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Hors saison, rien à charger : les consommateurs se rendent déjà null.
    if (!seasonal) return;
    let cancelled = false;
    fetchChristmasCatalog(lang).then((catalog) => {
      if (cancelled) return;
      setItems(catalog);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [seasonal, lang]);

  return { items, loading: seasonal && loading, active: seasonal };
}

export { fetchChristmasCatalog };
