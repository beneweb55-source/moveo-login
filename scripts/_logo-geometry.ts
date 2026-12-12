/**
 * Mesure de la boîte du M dans public/logo.png (scan de pixels, chromium).
 * La fonction evaluate doit rester une chaîne littérale (piège __name/esbuild).
 * Usage : LD_LIBRARY_PATH=/tmp/al2023/lib npx tsx scripts/_logo-geometry.ts
 */
import { chromium as pw } from "playwright-core";
import sparticuz from "@sparticuz/chromium";
import * as path from "path";
import * as fs from "fs";

const BODY = `(async (src) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  const W = c.width, H = c.height;
  const d = ctx.getImageData(0, 0, W, H).data;
  const isRed = (i) => d[i] > 140 && d[i] - d[i + 1] > 70 && d[i] - d[i + 2] > 70;
  const cols = [];
  for (let x = 0; x < W; x++) {
    let n = 0;
    for (let y = 0; y < H; y++) if (isRed((y * W + x) * 4)) n++;
    cols.push(n);
  }
  const spans = [];
  let s0 = -1;
  for (let x = 0; x < W; x++) {
    const on = cols[x] > 0;
    if (on && s0 < 0) s0 = x;
    if (!on && s0 >= 0) { spans.push([s0, x - 1]); s0 = -1; }
  }
  if (s0 >= 0) spans.push([s0, W - 1]);
  // deux grandes traces : le M puis le cercle play (celui d'après)
  const bigIdxs = [];
  spans.forEach((sp, i) => { if (sp[1] - sp[0] > 150) bigIdxs.push(i); });
  const circleIdx = bigIdxs.length > 1 ? bigIdxs[1] : spans.length;
  const mSpans = spans.slice(0, circleIdx);
  let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
  for (const [a, b] of mSpans)
    for (let x = a; x <= b; x++)
      for (let y = 0; y < H; y++)
        if (isRed((y * W + x) * 4)) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
  return { W, H, spans, m: { x0, x1, y0, y1 } };
})`;

async function main() {
  const exec = await sparticuz.executablePath();
  const browser = await pw.launch({ executablePath: exec, args: [...sparticuz.args, "--no-sandbox"], headless: true });
  const page = await browser.newPage();
  const src = "data:image/png;base64," + fs.readFileSync(path.resolve("public/logo.png")).toString("base64");
  const expr = BODY + "(" + JSON.stringify(src) + ")";
  const res = (await page.evaluate(expr)) as {
    W: number;
    H: number;
    spans: number[][];
    m: { x0: number; x1: number; y0: number; y1: number };
  };
  const { W, H, spans, m } = res;
  const f = (v: number, d: number) => (v / d).toFixed(4);
  console.log(`image ${W}x${H}`);
  console.log(`spans rouge: ${JSON.stringify(spans)}`);
  console.log(`M px   x[${m.x0}..${m.x1}] y[${m.y0}..${m.y1}]  (${m.x1 - m.x0}x${m.y1 - m.y0})`);
  console.log(`M frac x0=${f(m.x0, W)} x1=${f(m.x1, W)} y0=${f(m.y0, H)} y1=${f(m.y1, H)}`);
  await browser.close();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
