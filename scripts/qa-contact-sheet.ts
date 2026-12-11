/**
 * Contact sheet avant/après — compare les captures de l'ancien design
 * (docs/visual-qa/) aux captures de la refonte « CINÉMA DE MINUIT »
 * (docs/moveo-redesign/qa/).
 *
 * Usage : LD_LIBRARY_PATH=/tmp/al2023/lib npx tsx scripts/qa-contact-sheet.ts
 * Sortie : docs/moveo-redesign/qa/contact-sheet.jpg
 */
import { chromium as pwChromium } from "playwright-core";
import sparticuz from "@sparticuz/chromium";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

// esbuild (tsx) injecte des appels `__name` dans les fonctions sérialisées
// vers le navigateur via page.evaluate — sans ce shim, ReferenceError côté page.
(globalThis as any).__name = (fn: any) => fn;

const ROOT = process.cwd();
const BEFORE = join(ROOT, "docs/visual-qa");
const AFTER = join(ROOT, "docs/moveo-redesign/qa");
const PREFIX = process.env.SHEET_PREFIX || "";
const OUT = join(AFTER, PREFIX ? `${PREFIX}contact-sheet.jpg` : "contact-sheet.jpg");

const PAIRS: { label: string; before: string; after: string }[] = [
  { label: "Accueil", before: "home-desktop-viewport.png", after: `${PREFIX}home.jpg` },
  { label: "Films", before: "films-desktop-viewport.png", after: `${PREFIX}films.jpg` },
  { label: "Fiche film", before: "movie-desktop-viewport.png", after: `${PREFIX}movie-detail.jpg` },
  { label: "Recherche", before: "search-desktop-viewport.png", after: `${PREFIX}search.jpg` },
  { label: "Séries", before: "series-desktop-viewport.png", after: `${PREFIX}series.jpg` },
  { label: "Fiche série", before: "tv-desktop-viewport.png", after: `${PREFIX}tv-detail.jpg` },
];

async function main() {
  const missing = PAIRS.filter((p) => !existsSync(join(BEFORE, p.before)) || !existsSync(join(AFTER, p.after)));
  if (missing.length) {
    console.error("Captures manquantes :", missing.map((m) => `${m.before} / ${m.after}`).join(", "));
    process.exit(1);
  }

  const execPath = await sparticuz.executablePath();
  const browser = await pwChromium.launch({
    executablePath: execPath,
    args: [...sparticuz.args, "--no-sandbox"],
    headless: true,
  });
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  // Les callbacks transparés par tsx contiennent des appels à `__name` —
  // on définit le shim dans la page (forme string, non transpilée).
  await page.addInitScript("window.__name = (fn) => fn;");

  const cellW = 640;
  const cellH = 400;
  const gap = 18;
  const labelH = 34;
  const headerH = 92;
  const margin = 24;
  const rows = PAIRS.length;
  const width = margin * 2 + cellW * 2 + gap;
  const height = headerH + rows * (cellH + labelH + gap) + margin;

  const toDataUri = (p: string) =>
    "data:image/" + (p.endsWith(".png") ? "png" : "jpeg") + ";base64," + readFileSync(p).toString("base64");

  const images = PAIRS.flatMap((pair) => [
    toDataUri(join(BEFORE, pair.before)),
    toDataUri(join(AFTER, pair.after)),
  ]);

  await page.setContent("<canvas id='c'></canvas>");
  // Même contexte d'exécution que setContent : le shim doit être posé APRÈS,
  // via evaluate string (non transpilé) — addInitScript ne s'exécute pas ici.
  await page.evaluate("window.__name = (fn) => fn;");
  const b64 = await page.evaluate(
    async ({ images, cellW, cellH, gap, labelH, headerH, margin, width, height, labels }) => {
      const load = (src: string) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = src;
        });
      const imgs = await Promise.all(images.map(load));
      const c = document.getElementById("c") as HTMLCanvasElement;
      c.width = width;
      c.height = height;
      const ctx = c.getContext("2d")!;

      // fond encre
      ctx.fillStyle = "#0c0b0a";
      ctx.fillRect(0, 0, width, height);

      // en-tête
      ctx.fillStyle = "#f1ece2";
      ctx.font = "600 30px Georgia, serif";
      ctx.fillText("MOVEO — avant / après : refonte « CINÉMA DE MINUIT » — nuit d’HIVER rouge et noire", margin, 44);
      ctx.fillStyle = "#9a9287";
      ctx.font = "14px monospace";
      ctx.fillText(
        "gauche : ancienne interface — droite : refonte sombre rouge & noire, verre dépoli, Noël intégré (docs/moveo-redesign/qa)",
        margin,
        70
      );

      const drawCell = (img: HTMLImageElement, x: number, y: number) => {
        // recadrage cover
        const scale = Math.max(cellW / img.width, cellH / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, cellW, cellH);
        ctx.clip();
        ctx.drawImage(img, x - (w - cellW) / 2, y - (h - cellH) / 2, w, h);
        ctx.restore();
        ctx.strokeStyle = "rgba(237,231,220,.22)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, cellW - 1, cellH - 1);
      };

      labels.forEach((label, i) => {
        const rowY = headerH + i * (cellH + labelH + gap);
        // libellé de ligne + libellés de colonnes (même bandeau)
        ctx.fillStyle = "#ede7dc";
        ctx.font = "600 17px Georgia, serif";
        ctx.fillText(label, margin, rowY + 22);
        ctx.font = "11px monospace";
        ctx.fillStyle = "#e50914";
        ctx.fillText("AVANT", margin + cellW - 56, rowY + 22);
        ctx.fillStyle = "#9a9287";
        ctx.fillText("APRÈS", margin + cellW + gap + cellW - 56, rowY + 22);

        const y = rowY + labelH;
        drawCell(imgs[i * 2], margin, y);
        drawCell(imgs[i * 2 + 1], margin + cellW + gap, y);
      });

      return c.toDataURL("image/jpeg", 88).split(",")[1];
    },
    {
      images,
      cellW,
      cellH,
      gap,
      labelH,
      headerH,
      margin,
      width,
      height,
      labels: PAIRS.map((p) => p.label),
    }
  );

  const { writeFileSync } = await import("fs");
  writeFileSync(OUT, Buffer.from(b64, "base64"));
  console.log(`✓ ${OUT} (${width}×${height})`);
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
