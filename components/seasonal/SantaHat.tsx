import React, { useId } from "react";

/**
 * Bonnet de Père Noël MOVEO — accessoire de saison dessiné pour le M du
 * logo (mesure pixel du M : x 25.75%→38.05 %, y 21.33%→73.87 % de logo.png,
 * voir scripts/_logo-geometry.ts). Fourrure à mèches sculptées (jamais un
 * rectangle), velours à plis et reflet, pompon à contour irrégulier,
 * ombre de contact sous la fourrure. Rendu uniquement en saison via
 * `html.is-seasonal` (CSS) — aucun script, aucun état.
 */
export default function SantaHat({ className = "" }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  const v = `hv${uid}`;
  const f = `hf${uid}`;
  const p = `hp${uid}`;
  const c = `hc${uid}`;
  const b = `hb${uid}`;
  return (
    <svg
      className={className}
      viewBox="0 0 164 96"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {/* velours : lumière haut-gauche, ombre bas-droite */}
        <linearGradient id={v} x1="16%" y1="0%" x2="86%" y2="100%">
          <stop offset="0%" stopColor="#e21722" />
          <stop offset="42%" stopColor="#c00a14" />
          <stop offset="100%" stopColor="#7c040c" />
        </linearGradient>
        {/* fourrure : sommet blanc, creux grisés */}
        <linearGradient id={f} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#f3f0eb" />
          <stop offset="100%" stopColor="#d8d2c8" />
        </linearGradient>
        <radialGradient id={p} cx="36%" cy="30%" r="78%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="58%" stopColor="#f1eeE9" />
          <stop offset="100%" stopColor="#cec7bd" />
        </radialGradient>
        <radialGradient id={c} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#000000" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <filter id={b} x="-30%" y="-120%" width="160%" height="360%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
      </defs>

      {/* ombre de contact posée sur le M */}
      <ellipse cx="97" cy="93" rx="57" ry="5.5" fill={`url(#${c})`} filter={`url(#${b})`} />

      {/* corps velours : naît de la fourrure, pend vers la gauche */}
      <path
        d="M154 65 C157 41 147 17 121 9 C99 2 62 3 36 15 C29 18 24 16 21 20 C18 24 21 28 26 27 C33 42 39 55 44 67 C73 60 123 58 154 65 Z"
        fill={`url(#${v})`}
      />
      {/* plis du tissu */}
      <path
        d="M57 17 C49 31 46 47 50 63"
        stroke="#7c040c"
        strokeOpacity="0.55"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M113 12 C123 26 128 43 127 60"
        stroke="#7c040c"
        strokeOpacity="0.42"
        strokeWidth="4.5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M85 8 C81 25 80 44 83 62"
        stroke="#ff5a63"
        strokeOpacity="0.3"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
      {/* reflet de lumière sur l'arête haute */}
      <path
        d="M42 17 C65 8 98 7 120 15"
        stroke="#ff8d92"
        strokeOpacity="0.45"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />

      {/* pompon : contour irrégulier, jamais un cercle */}
      <path
        d="M14 8 C23 7 31 14 31 23 C31 32 24 39 15 37 C6 36 -1 29 1 20 C2 11 6 9 14 8 Z"
        fill={`url(#${p})`}
      />
      <ellipse cx="11" cy="16" rx="6.5" ry="4.4" fill="#ffffff" opacity="0.85" transform="rotate(-18 11 16)" />
      <path
        d="M25 30 C22 34 17 37 11 36"
        stroke="#c9c2b8"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.7"
        fill="none"
      />

      {/* fourrure : bords mouchetés, mèches sculptées */}
      <path
        d="M34 67 C60 60 113 58 157 63 C161 68 161 80 155 85 C146 91 136 87 126 90 C114 93 104 88 92 91 C80 94 70 89 58 92 C47 94 38 91 33 85 C29 79 30 71 34 67 Z"
        fill={`url(#${f})`}
      />
      {/* creux entre mèches */}
      <path
        d="M46 86 C56 89 66 85 75 88 M96 89 C106 92 116 88 126 90 M136 88 C142 90 148 88 153 86"
        stroke="#c5beb4"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.75"
        fill="none"
      />
      {/* relief lumineux des mèches */}
      <path
        d="M40 70 C68 64 116 63 153 67"
        stroke="#ffffff"
        strokeOpacity="0.95"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M38 77 C44 79 50 78 55 80 M62 76 C68 78 74 77 80 79"
        stroke="#ffffff"
        strokeOpacity="0.8"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
