"use client";

import { useSyncExternalStore, type CSSProperties } from "react";

/**
 * Bibliothèque décorative « CINÉMA × NOËL » — SVG originaux dessinés
 * pour MOVEO (aucun emoji, aucun clipart). Chaque composant se désactive
 * seul hors saison (classe `is-seasonal` sur <html> / MOVEO_SEASONAL).
 *
 * Hiérarchie décorative :
 *  - primaire   : <HangingOrnaments> (hero), <FilmStripLights>,
 *                 bande « La Séance de Minuit »
 *  - secondaire : <SnowEdge>, <FirSprig>, <ReelOrnament>, <GiftBow>
 *  - micro      : <FrostCorner>, marques CSS d'en-têtes de section
 */

const subscribeSeasonal = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
};
const readSeasonal = () =>
  typeof document !== "undefined" && document.documentElement.classList.contains("is-seasonal");

/** Vrai uniquement en saison (1 déc. → 6 jan. ou MOVEO_SEASONAL). */
export function useSeasonal() {
  return useSyncExternalStore(subscribeSeasonal, readSeasonal, () => false);
}

/* ------------------------------------------------------------------ */
/* 1. Ornements suspendus du hero — bobine, étoile, ampoule, clochette */
/* ------------------------------------------------------------------ */

type OrnamentKind = "reel" | "star" | "bulb" | "bell";

const ORNAMENTS: { left: string; thread: number; kind: OrnamentKind; dur: number; delay: number }[] = [
  { left: "62%", thread: 92, kind: "reel", dur: 6.4, delay: 0 },
  { left: "74%", thread: 156, kind: "star", dur: 7.2, delay: 0.9 },
  { left: "85%", thread: 74, kind: "bulb", dur: 5.8, delay: 0.4 },
  { left: "93%", thread: 128, kind: "bell", dur: 6.9, delay: 1.4 },
];

