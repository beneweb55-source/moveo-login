"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

/**
 * Neige de saison — « la fenêtre du cinéma ».
 *
 * On est dedans, au chaud : la neige arrive DEHORS. Plus de champ uniforme de
 * cristaux décoratifs — trois profondeurs rares et une composition :
 *  - `pane`  : gros flocons flous contre la vitre, bords d'écran uniquement,
 *              presque immobiles (la vitre est là) ;
 *  - `drift` : flocons moyens doux, chute lente, balancement large ;
 *  - `speck` : fines poussières crispées, chute vivante, une partie d'entre
 *              elles réchauffée par la lumière de l'enseigne (teinte ambre).
 * Neige visible mais jamais envahissante : la neige vit en périphérie, le
 * catalogue reste protagoniste. `prefers-reduced-motion` → une seule image figée.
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

type Band = "pane" | "drift" | "speck";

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
  o: number;
  warm: boolean;
};

/** Halo doux pré-rendu (vitre embuée / flocon hors focus). */
function softBlob(size: number, peak: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, `rgba(255,255,255,${peak})`);
  g.addColorStop(0.5, `rgba(244,248,255,${peak * 0.5})`);
  g.addColorStop(1, "rgba(240,246,255,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

/** Biais vers les bords : la centre-page reste silencieuse. */
const edgeBiased = (w: number) => {
  const side = Math.random() < 0.5;
  const t = Math.pow(Math.random(), 1.6); // concentration vers l'extérieur
  return side ? t * w * 0.24 : w - t * w * 0.24;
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
    let paneSprite: HTMLCanvasElement;
    let driftSprite: HTMLCanvasElement;

    const makeFlake = (band: Band): Flake => {
      const warm = band === "speck" && Math.random() < 0.34;
      if (band === "pane") {
        return {
          band,
          x: edgeBiased(w),
          y: Math.random() * h * 0.7,
          r: 30 + Math.random() * 34,
          vy: 0.03 + Math.random() * 0.05,
          vx: -0.04 + Math.random() * 0.02,
          swayAmp: 2 + Math.random() * 3,
          swayFreq: 0.00018 + Math.random() * 0.0002,
          phase: Math.random() * Math.PI * 2,
          o: 0.06 + Math.random() * 0.06,
          warm: false,
        };
      }
      if (band === "drift") {
        return {
          band,
          x: Math.random() * w,
          y: Math.random() * h,
          r: 4 + Math.random() * 5,
          vy: 0.1 + Math.random() * 0.16,
          vx: -0.06 + Math.random() * 0.12,
          swayAmp: 3 + Math.random() * 5,
          swayFreq: 0.0004 + Math.random() * 0.0004,
          phase: Math.random() * Math.PI * 2,
          o: 0.12 + Math.random() * 0.1,
          warm: false,
        };
      }
      return {
        band,
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1 + Math.random() * 1.4,
        vy: 0.3 + Math.random() * 0.4,
        vx: -0.1 + Math.random() * 0.2,
        swayAmp: 2 + Math.random() * 4,
        swayFreq: 0.0006 + Math.random() * 0.0007,
        phase: Math.random() * Math.PI * 2,
        o: 0.28 + Math.random() * 0.24,
        warm,
      };
    };

    const init = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      const mobile = w < 700;
      const pane = mobile ? 3 : 7;
      const drift = mobile ? 9 : 16;
      const speck = mobile ? 20 : 40;
      flakes = [
        ...Array.from({ length: pane }, () => makeFlake("pane")),
        ...Array.from({ length: drift }, () => makeFlake("drift")),
        ...Array.from({ length: speck }, () => makeFlake("speck")),
      ];
      paneSprite = softBlob(128, 0.9);
      driftSprite = softBlob(48, 0.85);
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
          f.x += f.vx + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp * 0.016;
          if (f.y > h + f.r + 8) {
            f.y = -f.r - 8;
            f.x = f.band === "pane" ? edgeBiased(w) : Math.random() * w;
          }
          if (f.x > w + f.r + 8) f.x = -f.r - 8;
          else if (f.x < -f.r - 8) f.x = w + f.r + 8;
        }
        ctx.globalAlpha = f.o;
        if (f.band === "speck" && f.warm) {
          ctx.fillStyle = "rgba(255,232,196,1)";
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (f.band === "speck") {
          ctx.fillStyle = "rgba(240,246,255,1)";
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const sprite = f.band === "pane" ? paneSprite : driftSprite;
          ctx.drawImage(sprite, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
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
