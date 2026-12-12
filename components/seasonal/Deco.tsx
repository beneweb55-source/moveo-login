"use client";

import { useId, useSyncExternalStore } from "react";

/**
 * Bibliothèque décorative « CINÉMA × NOËL » — matières travaillées :
 * papier, botanique, billets de séance. SVG originaux dessinés pour MOVEO
 * (aucun emoji, aucun clipart, aucun asset externe). Chaque composant se
 * désactive seul hors saison (classe `is-seasonal` sur <html> / MOVEO_SEASONAL).
 *
 * Reste au catalogue après la récupération artistique (phase 5) :
 *  - <FirSprig>  : brin de sapin (pied de page, séance)
 *  - <TicketStub>: billet de séance perforé (en-tête de la bande)
 *  - helpers     : useSeasonal, seeded (désage déterministe)
 *
 * L'essentiel du décor vit désormais dans la lumière : faisceaux de la
 * bande, poussière chaude, givre du hero (FrostPane), neige de fenêtre.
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

/** PRNG déterministe (mulberry32) — rendu stable entre renders et QA. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* 4. Branche de sapin organique — aiguilles en couches + neige        */
/* ------------------------------------------------------------------ */

/**
 * Branche botanique (170×60) : tige effilée, aiguilles en trois couches
 * de vert (ombre derrière, lumière devant), courbes irrégulières, neige
 * posée sur les faces supérieures, baies rouges en radial avec reflets.
 */