function OrnamentSvg({ kind }: { kind: OrnamentKind }) {
  const gold = "#e8a33d";
  const frost = "#f5f1e8";
  const red = "#e50914";
  if (kind === "reel") {
    return (
      <svg viewBox="0 0 36 48" width="36" height="48" aria-hidden="true">
        <circle cx="18" cy="12" r="3" fill="none" stroke={gold} strokeWidth="1.2" />
        <circle cx="18" cy="30" r="14" fill="rgba(10,10,11,0.55)" stroke={gold} strokeWidth="1.3" />
        <circle cx="18" cy="30" r="4.5" fill="none" stroke={gold} strokeWidth="1.1" />
        <circle cx="18" cy="30" r="1.8" fill={red} />
        {[0, 60, 120, 180, 240, 300].map((a) => {
          const r = (a * Math.PI) / 180;
          return (
            <line
              key={a}
              x1={18 + Math.cos(r) * 5.5}
              y1={30 + Math.sin(r) * 5.5}
              x2={18 + Math.cos(r) * 12.4}
              y2={30 + Math.sin(r) * 12.4}
              stroke={gold}
              strokeWidth="1"
              opacity="0.85"
            />
          );
        })}
        <path d="M30 36 q7 6 4 12" fill="none" stroke={gold} strokeWidth="1" opacity="0.6" />
      </svg>
    );
  }
  if (kind === "star") {
    return (
      <svg viewBox="0 0 36 48" width="36" height="48" aria-hidden="true">
        <path
          d="M18 16 l3.6 7.6 8.2 1.1 -6 5.8 1.5 8.2 -7.3 -4 -7.3 4 1.5 -8.2 -6 -5.8 8.2 -1.1 Z"
          fill="rgba(232,163,61,0.16)"
          stroke={gold}
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="27" r="1.4" fill={frost} opacity="0.9" />
        <path d="M18 16 v-4" stroke={gold} strokeWidth="1" opacity="0.5" />
      </svg>
    );
  }
  if (kind === "bulb") {
    return (
      <svg viewBox="0 0 36 48" width="36" height="48" aria-hidden="true" className="mv-orn-bulb">
        <path
          d="M18 14 c6.5 0 10 5.2 10 10.4 c0 4.2 -3.2 6.4 -4.4 8.6 h-11.2 c-1.2 -2.2 -4.4 -4.4 -4.4 -8.6 C8 19.2 11.5 14 18 14 Z"
          fill="rgba(242,209,141,0.2)"
          stroke={gold}
          strokeWidth="1.3"
        />
        <path d="M14.6 34.6 h6.8 M15.4 37.4 h5.2" stroke={gold} strokeWidth="1.4" strokeLinecap="round" />
        <path d="M15 24 q3 -4 6 0" fill="none" stroke="#ffe9b8" strokeWidth="1.1" opacity="0.95" />
        <circle cx="18" cy="24.5" r="6" fill="rgba(255,220,150,0.25)" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 48" width="36" height="48" aria-hidden="true">
      <path
        d="M18 13 c6.4 0 9.6 5.4 9.6 11.4 c0 4.4 -2.4 6.8 -3.6 8.4 h-12 c-1.2 -1.6 -3.6 -4 -3.6 -8.4 C8.4 18.4 11.6 13 18 13 Z"
        fill="rgba(10,10,11,0.5)"
        stroke={gold}
        strokeWidth="1.3"
      />
      <path d="M18 13 v-2.6" stroke={gold} strokeWidth="1.2" />
      <circle cx="18" cy="36" r="2.2" fill={red} />
      <path d="M13.5 22 q4.5 3.4 9 0" fill="none" stroke={frost} strokeWidth="1" opacity="0.75" />
    </svg>
  );
}

/** Corde + ornement, oscillation lente (transform-only, perf). */
export function HangingOrnaments() {
  const seasonal = useSeasonal();
  if (!seasonal) return null;
  return (
    <div className="mv-ornaments" aria-hidden="true">
      {ORNAMENTS.map((o) => (
        <div
          key={o.kind}
          className="mv-orn"
          style={
            {
              left: o.left,
              "--mv-thread": `${o.thread}px`,
              "--mv-sway-dur": `${o.dur}s`,
              animationDelay: `${o.delay}s`,
            } as CSSProperties
          }
        >
          <span className="mv-orn-thread" />
          <OrnamentSvg kind={o.kind} />
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Pellicule-lumière — bandeau de perforations + ampoules           */
/* ------------------------------------------------------------------ */

/**
 * Signature cinéma × fêtes : une bande de pellicule dont les
 * perforations encadrent une rangée d'ampoules qui s'allument en
 * séquence au chargement puis respirent doucement.
 */
export function FilmStripLights({ count = 24, className = "" }: { count?: number; className?: string }) {
  const seasonal = useSeasonal();
  if (!seasonal) return null;
  return (
    <div className={`mv-filmstrip ${className}`} aria-hidden="true">
      <span className="mv-filmstrip-holes" />
      <span className="mv-filmstrip-bulbs">
        {Array.from({ length: count }, (_, i) => (
          <i
            key={i}
            className={i % 3 === 0 ? "is-red" : i % 3 === 1 ? "is-gold" : "is-frost"}
            style={{ animationDelay: `${(i % 8) * 0.45 + Math.floor(i / 8) * 0.18}s` }}
          />
        ))}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Corniche de neige — accumulation organique sur un bord           */
/* ------------------------------------------------------------------ */

/** Scallop de neige seamless (320×34), étirable en preserveAspectRatio. */
export function SnowEdge({ flip = false }: { flip?: boolean }) {
  const seasonal = useSeasonal();
  if (!seasonal) return null;
  return (
    <svg
      className={`mv-snowedge${flip ? " is-flip" : ""}`}
      viewBox="0 0 320 34"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M0 34 V21 C18 10 40 7 64 13 C88 19 104 9 132 11 C160 13 178 4 208 9 C238 14 256 7 282 12 C298 15 312 18 320 21 V34 Z"
        fill="#eef2f8"
        opacity="0.94"
      />
      <path
        d="M0 34 V26 C22 18 46 16 70 20 C96 24 118 17 146 18 C176 19 196 13 226 16 C254 19 278 14 300 17 C310 18 316 20 320 22 V34 Z"
        fill="#ffffff"
        opacity="0.55"
      />
      <circle cx="64" cy="14" r="1.3" fill="#ffffff" />
      <circle cx="208" cy="10" r="1.1" fill="#ffffff" />
      <circle cx="282" cy="13" r="1" fill="#ffffff" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Branche de sapin givrée — composition de base (baies rouges)     */
/* ------------------------------------------------------------------ */

/** Branche horizontale : tige + aiguilles givrées + 3 baies MOVEO. */
export function FirSprig({ className = "", berries = true }: { className?: string; berries?: boolean }) {
  const seasonal = useSeasonal();
  if (!seasonal) return null;
  const needles: { x1: number; y1: number; x2: number; y2: number }[] = [];
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const x = 14 + t * 96;
    const y = 30 - t * 20;
    const len = 9 - t * 4.5;
    needles.push({ x1: x, y1: y, x2: x - len * 0.55, y2: y - len });
    needles.push({ x1: x, y1: y, x2: x - len * 0.35, y2: y + len * 0.85 });
  }
  return (
    <svg
      className={`mv-fir ${className}`}
      viewBox="0 0 128 40"
      width="128"
      height="40"
      aria-hidden="true"
    >
      <path d="M12 31 C46 29 84 21 118 7" fill="none" stroke="rgba(238,242,248,0.8)" strokeWidth="1.4" strokeLinecap="round" />
      {needles.map((n, i) => (
        <line
          key={i}
          x1={n.x1}
          y1={n.y1}
          x2={n.x2}
          y2={n.y2}
          stroke="rgba(238,242,248,0.66)"
          strokeWidth="1"
          strokeLinecap="round"
        />
      ))}
      <path d="M118 7 l6 -3 M118 7 l4 5" stroke="rgba(238,242,248,0.8)" strokeWidth="1.1" strokeLinecap="round" />
      {berries && (
        <g>
          <circle cx="10" cy="32" r="3" fill="#e50914" />
          <circle cx="17" cy="34.5" r="2.6" fill="#c40710" />
          <circle cx="12.5" cy="37.5" r="2.3" fill="#e50914" />
          <circle cx="9.2" cy="31.2" r="0.8" fill="rgba(255,255,255,0.75)" />
        </g>
      )}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Bobine ornamentale — grande décoration pendante (sections)       */
/* ------------------------------------------------------------------ */

export function ReelOrnament({ className = "" }: { className?: string }) {
  const seasonal = useSeasonal();
  if (!seasonal) return null;
  const gold = "#e8a33d";
  return (
    <svg className={`mv-reel-orn ${className}`} viewBox="0 0 90 150" width="90" height="150" aria-hidden="true">
      <line x1="45" y1="0" x2="45" y2="34" stroke="rgba(242,239,233,0.35)" strokeWidth="1" />
      <circle cx="45" cy="40" r="5" fill="none" stroke={gold} strokeWidth="1.4" />
      <circle cx="45" cy="86" r="40" fill="rgba(10,10,11,0.55)" stroke={gold} strokeWidth="1.6" />
      <circle cx="45" cy="86" r="13" fill="none" stroke={gold} strokeWidth="1.3" />
      <circle cx="45" cy="86" r="4.5" fill="#e50914" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
        const r = (a * Math.PI) / 180;
        return (
          <line
            key={a}
            x1={45 + Math.cos(r) * 15}
            y1={86 + Math.sin(r) * 15}
            x2={45 + Math.cos(r) * 36}
            y2={86 + Math.sin(r) * 36}
            stroke={gold}
            strokeWidth="1.1"
            opacity="0.9"
          />
        );
      })}
      {/* bande de pellicule qui s'échappe */}
      <path
        d="M78 108 q10 14 4 28 q-5 12 -16 14"
        fill="none"
        stroke={gold}
        strokeWidth="1.2"
        opacity="0.75"
      />
      <path
        d="M70 148 v-4 M74 146 v-4 M66 150 v-3"
        stroke="rgba(242,239,233,0.5)"
        strokeWidth="1"
      />
      <circle cx="45" cy="70" r="1.6" fill="#f5f1e8" opacity="0.8" />
      <path d="M30 66 a20 20 0 0 1 14 -8" fill="none" stroke="rgba(245,241,232,0.4)" strokeWidth="1" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 6. Nœud cadeau — ruban rouge liseré or pour les affiches-offrandes */
/* ------------------------------------------------------------------ */

export function GiftBow({ className = "" }: { className?: string }) {
  const seasonal = useSeasonal();
  if (!seasonal) return null;
  return (
    <svg className={`mv-giftbow ${className}`} viewBox="0 0 72 56" width="72" height="56" aria-hidden="true">
      <path
        d="M36 26 C28 14 12 12 8 22 C4 32 16 38 26 34 C31 32 34 29 36 26 Z"
        fill="#c40710"
        stroke="#e8a33d"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M36 26 C44 14 60 12 64 22 C68 32 56 38 46 34 C41 32 38 29 36 26 Z"
        fill="#e50914"
        stroke="#e8a33d"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M32 30 L22 50 L34 44 L36 52 L40 34" fill="#c40710" stroke="#e8a33d" strokeWidth="1.2" strokeLinejoin="round" />
      <ellipse cx="36" cy="27" rx="6" ry="5" fill="#e50914" stroke="#e8a33d" strokeWidth="1.4" />
      <circle cx="34" cy="25.5" r="1.4" fill="rgba(255,255,255,0.65)" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 7. Ticket-cadeau — « bon pour une séance » (rubrique spéciale)      */
/* ------------------------------------------------------------------ */

export function TicketStub({
  fr,
  en,
  className = "",
}: {
  fr: string;
  en: string;
  className?: string;
}) {
  const seasonal = useSeasonal();
  if (!seasonal) return null;
  return (
    <span className={`mv-ticket ${className}`} aria-hidden="true">
      <span className="mv-ticket-stub">★</span>
      <span className="mv-ticket-body">{fr}</span>
      <span className="mv-ticket-en">{en}</span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* 8. Coin de givre — micro-détail à découvrir (coin de section)      */
/* ------------------------------------------------------------------ */

export function FrostCorner({ className = "" }: { className?: string }) {
  const seasonal = useSeasonal();
  if (!seasonal) return null;
  const twigs = [
    "M4 4 L44 4 M4 4 L4 44",
    "M4 4 L30 30",
    "M16 4 L16 22 M4 16 L22 16",
    "M30 4 L30 16 M4 30 L16 30",
    "M30 4 L40 14 M4 30 L14 40",
    "M40 4 L40 12 M4 40 L12 40",
  ];
  return (
    <svg className={`mv-frost ${className}`} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      {twigs.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="rgba(214,230,250,0.55)" strokeWidth="1" strokeLinecap="round" />
      ))}
      <circle cx="16" cy="16" r="1.2" fill="rgba(230,242,255,0.8)" />
      <circle cx="30" cy="30" r="1" fill="rgba(230,242,255,0.7)" />
      <circle cx="40" cy="14" r="0.9" fill="rgba(230,242,255,0.6)" />
    </svg>
  );
}
