/* Planche contact QA (playwright) : grille de captures -> un seul PNG.
   Usage : LD_LIBRARY_PATH=/tmp/al2023/lib npx tsx scripts/_sheet.ts <prefix> <out.png> name... */
import { chromium as pw } from "playwright-core";
import sparticuz from "@sparticuz/chromium";
import * as fs from "fs";
import * as path from "path";

const [prefix, out, ...names] = process.argv.slice(2);
const QA = path.join(__dirname, "..", "docs", "moveo-redesign", "qa");

async function main() {
  const cells = names
    .map(
      (n) => `<figure><img src="${prefix}${n}.jpg"><figcaption>${n}</figcaption></figure>`,
    )
    .join("\n");
  const html = `<!doctype html><meta charset="utf-8"><style>
    body{margin:0;background:#101015;font-family:monospace}
    main{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px}
    figure{margin:0;position:relative;background:#000;border:1px solid #e8a33d;height:380px;overflow:hidden}
    img{width:100%;height:100%;object-fit:contain}
    figcaption{position:absolute;top:6px;left:8px;color:#f2efe9;font-size:15px;
      text-shadow:0 1px 3px #000}
  </style><main>${cells}</main>`;
  const sheetHtml = path.join(QA, "_sheet.html");
  fs.writeFileSync(sheetHtml, html);
  const exec = await sparticuz.executablePath();
  const browser = await pw.launch({ executablePath: exec, args: [...sparticuz.args, "--no-sandbox"], headless: true });
  const page = await browser.newPage({ viewport: { width: 1560, height: 800 } });
  await page.goto(`file://${sheetHtml}`);
  await page
    .waitForFunction(() => Array.from(document.images).every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 20000 })
    .catch(() => {});
  await page.waitForTimeout(400);
  const el = await page.$("main");
  await el!.screenshot({ path: path.join(QA, path.basename(out)) });
  await browser.close();
  console.log("sheet ok", out);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
