"use client";

import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export default function NotFound() {
  const { language } = useLanguage();
  const french = language === "fr";
  return (
    <section className="moveo-system-state" aria-labelledby="not-found-title">
      <div className="moveo-system-mark" aria-hidden="true">404</div>
      <p className="moveo-page-eyebrow">MOVEO <span aria-hidden="true">/</span> {french ? "PAGE INTROUVABLE" : "PAGE NOT FOUND"}</p>
      <h1 id="not-found-title">{french ? "Cette histoire ne figure pas au programme." : "This story is not on the schedule."}</h1>
      <p>{french ? "La page recherchée n’existe pas ou a changé d’adresse. Repars d’un catalogue ou lance une recherche." : "The page you’re looking for doesn’t exist or has moved. Start with a catalogue or search again."}</p>
      <nav className="moveo-system-actions" aria-label={french ? "Navigation de secours" : "Recovery navigation"}>
        <Link href="/films"><Compass size={16} aria-hidden="true" />{french ? "Explorer les films" : "Explore films"}</Link>
        <Link href="/" className="secondary"><ArrowLeft size={16} aria-hidden="true" />{french ? "Retour à l’accueil" : "Back to home"}</Link>
      </nav>
    </section>
  );
}
