"use client";

import { useState, useId, useSyncExternalStore, type CSSProperties } from "react";
import { soundtrack } from "@/components/audio/winterSoundtrack";

/**
 * Bibliothèque décorative « CINÉMA × NOËL » — matières travaillées :
 * neige volume+grain, laiton brossé, verre, satin, botanique. SVG
 * originaux dessinés pour MOVEO (aucun emoji, aucun clipart, aucun asset
 * externe). Chaque composant se désactive seul hors saison (classe
 * `is-seasonal` sur <html> / MOVEO_SEASONAL).
 *
 * Hiérarchie décorative :
 *  - primaire   : <HangingOrnaments> (hero), <FilmStripLights>,
 *                 bande « La Séance de Minuit »
 *  - secondaire : <SnowEdge>, <GarlandLights>, <FirSprig>, <ReelOrnament>,
 *                 <GiftBow>
 *  - micro      : <FrostCorner>, <TicketStub>, marques CSS d'en-têtes
 *
 * Techniques par matière : dégradés multi-arrêts (verre, laiton, satin),
 * feTurbulence (grain de neige), ombres portées douces (feGaussianBlur),
 * sphères lumineuses en radial-gradient (halos), profondeur par couches
 * (aiguilles sombres derrière, éclairées devant).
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
/* 1. Ornements suspendus du hero — verre, laiton, étoile, cloche      */
/* ------------------------------------------------------------------ */

type OrnamentKind = "reel" | "star" | "bulb" | "bell" | "bauble";

const ORNAMENTS: { left: string; thread: number; kind: OrnamentKind; dur: number; delay: number }[] = [
  { left: "56%", thread: 74, kind: "bauble", dur: 7.6, delay: 0.6 },
  { left: "66%", thread: 118, kind: "reel", dur: 6.4, delay: 0 },
  { left: "76%", thread: 168, kind: "star", dur: 7.2, delay: 0.9 },
  { left: "86%", thread: 84, kind: "bulb", dur: 5.8, delay: 0.4 },
  { left: "94%", thread: 140, kind: "bell", dur: 6.9, delay: 1.4 },
];

/** Sphère lumineuse projetée derrière l'ampoule (matière de lumière). */
function LightPool() {
  return <span className="mv-orn-pool" aria-hidden="true" />;
}

