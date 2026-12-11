"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

/**
 * Neige de saison : canvas plein écran, décoratif, `pointer-events: none`.
 * Affiché uniquement quand `html.is-seasonal` est actif (déc.→jan. ou
 * MOVEO_SEASONAL). Respecte `prefers-reduced-motion` : champ statique.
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

type Flake = {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  sway: number;
  phase: number;
  o: number;
};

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

    const init = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      const count = Math.max(40, Math.min(90, Math.round(w / 16)));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.6 + Math.random() * 2.1,
        vy: 0.14 + Math.random() * 0.4,
        vx: -0.1 + Math.random() * 0.2,
        sway: 0.25 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
        o: 0.22 + Math.random() * 0.45,
      }));
    };
    init();

    const onResize = () => init();
    window.addEventListener("resize", onResize);

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        if (!reduced) {
          f.y += f.vy;
          f.x += f.vx + Math.sin(t / 1400 + f.phase) * f.sway * 0.35;
          if (f.y > h + 4) {
            f.y = -4;
            f.x = Math.random() * w;
          }
          if (f.x > w + 4) f.x = -4;
          else if (f.x < -4) f.x = w + 4;
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(244, 246, 252, ${f.o})`;
        ctx.fill();
      }
      if (!reduced) raf = requestAnimationFrame(draw);
    };

    if (reduced) draw(0);
    else raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [seasonal, reduced]);

  if (!seasonal) return null;
  return <canvas ref={canvasRef} className="mv-snow" aria-hidden="true" />;
}
