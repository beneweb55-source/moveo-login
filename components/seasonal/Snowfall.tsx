"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

/**
 * Neige de saison : canvas plein écran, décoratif, `pointer-events: none`.
 * Affiché uniquement quand `html.is-seasonal` est actif (déc.→jan. ou
 * MOVEO_SEASONAL). Respecte `prefers-reduced-motion` : champ statique.
 *
 * Flocons variés — trois formes et trois vitesses pour éviter le « pluie
 * régulière » : rondelettes (majorité), étoiles à six branches (scintillent
 * légèrement) et motes dorés (poussière de projecteur, lentes, chaudes).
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

/** 0 = rondelette · 1 = étoile · 2 = motte dorée */
type FlakeKind = 0 | 1 | 2;

type Flake = {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  sway: number;
  phase: number;
  o: number;
  kind: FlakeKind;
  rot: number;
  spin: number;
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

    const makeFlake = (): Flake => {
      const roll = Math.random();
      const kind: FlakeKind = roll < 0.62 ? 0 : roll < 0.86 ? 1 : 2;
      // Vitesses différenciées : les grosses rondelettes tombent lentement,
      // les petites étoiles filent un peu plus, les motes dorées dérivent.
      const speed =
        kind === 0 ? 0.12 + Math.random() * 0.32 : kind === 1 ? 0.22 + Math.random() * 0.5 : 0.07 + Math.random() * 0.16;
      const size =
        kind === 0 ? 0.6 + Math.random() * 1.9 : kind === 1 ? 1.7 + Math.random() * 1.8 : 0.7 + Math.random() * 1.1;
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        r: size,
        vy: speed,
        vx: -0.1 + Math.random() * 0.2,
        sway: kind === 2 ? 0.5 + Math.random() * 0.9 : 0.25 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
        o: kind === 2 ? 0.3 + Math.random() * 0.4 : 0.22 + Math.random() * 0.45,
        kind,
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.0016,
      };
    };

    const init = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      const count = Math.max(40, Math.min(90, Math.round(w / 16)));
      flakes = Array.from({ length: count }, makeFlake);
    };
    init();

    const onResize = () => init();
    window.addEventListener("resize", onResize);

    const drawStar = (f: Flake, alpha: number) => {
      const arms = 3;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.strokeStyle = `rgba(244, 246, 252, ${alpha})`;
      ctx.lineWidth = 1;
      ctx.lineCap = "round";
      for (let a = 0; a < arms; a++) {
        ctx.rotate(Math.PI / arms);
        ctx.beginPath();
        ctx.moveTo(-f.r, 0);
        ctx.lineTo(f.r, 0);
        ctx.stroke();
      }
      ctx.restore();
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        if (!reduced) {
          f.y += f.vy;
          f.x += f.vx + Math.sin(t / 1400 + f.phase) * f.sway * 0.35;
          f.rot += f.spin;
          if (f.y > h + 4) {
            f.y = -4;
            f.x = Math.random() * w;
          }
          if (f.x > w + 4) f.x = -4;
          else if (f.x < -4) f.x = w + 4;
        }

        if (f.kind === 1) {
          // Étoile : scintillement doux (luminosité liée à la phase).
          const twinkle = reduced ? 1 : 0.72 + Math.sin(t / 900 + f.phase) * 0.28;
          drawStar(f, f.o * twinkle);
        } else if (f.kind === 2) {
          // Mote dorée : poussière chaude du projecteur.
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(242, 209, 141, ${f.o})`;
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(244, 246, 252, ${f.o})`;
          ctx.fill();
        }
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
