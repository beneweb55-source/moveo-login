"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertTriangle, ArrowLeft, RotateCw } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { language } = useLanguage();
  const french = language === "fr";
  useEffect(() => {
    // Keep the UI actionable without printing the exception (which may contain
    // request details) into the user's console.
    console.error("[route] an unexpected rendering error occurred", error.digest || "no digest");
  }, [error]);

  return (
    <section className="moveo-system-state" aria-labelledby="route-error-title">
      <span className="moveo-system-icon"><AlertTriangle aria-hidden="true" /></span>
      <p className="moveo-page-eyebrow">MOVEO <span aria-hidden="true">/</span> {french ? "ERREUR" : "ERROR"}</p>
      <h1 id="route-error-title">{french ? "Un imprévu a interrompu cette page." : "Something interrupted this page."}</h1>
      <p>{french ? "Tu peux réessayer sans perdre ta navigation, ou revenir vers un espace de découverte." : "You can try again without losing your place, or return to discovery."}</p>
      <div className="moveo-system-actions">
        <button type="button" onClick={reset}><RotateCw size={16} aria-hidden="true" />{french ? "Réessayer" : "Try again"}</button>
        <Link href="/" className="secondary"><ArrowLeft size={16} aria-hidden="true" />{french ? "Retour à l’accueil" : "Back to home"}</Link>
      </div>
    </section>
  );
}
