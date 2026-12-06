// Convierte las ilustraciones fuente de los cuentos a WebP 16:9 para el lector.
// Uso: node scripts/prepare-story-scenes.mjs [escena...]
//
// Las fuentes viven en .art-source/story (no versionadas). La salida va a
// apps/game/public/assets/story/<id>.webp, con report.json de pesos.
import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SOURCE_DIR = path.join(ROOT, '.art-source/story');
const OUT_DIR = path.join(ROOT, 'apps/game/public/assets/story');
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
const WIDTH = Number(process.env.STORY_WIDTH ?? 1152);
const HEIGHT = Math.round((WIDTH * 9) / 16);
const QUALITY = Number(process.env.STORY_QUALITY ?? 0.82);

await fs.mkdir(OUT_DIR, { recursive: true });
const requested = process.argv.slice(2);
const entries = (await fs.readdir(SOURCE_DIR)).filter((file) => file.endsWith('.png'));
const sources = requested.length
  ? requested.map((id) => `${id}.png`)
  : entries;
if (sources.length === 0) {
  console.log('No hay fuentes en .art-source/story.');
  process.exit(0);
}
for (const file of sources) {
  await fs.access(path.join(SOURCE_DIR, file)).catch(() => {
    throw new Error(`Falta la fuente ${file}`);
  });
}

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-first-run', '--disable-gpu'],
});
const page = await browser.newPage();
const report = [];

for (const file of sources) {
  const id = file.replace(/\.png$/, '');
  const sourceUrl = `data:image/png;base64,${(await fs.readFile(path.join(SOURCE_DIR, file))).toString('base64')}`;
  const result = await page.evaluate(
    async ({ sourceUrl, width, height, quality }) => {
      const image = new Image();
      image.src = sourceUrl;
      await image.decode();
      const { naturalWidth: srcW, naturalHeight: srcH } = image;
      const targetAspect = width / height;
      let cropW = srcW;
      let cropH = Math.round(srcW / targetAspect);
      if (cropH > srcH) {
        cropH = srcH;
        cropW = Math.round(srcH * targetAspect);
      }
      const cropX = Math.floor((srcW - cropW) / 2);
      const cropY = Math.floor((srcH - cropH) / 2);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      context.drawImage(image, cropX, cropY, cropW, cropH, 0, 0, width, height);
      return {
        dataUrl: canvas.toDataURL('image/webp', quality),
        srcW,
        srcH,
        crop: { x: cropX, y: cropY, width: cropW, height: cropH },
      };
    },
    { sourceUrl, width: WIDTH, height: HEIGHT, quality: QUALITY },
  );

  const buffer = Buffer.from(result.dataUrl.slice(result.dataUrl.indexOf(',') + 1), 'base64');
  await fs.writeFile(path.join(OUT_DIR, `${id}.webp`), buffer);
  report.push({
    id,
    file: `${id}.webp`,
    source: `${result.srcW}x${result.srcH}`,
    crop: `${result.crop.width}x${result.crop.height}+${result.crop.x}+${result.crop.y}`,
    output: `${WIDTH}x${HEIGHT}`,
    kb: Math.round(buffer.byteLength / 1024),
  });
  console.log(`${id.padEnd(20)} ${String(Math.round(buffer.byteLength / 1024)).padStart(5)} KB`);
}

await browser.close();
const totalKb = report.reduce((sum, item) => sum + item.kb, 0);
console.log(`\nTotal: ${(totalKb / 1024).toFixed(2)} MB en ${report.length} escenas.`);
await fs.writeFile(path.join(OUT_DIR, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
