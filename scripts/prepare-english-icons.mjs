// Convierte las ilustraciones de ImageGen del English corner (fondo magenta
// plano) a íconos WebP 128x128 con fondo transparente.
// Uso: node scripts/prepare-english-icons.mjs [clave...]
//
// Las fuentes viven en .art-source/english (no versionadas). La salida va a
// apps/game/public/assets/english/<clave>.webp.
import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SOURCE_DIR = path.join(ROOT, '.art-source/english');
const OUT_DIR = path.join(ROOT, 'apps/game/public/assets/english');
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
const TARGET = Number(process.env.ICON_SIZE ?? 128);
const QUALITY = Number(process.env.ICON_QUALITY ?? 0.78);

await fs.mkdir(OUT_DIR, { recursive: true });
const requested = process.argv.slice(2);
const entries = (await fs.readdir(SOURCE_DIR)).filter((file) => file.endsWith('.png'));
const sources = requested.length ? requested.map((key) => `${key}.png`) : entries;
if (sources.length === 0) {
  console.log('No hay fuentes en .art-source/english.');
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
  const key = file.replace(/\.png$/, '');
  const sourceUrl = `data:image/png;base64,${(await fs.readFile(path.join(SOURCE_DIR, file))).toString('base64')}`;
  const result = await page.evaluate(
    async ({ sourceUrl, target, quality }) => {
      const image = new Image();
      image.src = sourceUrl;
      await image.decode();
      const width = image.width;
      const height = image.height;
      const full = new OffscreenCanvas(width, height);
      const fullCtx = full.getContext('2d', { willReadFrequently: true });
      fullCtx.drawImage(image, 0, 0);
      const source = fullCtx.getImageData(0, 0, width, height);
      const pixels = source.data;

      const distanceToMagenta = (index) => {
        const dr = pixels[index] - 255;
        const dg = pixels[index + 1];
        const db = pixels[index + 2] - 255;
        return Math.sqrt(dr * dr + dg * dg + db * db);
      };

      // 1) Fondo conectado al marco por inundación desde los bordes.
      const remove = new Uint8Array(width * height);
      const queue = [];
      const consider = (x, y) => {
        if (x < 0 || y < 0 || x >= width || y >= height) return;
        const cell = y * width + x;
        if (remove[cell]) return;
        if (distanceToMagenta(cell * 4) > 150) return;
        remove[cell] = 1;
        queue.push(cell);
      };
      for (let x = 0; x < width; x += 1) {
        consider(x, 0);
        consider(x, height - 1);
      }
      for (let y = 0; y < height; y += 1) {
        consider(0, y);
        consider(width - 1, y);
      }
      while (queue.length > 0) {
        const cell = queue.pop();
        const x = cell % width;
        const y = (cell - x) / width;
        consider(x + 1, y);
        consider(x - 1, y);
        consider(x, y + 1);
        consider(x, y - 1);
      }

      // 2) Halo magenta pegado al fondo: dos pasadas de erosión.
      for (let pass = 0; pass < 2; pass += 1) {
        const fringe = [];
        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1) {
            const cell = y * width + x;
            if (remove[cell]) continue;
            if (distanceToMagenta(cell * 4) > 235) continue;
            const neighbors = [
              [x + 1, y],
              [x - 1, y],
              [x, y + 1],
              [x, y - 1],
            ];
            if (
              neighbors.some(
                ([nx, ny]) => nx >= 0 && ny >= 0 && nx < width && ny < height && remove[ny * width + nx],
              )
            ) {
              fringe.push(cell);
            }
          }
        }
        for (const cell of fringe) remove[cell] = 1;
      }

      // 3) Magenta puro encerrado dentro del dibujo (huecos del fondo).
      for (let cell = 0; cell < width * height; cell += 1) {
        if (distanceToMagenta(cell * 4) < 70) remove[cell] = 1;
      }
      for (let cell = 0; cell < width * height; cell += 1) {
        if (remove[cell]) pixels[cell * 4 + 3] = 0;
      }
      fullCtx.putImageData(source, 0, 0);

      // 4) Recorte cuadrado al contenido con margen y reducción suave.
      let minX = width;
      let minY = height;
      let maxX = -1;
      let maxY = -1;
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          if (pixels[(y * width + x) * 4 + 3] < 24) continue;
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
      if (maxX < 0) throw new Error('la imagen quedo vacia despues del recorte');
      const boxWidth = maxX - minX + 1;
      const boxHeight = maxY - minY + 1;
      const side = Math.max(boxWidth, boxHeight) * 1.06;
      const centerX = (minX + maxX + 1) / 2;
      const centerY = (minY + maxY + 1) / 2;
      const out = document.createElement('canvas');
      out.width = target;
      out.height = target;
      const outCtx = out.getContext('2d');
      outCtx.imageSmoothingEnabled = true;
      outCtx.imageSmoothingQuality = 'high';
      outCtx.drawImage(
        full,
        centerX - side / 2,
        centerY - side / 2,
        side,
        side,
        0,
        0,
        target,
        target,
      );
      return {
        dataUrl: out.toDataURL('image/webp', quality),
        bbox: { x: minX, y: minY, width: boxWidth, height: boxHeight },
      };
    },
    { sourceUrl, target: TARGET, quality: QUALITY },
  );

  const buffer = Buffer.from(result.dataUrl.slice(result.dataUrl.indexOf(',') + 1), 'base64');
  await fs.writeFile(path.join(OUT_DIR, `${key}.webp`), buffer);
  report.push({ key, kb: Math.round(buffer.byteLength / 1024) });
  console.log(
    `${key.padEnd(16)} ${String(Math.round(buffer.byteLength / 1024)).padStart(4)} KB  bbox ${result.bbox.width}x${result.bbox.height}`,
  );
}

await browser.close();
const totalKb = report.reduce((sum, item) => sum + item.kb, 0);
console.log(`\nTotal: ${totalKb} KB en ${report.length} íconos.`);
