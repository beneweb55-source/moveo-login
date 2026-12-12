"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

/**
 * Neige de saison : canvas plein écran, décoratif, `pointer-events: none`.
 * Affiché uniquement quand `html.is-seasonal` est actif (déc.→jan. ou
 * MOVEO_SEASONAL). Respecte `prefers-reduced-motion` : champ statique.
 *
 * Composition à trois profondeurs (atmosphère, pas de bruit) :
 *  - proche : gros flocons doux légèrement flous (sprite radiaire pré-rendu),
 *    chute rapide, grand balancement ;
 *  - moyen  : cristaux à six branches dessinés une fois en sprite, légère
 *    rotation, détail lisible ;
 *  - loin   : poussière fine et lente, scintillement à peine perceptible.
 * Les trois vitesses et les trois amplitudes diffèrent — jamais de pluie
 * régulière. Alpha global contenu : les affiches et les textes restent lisibles.
 */

const subscribeSeasonal = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
};
const readSeasonal = () =>
  typeof document !== "undefined" && document.documentElement.classList.contains("is-seasonal");

const subscribeReduced = (onChange: () => void) => {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};
const readReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Band = "near" | "mid" | "far";

type Flake = {
  band: Band;
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  rot: number;
  spin: number;
  o: number;
};

/** Sprite doux (gros plan flou ou poussière) pré-rendu une fois. */
function softSprite(size: number, core: number, peak: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, `rgba(255,255,255,${peak})`);
  g.addColorStop(core, `rgba(248,251,255,${peak * 0.72})`);
  g.addColorStop(0.55, `rgba(240,246,255,${peak * 0.28})`);
  g.addColorStop(1, "rgba(240,246,255,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

/** Cristal à six branches : bras principaux, ramifications, cœur voilé. */
function crystalSprite(size: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const cx = size / 2;
  const cy = size / 2;
  const arm = size * 0.42;
  ctx.strokeStyle = "rgba(255,255,255,0.95)";
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i * Math.PI) / 3);
    // bras principal effilé (deux traits qui s'amincissent)
    ctx.lineWidth = Math.max(1.6, size * 0.045);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(arm, 0);
    ctx.stroke();
    ctx.lineWidth = Math.max(1, size * 0.03);
    ctx.beginPath();
    ctx.moveTo(arm * 0.42, 0);
    ctx.lineTo(arm * 0.62, -arm * 0.22);
    ctx.moveTo(arm * 0.42, 0);
    ctx.lineTo(arm * 0.62, arm * 0.22);
    ctx.moveTo(arm * 0.68, 0);
    ctx.lineTo(arm * 0.84, -arm * 0.16);
    ctx.moveTo(arm * 0.68, 0);
    ctx.lineTo(arm * 0.84, arm * 0.16);
    ctx.stroke();
    ctx.restore();
  }
  // cœur voilé
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.2);
  g.addColorStop(0, "rgba(255,255,255,0.75)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.2, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

export default function Snowfall() {
  const seasonal = useSyncExternalStore(subscribeSeasonal, readSeasonal, () => false);
  const reduced = useSyncExternalStore(subscribeReduced, readReduced, () => false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!seasonal) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let w = 0;
    let h = 0;
    let flakes: Flake[] = [];
    let sprites: Record<Band, HTMLCanvasElement>;

    const makeFlake = (band: Band): Flake => {
      const mobile = w < 700;
      if (band === "near") {
        return {
          band,
          x: Math.random() * w,
          y: Math.random() * h,
          r: (mobile ? 14 : 18) + Math.random() * (mobile ? 8 : 14),
          vy: 0.5 + Math.random() * 0.5,
          vx: -0.12 + Math.random() * 0.24,
          swayAmp: 8 + Math.random() * 7,
          swayFreq: 0.00035 + Math.random() * 0.0004,
          phase: Math.random() * Math.PI * 2,
          rot: 0,
          spin: 0,
          o: 0.1 + Math.random() * 0.1,
        };
      }
      if (band === "mid") {
        return {
          band,
          x: Math.random() * w,
          y: Math.random() * h,
          r: 5 + Math.random() * 6,
          vy: 0.2 + Math.random() * 0.3,
          vx: -0.08 + Math.random() * 0.16,
          swayAmp: 3 + Math.random() * 4.5,
          swayFreq: 0.00055 + Math.random() * 0.0006,
          phase: Math.random() * Math.PI * 2,
          rot: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 0.004,
          o: 0.3 + Math.random() * 0.28,
        };
      }
      return {
        band,
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.8 + Math.random() * 1.6,
        vy: 0.06 + Math.random() * 0.14,
        vx: -0.05 + Math.random() * 0.1,
        swayAmp: 1 + Math.random() * 2.4,
        swayFreq: 0.0008 + Math.random() * 0.0008,
        phase: Math.random() * Math.PI * 2,
        rot: 0,
        spin: 0,
        o: 0.2 + Math.random() * 0.25,
      };
    };

    const init = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      const mobile = w < 700;
      const midCount = Math.round(Math.max(10, Math.min(mobile ? 16 : 30, w / 48)));
      const farCount = Math.round(Math.max(14, Math.min(mobile ? 24 : 42, w / 34)));
      const nearCount = mobile ? 1 : w > 1200 ? 3 : 2;
      flakes = [
        ...Array.from({ length: nearCount }, () => makeFlake("near")),
        ...Array.from({ length: midCount }, () => makeFlake("mid")),
        ...Array.from({ length: farCount }, () => makeFlake("far")),
      ];
      sprites = {
        near: softSprite(96, 0.16, 0.6),
        mid: crystalSprite(44),
        far: softSprite(16, 0.3, 1),
      };
    };
    init();

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(init, 220);
    };
    window.addEventListener("resize", onResize);

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        if (!reduced) {
          f.y += f.vy;
          f.x += f.vx + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp * 0.02;
          if (f.band === "mid") f.rot += f.spin;
          if (f.y > h + f.r + 6) {
            f.y = -f.r - 6;
            f.x = Math.random() * w;
          }
          if (f.x > w + f.r + 8) f.x = -f.r - 8;
          else if (f.x < -f.r - 8) f.x = w + f.r + 8;
        }
        // scintillement lointain à peine perceptible
        const tw =
          f.band === "far" && !reduced ? 0.78 + Math.sin(t / 1400 + f.phase * 3) * 0.22 : 1;
        ctx.globalAlpha = Math.min(1, f.o * tw);
        if (f.band === "mid" && f.rot) {
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          ctx.drawImage(sprites[f.band], -f.r, -f.r, f.r * 2, f.r * 2);
          ctx.restore();
        } else {
          ctx.drawImage(sprites[f.band], f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
        }
      }
      ctx.globalAlpha = 1;
      if (!reduced) raf = requestAnimationFrame(draw);
    };

    if (reduced) draw(0);
    else raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
    };
  }, [seasonal, reduced]);

  if (!seasonal) return null;
  return <canvas ref={canvasRef} className="mv-snow" aria-hidden="true" />;
}