export function FirSprig({ className = "", berries = true }: { className?: string; berries?: boolean }) {
  const seasonal = useSeasonal();
  const uid = useId().replace(/:/g, "");
  if (!seasonal) return null;

  const rnd = seeded(20261211);
  const stem = (t: number) => ({
    x: 12 + t * 150,
    y: 47 - t * 36 - Math.sin(t * Math.PI) * 3,
  });
  type Needle = { d: string; w: number; c: string; o: number; layer: number };
  const needles: Needle[] = [];
  const greens = {
    back: ["#1e3223", "#243b28", "#1a2d20"],
    mid: ["#2f4f34", "#37593b", "#2a4730"],
    front: ["#4b7049", "#577e52", "#43653f"],
  };
  for (let n = 0; n < 20; n++) {
    const t = 0.06 + (n / 19) * 0.92;
    const p = stem(t);
    const p2 = stem(Math.min(1, t + 0.04));
    const tang = Math.atan2(p2.y - p.y, p2.x - p.x);
    const scale = 1 - t * 0.45;
    const layers: { name: keyof typeof greens; count: number; len: [number, number]; wid: [number, number] }[] = [
      { name: "back", count: 4, len: [13, 19], wid: [1.15, 1.5] },
      { name: "mid", count: 4, len: [12, 17], wid: [0.9, 1.2] },
      { name: "front", count: 3, len: [10, 15], wid: [0.7, 0.95] },
    ];
    layers.forEach((L, li) => {
      for (let k = 0; k < L.count; k++) {
        const up = k % 2 === 0 ? -1 : 1;
        const spread = (0.5 + rnd() * 0.75) * (k < L.count - 1 ? 1 : 0.6);
        const ang = tang + up * spread -0.15 + rnd() * 0.3;
        const len = (L.len[0] + rnd() * (L.len[1] - L.len[0])) * scale;
        const bend = (rnd() - 0.5) * 5;
        const x1 = p.x + (rnd() - 0.5) * 2;
        const y1 = p.y + (rnd() - 0.5) * 2 + li * 0.6;
        const x2 = x1 + Math.cos(ang) * len;
        const y2 = y1 + Math.sin(ang) * len;
        const cx = (x1 + x2) / 2 + bend * Math.sin(ang);
        const cy = (y1 + y2) / 2 - bend * Math.cos(ang) * 0.4;
        needles.push({
          d: `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
          w: L.wid[0] + rnd() * (L.wid[1] - L.wid[0]),
          c: greens[L.name][Math.floor(rnd() * 3)],
          o: li === 0 ? 0.75 : li === 1 ? 0.9 : 1,
          layer: li,
        });
      }
    });
  }
  needles.sort((a, b) => a.layer - b.layer);

  const caps = [0.14, 0.3, 0.46, 0.62, 0.78, 0.93].map((t) => {
    const p = stem(t);
    return { x: p.x, y: p.y - 5 - (1 - t) * 3, r: 4.6 - t * 1.6 };
  });

  return (
    <svg
      className={`mv-fir ${className}`}
      viewBox="0 0 170 60"
      width="170"
      height="60"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`fs${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#5d4a2f" />
          <stop offset="45%" stopColor="#4a5d3a" />
          <stop offset="100%" stopColor="#6b7f52" />
        </linearGradient>
        <linearGradient id={`fc${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="60%" stopColor="#f0f5fb" />
          <stop offset="100%" stopColor="#d4e0ee" />
        </linearGradient>
        <radialGradient id={`fb${uid}`} cx="34%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#ff5a63" />
          <stop offset="55%" stopColor="#e50914" />
          <stop offset="100%" stopColor="#8f060d" />
        </radialGradient>
        <filter id={`fd${uid}`} x="-15%" y="-15%" width="130%" height="140%">
          <feDropShadow dx="0" dy="2.4" stdDeviation="2.4" floodColor="#05070c" floodOpacity="0.5" />
        </filter>
      </defs>
      <g filter={`url(#fd${uid})`}>
        {/* tige */}
        <path
          d="M12 47 C62 44 118 32 162 11"
          fill="none"
          stroke={`url(#fs${uid})`}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M12 46.2 C62 43.2 118 31.2 162 10.4"
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="0.7"
          strokeLinecap="round"
        />
        {/* aiguilles, couche par couche */}
        {needles.map((n, i) => (
          <path
            key={i}
            d={n.d}
            fill="none"
            stroke={n.c}
            strokeWidth={n.w}
            strokeLinecap="round"
            opacity={n.o}
          />
        ))}
        {/* neige posée sur les faces supérieures */}
        {caps.map((c, i) => (
          <g key={`c${i}`}>
            <ellipse cx={c.x} cy={c.y + 1.6} rx={c.r + 1.4} ry={c.r * 0.5} fill="#16241a" opacity="0.4" />
            <ellipse cx={c.x} cy={c.y} rx={c.r} ry={c.r * 0.62} fill={`url(#fc${uid})`} />
            <ellipse cx={c.x - c.r * 0.25} cy={c.y - c.r * 0.22} rx={c.r * 0.5} ry={c.r * 0.3} fill="#ffffff" opacity="0.9" />
            {i % 2 === 0 && (
              <circle cx={c.x + c.r * 0.55} cy={c.y + c.r * 0.55} r="0.9" fill="#eef4fa" />
            )}
          </g>
        ))}
        {/* baies rouges */}
        {berries && (
          <g>
            <ellipse cx="13" cy="49" rx="7.6" ry="4.4" fill="#0d1310" opacity="0.55" />
            <circle cx="10.4" cy="47.4" r="3.6" fill={`url(#fb${uid})`} />
            <circle cx="17.4" cy="49.8" r="3.1" fill={`url(#fb${uid})`} />
            <circle cx="12.8" cy="53.4" r="2.7" fill={`url(#fb${uid})`} />
            <circle cx="9.4" cy="46.4" r="1" fill="rgba(255,255,255,0.85)" />
            <circle cx="16.6" cy="49" r="0.8" fill="rgba(255,255,255,0.7)" />
            <path d="M8.4 49.6 a3.6 3.6 0 0 0 4.4 2.6" fill="none" stroke="rgba(90,4,10,0.5)" strokeWidth="0.8" />
          </g>
        )}
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 8. Ticket-cadeau — papier texturé, dorure, perforation              */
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

