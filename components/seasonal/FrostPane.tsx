"use client";

import { useMemo } from "react";
import { useSeasonal } from "@/components/seasonal/Deco";

/**
 * Givre de vitre — cristallisation générée, semée, branchée :
 * des branches de givre poussent depuis le coin supérieur gauche du hero,
 * jamais les mêmes, jamais géométriques. Texture photographique par-dessus.
 */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Seg = { x1: number; y1: number; x2: number; y2: number; w: number; o: number };

function branch(
  segs: Seg[],
  rng: () => number,
  x: number,
  y: number,
  ang: number,
  len: number,
  w: number,
  alpha: number,
  depth: number
): void {
  if (depth <= 0 || len < 7 || segs.length > 460) return;
  const x2 = x + Math.cos(ang) * len;
  const y2 = y + Math.sin(ang) * len;
  segs.push({ x1: x, y1: y, x2, y2, w, o: alpha });

  // aiguilles le long du rameau
  const n = 2 + Math.floor(rng() * 3);
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 1);
    const px = x + (x2 - x) * t;
    const py = y + (y2 - y) * t;
    const nl = len * (0.16 + rng() * 0.24);
    const side = rng() < 0.5 ? 1 : -1;
    const na = ang + side * (0.55 + rng() * 0.5);
    const nx = px + Math.cos(na) * nl;
    const ny = py + Math.sin(na) * nl;
    segs.push({ x1: px, y1: py, x2: nx, y2: ny, w: Math.max(0.5, w * 0.5), o: alpha * 0.85 });
    if (rng() < 0.55) {
      // petite barbiche en chevron sur l'aiguille
      const ca = na + side * (0.8 + rng() * 0.4);
      const bx = px + (nx - px) * 0.62;
      const by = py + (ny - py) * 0.62;
      segs.push({
        x1: bx,
        y1: by,
        x2: bx + Math.cos(ca) * nl * 0.45,
        y2: by + Math.sin(ca) * nl * 0.45,
        w: Math.max(0.4, w * 0.34),
        o: alpha * 0.7,
      });
    }
  }

  // rameau principal qui se poursuit, légèrement ondulé
  branch(
    segs,
    rng,
    x2,
    y2,
    ang + (rng() - 0.5) * 0.34,
    len * (0.72 + rng() * 0.12),
    w * 0.72,
    alpha * 0.92,
    depth - 1
  );
  // rameau secondaire
  if (rng() < 0.78) {
    branch(
      segs,
      rng,
      x + (x2 - x) * (0.45 + rng() * 0.3),
      y + (y2 - y) * (0.45 + rng() * 0.3),
      ang + (rng() < 0.5 ? -1 : 1) * (0.5 + rng() * 0.45),
      len * (0.52 + rng() * 0.14),
      w * 0.55,
      alpha * 0.8,
      depth - 1
    );
  }
}

export default function FrostPane({ className = "" }: { className?: string }) {
  const seasonal = useSeasonal();
  const segs = useMemo(() => {
    const rng = mulberry32(20261225);
    const out: Seg[] = [];
    // racines : depuis le coin et les deux arêtes voisines
    branch(out, rng, -6, -4, 0.62, 86, 3.4, 0.5, 6);
    branch(out, rng, -4, 40, 0.28, 74, 2.8, 0.42, 5);
    branch(out, rng, 54, -6, 1.18, 78, 3.0, 0.46, 6);
    branch(out, rng, 150, -4, 1.42, 64, 2.4, 0.38, 5);
    branch(out, rng, -6, 130, 0.12, 58, 2.2, 0.34, 4);
    return out;
  }, []);

  if (!seasonal) return null;
  return (
    <div className={`mv-frost-pane ${className}`} aria-hidden="true">
      <svg className="mv-frost" viewBox="0 0 420 330" fill="none" preserveAspectRatio="xMinYMin meet">
        {segs.map((s, i) => (
          <line
            key={i}
            x1={s.x1}
            y1={s.y1}
            x2={s.x2}
            y2={s.y2}
            stroke={`rgba(238, 242, 248, ${s.o.toFixed(3)})`}
            strokeWidth={s.w}
            strokeLinecap="round"
          />
        ))}
      </svg>
      <div className="mv-frost-photo" />
    </div>
  );
}