function OrnamentSvg({ kind }: { kind: OrnamentKind }) {
  const uid = useId().replace(/:/g, "");
  if (kind === "reel") {
    // Bobine de laiton : disque bronze, rayons effilés, moyeu laqué,
    // neige posée sur le rebord supérieur, queue de pellicule satinée.
    return (
      <svg viewBox="0 0 44 60" width="44" height="60" aria-hidden="true">
        <defs>
          <radialGradient id={`re${uid}`} cx="38%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#3a3126" />
            <stop offset="55%" stopColor="#191512" />
            <stop offset="100%" stopColor="#0c0a09" />
          </radialGradient>
          <linearGradient id={`rg${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f6d799" />
            <stop offset="35%" stopColor="#e8a33d" />
            <stop offset="70%" stopColor="#a9742a" />
            <stop offset="100%" stopColor="#7a5320" />
          </linearGradient>
          <linearGradient id={`rh${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff5a63" />
            <stop offset="55%" stopColor="#e50914" />
            <stop offset="100%" stopColor="#8f060d" />
          </linearGradient>
          <linearGradient id={`rf${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#2c2620" />
            <stop offset="45%" stopColor="#57504a" />
            <stop offset="55%" stopColor="#8d847b" />
            <stop offset="100%" stopColor="#38312b" />
          </linearGradient>
          <linearGradient id={`snowcap${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#d9e5f2" />
          </linearGradient>
        </defs>
        <circle cx="22" cy="17" r="3.4" fill="none" stroke="url(#rg)" strokeWidth="1.6" />
        <circle cx="22" cy="38" r="17" fill={`url(#re)`} stroke={`url(#rg)`} strokeWidth="2.2" />
        <circle cx="22" cy="38" r="5.4" fill="none" stroke={`url(#rg)`} strokeWidth="1.6" />
        {[0, 60, 120, 180, 240, 300].map((a) => {
          const r = (a * Math.PI) / 180;
          return (
            <line
              key={a}
              x1={22 + Math.cos(r) * 6.6}
              y1={38 + Math.sin(r) * 6.6}
              x2={22 + Math.cos(r) * 14.6}
              y2={38 + Math.sin(r) * 14.6}
              stroke={`url(#rg)`}
              strokeWidth="1.7"
              strokeLinecap="round"
              opacity="0.92"
            />
          );
        })}
        {[0, 60, 120, 180, 240, 300].map((a) => {
          const r = ((a + 30) * Math.PI) / 180;
          return (
            <circle
              key={`h${a}`}
              cx={22 + Math.cos(r) * 10.6}
              cy={38 + Math.sin(r) * 10.6}
              r="2.1"
              fill="#070605"
              stroke="rgba(246,215,153,0.35)"
              strokeWidth="0.5"
            />
          );
        })}
        <circle cx="22" cy="38" r="3.1" fill={`url(#rh)`} />
        <circle cx="21" cy="36.9" r="0.9" fill="rgba(255,255,255,0.75)" />
        {/* queue de pellicule satinée */}
        <path
          d="M36 46 q8 7 4.5 13.5 q-3 5.5 -10 6"
          fill="none"
          stroke={`url(#rf)`}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <path
          d="M36.6 46.6 q7.4 6.6 4.2 12.6"
          fill="none"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="0.8"
          strokeLinecap="round"
        />
        {/* neige posée sur le rebord */}
        <path
          d="M9.5 30.5 q4.5 -4 10 -3.4 q6 0.6 10.5 -1.6 q4 2.6 4.6 6.4 q-6 -3.4 -12.5 -2.6 q-7 0.8 -12.6 1.2 Z"
          fill={`url(#snowcap${uid})`}
          opacity="0.96"
        />
        <circle cx="22" cy="24.4" r="1" fill="#ffffff" opacity="0.9" />
      </svg>
    );
  }
  if (kind === "star") {
    // Étoile laiton brossé : bandes de brossage, biseau clair/sombre,
    // rubis central, pointe givrée.
    return (
      <svg viewBox="0 0 44 60" width="44" height="60" aria-hidden="true">
        <defs>
          <linearGradient id={`st${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffe6b0" />
            <stop offset="22%" stopColor="#e8a33d" />
            <stop offset="40%" stopColor="#f8d893" />
            <stop offset="58%" stopColor="#c98a34" />
            <stop offset="78%" stopColor="#f0c274" />
            <stop offset="100%" stopColor="#96682a" />
          </linearGradient>
          <radialGradient id={`ru${uid}`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ff7078" />
            <stop offset="55%" stopColor="#d40a14" />
            <stop offset="100%" stopColor="#7d040b" />
          </radialGradient>
        </defs>
        <path
          d="M22 12 l4.6 9.6 10.4 1.4 -7.6 7.3 1.9 10.4 -9.3 -5.1 -9.3 5.1 1.9 -10.4 -7.6 -7.3 10.4 -1.4 Z"
          fill={`url(#st)`}
          stroke="rgba(90,60,18,0.7)"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path
          d="M22 12 l4.6 9.6 10.4 1.4 -7.6 7.3 1.9 10.4 -9.3 -5.1"
          fill="none"
          stroke="rgba(255,244,214,0.55)"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <circle cx="22" cy="27.5" r="2.6" fill={`url(#ru)`} stroke="rgba(90,60,18,0.6)" strokeWidth="0.7" />
        <circle cx="21.2" cy="26.7" r="0.8" fill="rgba(255,255,255,0.8)" />
        <path d="M17.5 16.5 q4.5 -39 -1.4" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1" strokeLinecap="round" />
        {/* petite neige sur la pointe */}
        <path d="M18.6 14.4 q3.4 -3.4 6.8 -1.6 q-2.4 2.2 -6.8 1.6 Z" fill="#f4f8fd" opacity="0.95" />
      </svg>
    );
  }
  if (kind === "bulb") {
    // Ampoule suspendue : verre ambré, filament, capuchon laiton, halo.
    return (
      <svg viewBox="0 0 44 60" width="44" height="60" aria-hidden="true" className="mv-orn-bulb">
      <defs>
        <radialGradient id={`bl${uid}`} cx="34%" cy="30%" r="78%">
          <stop offset="0%" stopColor="#fff7e0" />
          <stop offset="35%" stopColor="#ffe4a8" />
          <stop offset="70%" stopColor="#f6c468" />
          <stop offset="100%" stopColor="#caa04a" />
        </radialGradient>
        <linearGradient id={`cap${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f2cd8b" />
          <stop offset="50%" stopColor="#c99745" />
          <stop offset="100%" stopColor="#7c5a24" />
        </linearGradient>
      </defs>
      <circle cx="22" cy="34" r="16" fill="rgba(255,205,130,0.14)" />
      <path
        d="M22 20 c7.4 0 11.6 6 11.6 12 c0 4.6 -3.4 7.2 -4.8 9.8 h-13.6 c-1.4 -2.6 -4.8 -5.2 -4.8 -9.8 C10.4 26 14.6 20 22 20 Z"
        fill={`url(#bl)`}
        stroke="rgba(146,104,40,0.8)"
        strokeWidth="1"
      />
      <path d="M17.6 44.2 h8.8 M18.8 47.4 h6.4" stroke={`url(#cap)`} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M18.4 32 q3.6 -5 7.2 0" fill="none" stroke="#fff3cf" strokeWidth="1.4" strokeLinecap="round" opacity="0.95" />
      <path d="M22 32 v3.4" stroke="#fff3cf" strokeWidth="1.2" opacity="0.9" />
      <ellipse cx="17.4" cy="27.4" rx="2.6" ry="4.4" transform="rotate(-24 17.4 27.4)" fill="rgba(255,255,255,0.75)" />
      <circle cx="26.8" cy="25.6" r="1.1" fill="rgba(255,255,255,0.6)" />
      </svg>
    );
  }
  if (kind === "bauble") {
    // Boule de Noël : verre laqué rouge, reflet d'environnement,
    // capuchon métallique, cristal de givre dessus.
    return (
      <svg viewBox="0 0 44 60" width="44" height="60" aria-hidden="true">
        <defs>
          <radialGradient id={`ba${uid}`} cx="34%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#ff6d74" />
            <stop offset="28%" stopColor="#ef1d27" />
            <stop offset="62%" stopColor="#c40710" />
            <stop offset="88%" stopColor="#7f040b" />
            <stop offset="100%" stopColor="#560307" />
          </radialGradient>
          <linearGradient id={`mt${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f6d799" />
            <stop offset="55%" stopColor="#c99745" />
            <stop offset="100%" stopColor="#6e4f1f" />
          </linearGradient>
        </defs>
        <path d="M22 14.5 a1.6 1.6 0 0 1 1.6 1.6 v2.4 h-3.2 v-2.4 a1.6 1.6 0 0 1 1.6 -1.6 Z" fill={`url(#mt)`} />
        <rect x="18.4" y="18.4" width="7.2" height="5" rx="1.2" fill={`url(#mt)`} />
        <path d="M19.6 19.4 v3 M22 19.4 v3 M24.4 19.4 v3" stroke="rgba(90,62,20,0.55)" strokeWidth="0.7" />
        <circle cx="22" cy="37" r="15.4" fill={`url(#ba)`} />
        <ellipse cx="16.6" cy="30.4" rx="4.6" ry="6.8" transform="rotate(-28 16.6 30.4)" fill="rgba(255,255,255,0.5)" />
        <ellipse cx="27.6" cy="43.6" rx="5.4" ry="3" transform="rotate(-30 27.6 43.6)" fill="rgba(255,190,120,0.28)" />
        <path d="M12.4 40.4 a15.4 15.4 0 0 0 8.6 9.6" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1.6" strokeLinecap="round" />
        {/* neige posée sur l'épaule */}
        <path
          d="M11.6 29.4 q4 -4.6 9.6 -4.4 q6.4 0.2 11 -2.4 q3.4 3 3.8 7 q-6.6 -3.6 -13.6 -2.8 q-7.2 0.8 -10.8 2.6 Z"
          fill="#f2f7fc"
          opacity="0.97"
        />
        <path d="M13.4 30.6 q4.6 -3.4 9.4 -3.2" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    );
  }
  // Clochette laiton : corps dégradé, bouche sombre, battant, givre.
  return (
    <svg viewBox="0 0 44 60" width="44" height="60" aria-hidden="true">
      <defs>
        <linearGradient id={`be${uid}`} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0%" stopColor="#ffe2a6" />
          <stop offset="30%" stopColor="#e8a33d" />
          <stop offset="62%" stopColor="#b37c2e" />
          <stop offset="100%" stopColor="#6e4d1f" />
        </linearGradient>
        <radialGradient id={`bi${uid}`} cx="50%" cy="20%" r="80%">
          <stop offset="0%" stopColor="#3d2c12" />
          <stop offset="100%" stopColor="#171006" />
        </radialGradient>
      </defs>
      <path d="M22 13.5 v3.4" stroke={`url(#be)`} strokeWidth="2" strokeLinecap="round" />
      <circle cx="22" cy="12" r="2.4" fill="none" stroke={`url(#be)`} strokeWidth="1.6" />
      <path
        d="M22 17 c7.6 0 11.8 7 11.8 14.6 c0 5 -2.6 8.4 -4.4 10.6 h-14.8 c-1.8 -2.2 -4.4 -5.6 -4.4 -10.6 C10.2 24 14.4 17 22 17 Z"
        fill={`url(#be)`}
      />
      <ellipse cx="22" cy="42.2" rx="11.8" ry="3.6" fill={`url(#bi)`} />
      <path d="M13.6 33.6 q3.4 2.4 6.6 2.8" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.4" strokeLinecap="round" />
      <ellipse cx="22" cy="45.4" rx="3" ry="2.6" fill={`url(#be${uid})`} />
      <path d="M15.5 21.5 q6.5 -413 -0.6" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M14.4 22.6 q4 -3.4 8.4 -3" fill="#f2f7fc" opacity="0.95" />
    </svg>
  );
}

/** Corde + ornement, oscillation lente (transform-only, perf). */
export function HangingOrnaments() {
  const seasonal = useSeasonal();
  const [plucked, setPlucked] = useState<string | null>(null);
  if (!seasonal) return null;
  const pluck = (kind: string) => {
    if (plucked === kind) return;
    setPlucked(kind);
    soundtrack.playSfx("tick");
    window.setTimeout(() => setPlucked((cur) => (cur === kind ? null : cur)), 1500);
  };
  return (
    <div className="mv-ornaments" aria-hidden="true">
      {ORNAMENTS.map((o) => (
        <div
          key={o.kind}
          className={`mv-orn${plucked === o.kind ? " is-plucked" : ""}`}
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
          {o.kind === "bulb" && <LightPool />}
          <span className="mv-orn-hit" onClick={() => pluck(o.kind)}>
            <OrnamentSvg kind={o.kind} />
          </span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Pellicule-lumière — bande perforée + ampoules en verre           */
/* ------------------------------------------------------------------ */

/**
 * Signature cinéma × fêtes : bande de pellicule (matière papier photo,
 * biseaux) dont les perforations encadrent des ampoules en verre posées
 * dans des douilles de laiton — allumage en séquence puis respiration.
 */
export function FilmStripLights({ count = 20, className = "" }: { count?: number; className?: string }) {
  const seasonal = useSeasonal();
  if (!seasonal) return null;
  return (
    <div className="mv-filmstrip-wrap">
      <div className={`mv-filmstrip ${className}`} aria-hidden="true">
        <span className="mv-filmstrip-holes" />
        <span className="mv-filmstrip-bulbs">
          {Array.from({ length: count }, (_, i) => (
            <i
              key={i}
              className={i % 3 === 0 ? "is-red" : i % 3 === 1 ? "is-gold" : "is-frost"}
              style={{ animationDelay: `${(i % 7) * 0.5 + Math.floor(i / 7) * 0.22}s` }}
            />
          ))}
        </span>
      </div>
      <SnowDust />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Corniche de neige — volume, grain, ombre portée                  */
/* ------------------------------------------------------------------ */

/**
 * Couche de neige déposée (640×46) : masse organique à deux contours
 * irréguliers, dégradé froid avec ventre translucide, grain feTurbulence,
 * ombre de contact bleutée sous les festons, éclats scintillants.
 */
export function SnowEdge({ flip = false }: { flip?: boolean }) {
  const seasonal = useSeasonal();
  const uid = useId().replace(/:/g, "");
  if (!seasonal) return null;
  // Deux courbes indépendantes : attachement en haut, dessous profondément festonné.
  const topPts: [number, number][] = [];
  const botPts: [number, number][] = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const x = t * 640;
    const ty = 12 + Math.sin(t * Math.PI * 3.1 + 0.7) * 7.5 + Math.sin(t * Math.PI * 7.4 + 2.2) * 3.6;
    let by =
      30 +
      Math.sin(t * Math.PI * 2.3 + 1.6) * 8.5 +
      Math.sin(t * Math.PI * 5.1 + 0.3) * 5.2 +
      Math.sin(t * Math.PI * 10.6 + 2.8) * 2.6;
    // langues de neige qui pendent localement
    for (const xk of [90, 300, 520]) {
      by += 7.5 * Math.exp(-Math.pow((x - xk) / 40, 2));
    }
    topPts.push([x, Math.max(3, Math.min(24, ty))]);
    botPts.push([x, Math.max(17, Math.min(45, by))]);
  }
  const chain = (pts: [number, number][], start: "M" | "L") => {
    let d = `${start}${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x, y] = pts[i];
      const [nx, ny] = pts[i + 1];
      d += ` Q${x.toFixed(1)} ${y.toFixed(1)} ${((x + nx) / 2).toFixed(1)} ${((y + ny) / 2).toFixed(1)}`;
    }
    const last = pts[pts.length - 1];
    d += ` L${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
    return d;
  };
  const topPath = chain(topPts, "M");
  const body = topPath + chain([...botPts].reverse(), "L") + " Z";
  return (
    <svg
      className={`mv-snowedge${flip ? " is-flip" : ""}`}
      viewBox="0 0 640 46"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`sb${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="30%" stopColor="#f7fafd" />
          <stop offset="62%" stopColor="#e4ecf6" />
          <stop offset="86%" stopColor="#d0dfef" />
          <stop offset="100%" stopColor="#bfd2e7" />
        </linearGradient>
        <filter id={`sh${uid}`} x="-20%" y="-40%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="3.4" />
        </filter>
        <filter id={`sg${uid}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="2" seed="7" result="n" />
          <feColorMatrix in="n" type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncA type="table" tableValues="0 0.26 0.7" />
          </feComponentTransfer>
        </filter>
        <linearGradient id={`su${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(110,143,185,0)" />
          <stop offset="55%" stopColor="rgba(104,137,180,0.32)" />
          <stop offset="100%" stopColor="rgba(74,106,154,0.62)" />
        </linearGradient>
        <clipPath id={`sc${uid}`}>
          <path d={body} />
        </clipPath>
      </defs>
      {/* ombre de contact sous la masse */}
      <path d={body} fill="rgba(7,11,20,0.55)" transform="translate(0 5)" filter={`url(#sh${uid})`} />
      {/* masse de neige */}
      <path d={body} fill={`url(#sb${uid})`} />
      {/* grain granuleux */}
      <g clipPath={`url(#sc${uid})`}>
        <rect x="0" y="0" width="640" height="46" filter={`url(#sg${uid})`} opacity="0.7" />
      </g>
      {/* couronne lumineuse sur le dessus */}
      <path
        d={topPath}
        fill="none"
        stroke="#ffffff"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.8"
        filter={`url(#sh${uid})`}
      />
      {/* creux froids dans l'épaisseur */}
      <g fill="#8fb0d4" opacity="0.5" filter={`url(#sh${uid})`}>
        <ellipse cx="120" cy="33" rx="30" ry="5" />
        <ellipse cx="330" cy="35" rx="36" ry="5.4" />
        <ellipse cx="540" cy="32" rx="30" ry="5" />
      </g>
      {/* ombrage intérieur le long du dessous */}
      <rect x="0" y="24" width="640" height="22" fill={`url(#su${uid})`} clipPath={`url(#sc${uid})`} />
      {/* éclats */}
      <g fill="#ffffff">
        <path d="M150 24 l1.1 3.1 3.1 1.1 -3.1 1.1 -1.1 3.1 -1.1 -3.1 -3.1 -1.1 3.1 -1.1 Z" opacity="0.95" />
        <path d="M406 21 l0.9 2.6 2.6 0.9 -2.6 0.9 -0.9 2.6 -0.9 -2.6 -2.6 -0.9 2.6 -0.9 Z" opacity="0.85" />
        <path d="M574 26 l0.8 2.3 2.3 0.8 -2.3 0.8 -0.8 2.3 -0.8 -2.3 -2.3 -0.8 2.3 -0.8 Z" opacity="0.9" />
        <circle cx="84" cy="24" r="0.9" opacity="0.8" />
        <circle cx="300" cy="20" r="1" opacity="0.75" />
        <circle cx="488" cy="23" r="0.9" opacity="0.8" />
      </g>
    </svg>
  );
}

/** Fine neige posée (neige de bord) — pour la pellicule du programme. */
export function SnowDust() {
  const seasonal = useSeasonal();
  const uid = useId().replace(/:/g, "");
  if (!seasonal) return null;
  return (
    <svg className="mv-snowdust" viewBox="0 0 640 14" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`sd${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="70%" stopColor="#eef4fa" />
          <stop offset="100%" stopColor="#d5e2f0" />
        </linearGradient>
      </defs>
      <path
        d="M0 14 V7 C30 3 60 9 96 6 C134 3 164 8 204 5 C244 2 276 8 318 5 C360 2 392 8 434 5 C474 2 508 8 550 5 C590 3 618 7 640 5 V14 Z"
        fill={`url(#sd${uid})`}
      />
      <path
        d="M0 14 V9 C34 6 64 11 102 8 C142 5 172 10 212 7 C254 4 286 10 328 7 C370 4 402 10 444 7 C486 4 518 10 560 7 C600 5 622 8 640 7 V14 Z"
        fill="#ffffff"
        opacity="0.5"
      />
      <circle cx="180" cy="7" r="0.8" fill="#ffffff" />
      <circle cx="452" cy="6" r="0.7" fill="#ffffff" />
    </svg>
  );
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
/* 5. Bobine ornamentale — laiton + neige (grande pendante)            */
/* ------------------------------------------------------------------ */

export function ReelOrnament({ className = "" }: { className?: string }) {
  const seasonal = useSeasonal();
  const uid = useId().replace(/:/g, "");
  if (!seasonal) return null;
  return (
    <svg className={`mv-reel-orn ${className}`} viewBox="0 0 96 156" width="96" height="156" aria-hidden="true">
      <defs>
        <radialGradient id={`rr${uid}`} cx="38%" cy="30%" r="78%">
          <stop offset="0%" stopColor="#42382c" />
          <stop offset="55%" stopColor="#1b1712" />
          <stop offset="100%" stopColor="#0b0a08" />
        </radialGradient>
        <linearGradient id={`rg${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f9dfa8" />
          <stop offset="32%" stopColor="#e8a33d" />
          <stop offset="68%" stopColor="#a9742a" />
          <stop offset="100%" stopColor="#75501e" />
        </linearGradient>
        <linearGradient id={`rh${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff6d74" />
          <stop offset="55%" stopColor="#e50914" />
          <stop offset="100%" stopColor="#8f060d" />
        </linearGradient>
        <linearGradient id={`rf${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#2e2822" />
          <stop offset="45%" stopColor="#5c544c" />
          <stop offset="55%" stopColor="#988e84" />
          <stop offset="100%" stopColor="#3a332c" />
        </linearGradient>
        <linearGradient id={`rs${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#d9e5f2" />
        </linearGradient>
        <filter id={`rd${uid}`} x="-20%" y="-15%" width="140%" height="135%">
          <feDropShadow dx="0" dy="6" stdDeviation="7" floodColor="#04060b" floodOpacity="0.55" />
        </filter>
      </defs>
      <g filter={`url(#rd${uid})`}>
        <line x1="48" y1="0" x2="48" y2="34" stroke="rgba(242,239,233,0.4)" strokeWidth="1.2" />
        <circle cx="48" cy="40" r="5.4" fill="none" stroke={`url(#rg${uid})`} strokeWidth="1.8" />
        <circle cx="48" cy="90" r="42" fill={`url(#rr${uid})`} stroke={`url(#rg${uid})`} strokeWidth="2.6" />
        <circle cx="48" cy="90" r="13.6" fill="none" stroke={`url(#rg${uid})`} strokeWidth="2" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
          const r = (a * Math.PI) / 180;
          return (
            <line
              key={a}
              x1={48 + Math.cos(r) * 15.6}
              y1={90 + Math.sin(r) * 15.6}
              x2={48 + Math.cos(r) * 37.6}
              y2={90 + Math.sin(r) * 37.6}
              stroke={`url(#rg${uid})`}
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.94"
            />
          );
        })}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
          const r = ((a + 22.5) * Math.PI) / 180;
          return (
            <circle
              key={`h${a}`}
              cx={48 + Math.cos(r) * 26.6}
              cy={90 + Math.sin(r) * 26.6}
              r="5.2"
              fill="#070605"
              stroke="rgba(249,223,168,0.32)"
              strokeWidth="0.8"
            />
          );
        })}
        <circle cx="48" cy="90" r="7.4" fill={`url(#rh${uid})`} />
        <circle cx="46" cy="87.8" r="2.2" fill="rgba(255,255,255,0.75)" />
        {/* neige posée sur le rebord */}
        <path
          d="M13 76 q7 -818 -7.6 q12 -1.4 23 -6.4 q9 4 14.6 10.6 q-11 -6 -24 -4.6 q-14 1.6 -31.6 8 Z"
          fill={`url(#rs${uid})`}
        />
        <path d="M17 74.6 q9 -5.4 19.6 -6.4" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
        {/* pellicule qui s'échappe */}
        <path
          d="M82 116 q11 15 5 30 q-5.6 13 -17.6 15"
          fill="none"
          stroke={`url(#rf${uid})`}
          strokeWidth="4.4"
          strokeLinecap="round"
        />
        <path d="M83 117.6 q10 13.6 4.6 27.4" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1" strokeLinecap="round" />
        <g stroke="rgba(242,239,233,0.55)" strokeWidth="1.2">
          <path d="M74 152 v-4 M79.6 149.6 v-4 M69 154.6 v-3.4" />
        </g>
        <path d="M30 70 a24 24 0 0 1 17 -9.4" fill="none" stroke="rgba(245,241,232,0.45)" strokeWidth="1.4" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 6. Guirlande lumineuse — câble en caténaire + ampoules verre/laiton */
/* ------------------------------------------------------------------ */

/**
 * Guirlande du pied de page (480×76) : câble retombé en chaînette avec
 * relief et reflet, cinq ampoules (douille laiton, verre teinté, filament,
 * halo, projection de lumière), mottes de neige irrégulières posées sur
 * le câble. Allumage séquentiel puis respiration douce.
 */
export function GarlandLights() {
  const seasonal = useSeasonal();
  const uid = useId().replace(/:/g, "");
  const [wave, setWave] = useState(false);
  if (!seasonal) return null;

  // Chaînette quadratique : P0, contrôle, P1
  const P0 = { x: 8, y: 16 };
  const C = { x: 240, y: 64 };
  const P1 = { x: 472, y: 13 };
  const at = (t: number) => ({
    x: (1 - t) * (1 - t) * P0.x + 2 * t * (1 - t) * C.x + t * t * P1.x,
    y: (1 - t) * (1 - t) * P0.y + 2 * t * (1 - t) * C.y + t * t * P1.y,
  });
  const cable = `M${P0.x} ${P0.y} Q${C.x} ${C.y} ${P1.x} ${P1.y}`;
  const bulbs = [
    { t: 0.1, hue: "amber", id: "g1" },
    { t: 0.3, hue: "red", id: "g2" },
    { t: 0.5, hue: "cream", id: "g3" },
    { t: 0.7, hue: "amber", id: "g4" },
    { t: 0.9, hue: "red", id: "g5" },
  ] as const;
  const clumps = [0.2, 0.4, 0.6, 0.8];

  const glass: Record<string, { a: string; b: string; c: string; glow: string }> = {
    amber: { a: "#fff7e0", b: "#ffdd93", c: "#e8a33d", glow: "rgba(255,204,120,0.4)" },
    red: { a: "#ffe3e4", b: "#ff6b71", c: "#d40a14", glow: "rgba(255,90,99,0.36)" },
    cream: { a: "#ffffff", b: "#eef2fa", c: "#b9c6dc", glow: "rgba(226,236,252,0.34)" },
  };

  return (
    <svg
      className={`mv-garland-svg${wave ? " is-waving" : ""}`}
      viewBox="0 0 480 76"
      aria-hidden="true"
      onClick={() => {
        if (wave) return;
        setWave(true);
        window.setTimeout(() => setWave(false), 1800);
      }}
    >
      <defs>
        <linearGradient id={`ca${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3a3a40" />
          <stop offset="50%" stopColor="#17171b" />
          <stop offset="100%" stopColor="#0a0a0c" />
        </linearGradient>
        <linearGradient id={`so${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f2ce8c" />
          <stop offset="55%" stopColor="#c99745" />
          <stop offset="100%" stopColor="#6e4f1f" />
        </linearGradient>
        {Object.entries(glass).map(([k, g]) => (
          <radialGradient key={k} id={`gl-${k}${uid}`} cx="34%" cy="28%" r="80%">
            <stop offset="0%" stopColor={g.a} />
            <stop offset="45%" stopColor={g.b} />
            <stop offset="100%" stopColor={g.c} />
          </radialGradient>
        ))}
        {Object.entries(glass).map(([k, g]) => (
          <radialGradient key={`h${k}`} id={`ha-${k}${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={g.glow} />
            <stop offset="55%" stopColor={g.glow.replace(/[\d.]+\)$/, "0.16)")} />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
        ))}
        <linearGradient id={`sn${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#dde8f4" />
        </linearGradient>
        <filter id={`gb${uid}`} x="-30%" y="-30%" width="160%" height="180%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
      </defs>

      {/* halo doux global derrière le câble */}
      <ellipse cx="240" cy="46" rx="215" ry="26" fill="rgba(255,196,116,0.05)" />

      {/* câble : corps + relief + reflet */}
      <path d={cable} fill="none" stroke={`url(#ca${uid})`} strokeWidth="3" strokeLinecap="round" />
      <path d={cable} fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="0.8" strokeLinecap="round" transform="translate(0 -0.9)" />
      {/* crochets d'ancrage */}
      <circle cx={P0.x} cy={P0.y} r="2.6" fill="none" stroke={`url(#so${uid})`} strokeWidth="1.6" />
      <circle cx={P1.x} cy={P1.y} r="2.6" fill="none" stroke={`url(#so${uid})`} strokeWidth="1.6" />

      {/* mottes de neige posées sur le câble */}
      {clumps.map((t) => {
        const p = at(t);
        const w = 9 + ((t * 100) % 3) * 2;
        return (
          <g key={`cl${t}`}>
            <ellipse cx={p.x} cy={p.y - 3.4} rx={w} ry={3.4} fill={`url(#sn${uid})`} />
            <ellipse cx={p.x - w * 0.3} cy={p.y - 4.6} rx={w * 0.5} ry="1.8" fill="#ffffff" opacity="0.95" />
            <ellipse cx={p.x} cy={p.y + 1.4} rx={w * 0.8} ry="1.4" fill="rgba(6,10,18,0.4)" />
          </g>
        );
      })}

      {/* ampoules */}
      {bulbs.map((b) => {
        const p = at(b.t);
        const g = glass[b.hue];
        return (
          <g key={b.id} className={`mv-gb ${b.id}`}>
            {/* projection de lumière sur le fond */}
            <ellipse cx={p.x} cy={p.y + 26} rx="17" ry="8.5" fill={`url(#ha-${b.hue}${uid})`} opacity="0.32" />
            {/* halo */}
            <circle cx={p.x} cy={p.y + 14} r="17" fill={`url(#ha-${b.hue}${uid})`} className="mv-gb-halo" />
            {/* douille laiton */}
            <rect x={p.x - 3.4} y={p.y - 1.6} width="6.8" height="6" rx="1.4" fill={`url(#so${uid})`} />
            <path d={`M${p.x - 2.2} ${p.y - 0.6} v4 M${p.x} ${p.y - 0.6} v4 M${p.x + 2.2} ${p.y - 0.6} v4`} stroke="rgba(80,54,16,0.55)" strokeWidth="0.7" />
            {/* verre */}
            <path
              d={`M${p.x} ${p.y + 4.4} c4.6 0 7.2 3.6 7.2 7.6 c0 3.2 -2.2 4.8 -3.46.4 h-7.6 c-1.2 -1.6 -3.4 -3.2 -3.4 -6.4 c0 -4 2.6 -7.6 7.2 -7.6 Z`}
              fill={`url(#gl-${b.hue}${uid})`}
              stroke="rgba(0,0,0,0.35)"
              strokeWidth="0.7"
              className="mv-gb-glass"
            />
            {/* filament */}
            <path
              d={`M${p.x - 1.8} ${p.y + 11.4} q1.8 -2.6 3.6 0`}
              fill="none"
              stroke="#fff6da"
              strokeWidth="1"
              strokeLinecap="round"
              opacity="0.95"
            />
            {/* reflets du verre */}
            <ellipse
              cx={p.x - 2.4}
              cy={p.y + 8.6}
              rx="1.4"
              ry="2.4"
              transform={`rotate(-26 ${p.x - 2.4} ${p.y + 8.6})`}
              fill="rgba(255,255,255,0.8)"
            />
            <circle cx={p.x + 2.6} cy={p.y + 7.6} r="0.7" fill="rgba(255,255,255,0.55)" />
          </g>
        );
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 7. Nœud cadeau — satin rouge liseré or                              */
/* ------------------------------------------------------------------ */

export function GiftBow({ className = "" }: { className?: string }) {
  const seasonal = useSeasonal();
  const uid = useId().replace(/:/g, "");
  if (!seasonal) return null;
  return (
    <svg className={`mv-giftbow ${className}`} viewBox="0 0 76 60" width="76" height="60" aria-hidden="true">
      <defs>
        <linearGradient id={`sa${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff5a63" />
          <stop offset="45%" stopColor="#e50914" />
          <stop offset="100%" stopColor="#9c060e" />
        </linearGradient>
        <linearGradient id={`sb${uid}`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff6d74" />
          <stop offset="50%" stopColor="#d40a14" />
          <stop offset="100%" stopColor="#8f060d" />
        </linearGradient>
        <linearGradient id={`sk${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff7078" />
          <stop offset="60%" stopColor="#e50914" />
          <stop offset="100%" stopColor="#a3060f" />
        </linearGradient>
        <filter id={`sdw${uid}`} x="-25%" y="-25%" width="150%" height="170%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#04060b" floodOpacity="0.55" />
        </filter>
      </defs>
      <g filter={`url(#sdw${uid})`}>
        {/* nageoires tombantes */}
        <path d="M33 32 L20 54 L33 47 L36.5 57 L41 36 Z" fill={`url(#sb${uid})`} stroke="rgba(232,163,61,0.85)" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M25.6 47.4 L33 44" stroke="rgba(120,4,10,0.55)" strokeWidth="1.2" strokeLinecap="round" />
        {/* boucles */}
        <path
          d="M37 27 C29 13 12 11 7.5 22 C3.4 32.6 16.6 39.5 27 35 C32 32.8 35 30 37 27 Z"
          fill={`url(#sa${uid})`}
          stroke="rgba(232,163,61,0.9)"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path
          d="M39 27 C47 13 64 11 68.5 22 C72.6 32.6 59.4 39.5 49 35 C44 32.8 41 30 39 27 Z"
          fill={`url(#sb${uid})`}
          stroke="rgba(232,163,61,0.9)"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        {/* plis des boucles */}
        <path d="M35.6 28.6 C30 22 20 18.6 12.6 21.6" fill="none" stroke="rgba(120,4,10,0.5)" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M40.4 28.6 C46 22 56 18.6 63.4 21.6" fill="none" stroke="rgba(120,4,10,0.5)" strokeWidth="1.4" strokeLinecap="round" />
        {/* reflets satin */}
        <path d="M30 30.6 C24 24.6 15.6 21.4 10.4 23.4" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M46 30.6 C52 24.6 60.4 21.4 65.6 23.4" fill="none" stroke="rgba(255,255,255,0.32)" strokeWidth="1.4" strokeLinecap="round" />
        {/* nœud central */}
        <rect x="31.5" y="24.5" width="13" height="10.5" rx="4.4" fill={`url(#sk${uid})`} stroke="rgba(232,163,61,0.95)" strokeWidth="1.3" />
        <path d="M35 26.4 q3 3.60 6.6" fill="none" stroke="rgba(120,4,10,0.55)" strokeWidth="1.2" strokeLinecap="round" />
        <ellipse cx="35.4" cy="27.6" rx="2.4" ry="1.5" transform="rotate(-24 35.4 27.6)" fill="rgba(255,255,255,0.55)" />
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

/* ------------------------------------------------------------------ */
/* 9. Coin de givre — cristaux effilés + scintillements                */
/* ------------------------------------------------------------------ */

export function FrostCorner({ className = "" }: { className?: string }) {
  const seasonal = useSeasonal();
  const uid = useId().replace(/:/g, "");
  if (!seasonal) return null;
  const axes = [
    "M5 5 L52 5",
    "M5 5 L5 52",
    "M5 5 L38 38",
  ];
  const shoots = [
    "M18 5 L14 13 M28 5 L32 13 M40 5 L37 12",
    "M5 18 L13 14 M5 30 L13 33 M5 42 L12 40",
    "M16 16 L13 23 M25 25 L31 22 M22 22 L16 27",
    "M30 5 L34 10 M5 34 L10 37",
  ];
  return (
    <svg className={`mv-frost ${className}`} viewBox="0 0 56 56" width="56" height="56" aria-hidden="true">
      <defs>
        <linearGradient id={`fg${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f0f7ff" stopOpacity="0.95" />
          <stop offset="60%" stopColor="#cfe4fa" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#a9cdf2" stopOpacity="0.1" />
        </linearGradient>
        <filter id={`fp${uid}`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="1.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g stroke={`url(#fg${uid})`} strokeLinecap="round" fill="none">
        {axes.map((d, i) => (
          <path key={`a${i}`} d={d} strokeWidth={i < 2 ? 2 : 1.4} opacity="0.9" />
        ))}
        {shoots.map((d, i) => (
          <path key={`s${i}`} d={d} strokeWidth="1.1" opacity="0.7" />
        ))}
      </g>
      <g fill="#eaf5ff" filter={`url(#fp${uid})`}>
        <path d="M26 26 l1.3 3.7 3.7 1.3 -3.7 1.3 -1.3 3.7 -1.3 -3.7 -3.7 -1.3 3.7 -1.3 Z" opacity="0.95" />
        <path d="M45 9 l0.9 2.6 2.6 0.9 -2.6 0.9 -0.9 2.6 -0.9 -2.6 -2.6 -0.9 2.6 -0.9 Z" opacity="0.85" />
        <path d="M9 45 l0.8 2.3 2.3 0.8 -2.3 0.8 -0.8 2.3 -0.8 -2.3 -2.3 -0.8 2.3 -0.8 Z" opacity="0.8" />
        <circle cx="18" cy="12" r="0.9" opacity="0.9" />
        <circle cx="12" cy="30" r="0.8" opacity="0.8" />
        <circle cx="34" cy="34" r="0.8" opacity="0.75" />
      </g>
    </svg>
  );
}
