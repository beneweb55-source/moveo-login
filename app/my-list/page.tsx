"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ContentWrapper from "@/components/ContentWrapper";
import Image from "next/image";
import { Bookmark, Film, Loader2, Play, RotateCw, Trash2 } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

type ListEntry = { media_type: "movie" | "tv"; media_id: number; list_type: string; poster_path?: string | null; title?: string };

export default function MyList() {
  const [list, setList] = useState<ListEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [removeFailed, setRemoveFailed] = useState(false);
  const router = useRouter();
  const { t, language } = useLanguage();
  const french = language === "fr";

  useEffect(() => {
    let cancelled = false;
    const fetchList = async () => {
      setLoading(true);
      setLoadFailed(false);
      try {
        const res = await fetch('/api/user/list?list_type=watchlist');
        if (res.status === 401) {
          router.push('/login');
          return;
        }
        if (!res.ok) throw new Error(`List request failed: ${res.status}`);
        const data = await res.json();
        if (!cancelled) setList(Array.isArray(data.list) ? data.list : []);
      } catch (error) {
        console.error('Error fetching list:', error);
        if (!cancelled) setLoadFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchList();
    return () => { cancelled = true; };
  }, [router, attempt]);

  const removeFromList = async (mediaType: string, mediaId: number, listType: string) => {
    setRemoveFailed(false);
    try {
      const params = new URLSearchParams({ media_type: mediaType, media_id: String(mediaId), list_type: listType });
      const res = await fetch(`/api/user/list?${params}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`Remove request failed: ${res.status}`);
      setList(current => current.filter(item => !(item.media_type === mediaType && item.media_id === mediaId && item.list_type === listType)));
      window.dispatchEvent(new Event('list-updated'));
    } catch (error) {
      console.error('Error removing from list:', error);
      setRemoveFailed(true);
    }
  };

  return (
    <div className="moveo-list-page min-h-screen pt-24 pb-20">
      <ContentWrapper>
        <header className="moveo-library-heading">
          <div>
            <p className="moveo-page-eyebrow"><Bookmark size={14} aria-hidden="true" /> MOVEO <span aria-hidden="true">/</span> {french ? "Votre espace" : "Your space"}</p>
            <h1>{t.profile.myList}</h1>
            <p>{t.profile.myListDesc}</p>
          </div>
          {!loading && !loadFailed && <span className="moveo-library-count">{list.length} {french ? (list.length === 1 ? "titre enregistré" : "titres enregistrés") : (list.length === 1 ? "saved title" : "saved titles")}</span>}
        </header>

        {removeFailed && <p className="moveo-library-alert" role="alert">{french ? "Impossible de retirer ce titre. Réessaie." : "Could not remove this title. Please try again."}</p>}

        {loading ? (
          <div className="moveo-library-grid" aria-label={french ? "Chargement de votre liste" : "Loading your list"}>
            {Array.from({ length: 8 }, (_, index) => <div key={index} className="moveo-library-skeleton" aria-hidden="true" />)}
          </div>
        ) : loadFailed ? (
          <section className="moveo-library-state" role="alert">
            <span className="moveo-library-state-icon"><RotateCw aria-hidden="true" /></span>
            <h2>{french ? "Votre liste n’a pas pu être chargée" : "Your list could not be loaded"}</h2>
            <p>{french ? "Vérifie ta connexion, puis réessaie. Une erreur de chargement ne signifie pas que ta liste est vide." : "Check your connection and try again. A loading error does not mean your list is empty."}</p>
            <button type="button" onClick={() => setAttempt(value => value + 1)}><RotateCw size={16} aria-hidden="true" />{french ? "Réessayer" : "Try again"}</button>
          </section>
        ) : list.length === 0 ? (
          <section className="moveo-library-state">
            <span className="moveo-library-state-icon"><Bookmark aria-hidden="true" /></span>
            <h2>{t.profile.emptyList}</h2>
            <p>{french ? "Ajoute les titres que tu souhaites retrouver ici." : "Save titles you want to come back to and they will appear here."}</p>
            <Link href="/films">{t.cta.discover}</Link>
          </section>
        ) : (
          <div className="moveo-library-grid">
            {list.map((item) => {
              const href = `/${item.media_type}/${item.media_id}`;
              const posterUrl = item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : null;
              return (
                <article key={`${item.media_type}-${item.media_id}`} className="moveo-library-card group">
                  <Link href={href} className="moveo-library-card-link" aria-label={`${item.title || (french ? "Titre" : "Title")} — ${french ? "ouvrir la fiche" : "open details"}`}>
                    {posterUrl ? <Image src={posterUrl} alt="" fill sizes="(max-width: 640px) 44vw, (max-width: 1024px) 29vw, 18vw" className="moveo-library-poster" referrerPolicy="no-referrer" /> : <span className="moveo-library-no-poster"><Film aria-hidden="true" /></span>}
                    <span className="moveo-library-shade" aria-hidden="true" />
                    <span className="moveo-library-card-copy">
                      <span className="moveo-library-play"><Play size={17} fill="currentColor" aria-hidden="true" /></span>
                      <strong>{item.title || (french ? "Titre sans nom" : "Untitled")}</strong>
                      <small>{item.media_type === 'movie' ? t.nav.movies : t.nav.tvShows}</small>
                    </span>
                  </Link>
                  <button type="button" className="moveo-library-remove" onClick={() => removeFromList(item.media_type, item.media_id, item.list_type)} aria-label={`${t.actionButtons.removedFrom}: ${item.title || item.media_id}`} title={t.actionButtons.removedFrom}>
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </ContentWrapper>
    </div>
  );
}
