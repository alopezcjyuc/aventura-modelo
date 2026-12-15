// Convierte las pinturas fuente (1792×1024) al tamaño exacto de cada mapa.
// Uso: node scripts/prepare-backgrounds.mjs [zona...]
//
// Las fuentes viven en .art-source/backgrounds y no se versionan por peso.
// Cada zona declara en píxeles de origen dónde termina el muro pintado
// (`wallBase`); el recorte reubica esa línea en `wallFraction` para que la
// colisión y los props coincidan con el arte.
import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SOURCE_DIR = path.join(ROOT, '.art-source/backgrounds');
const OUT_DIR = path.join(ROOT, 'apps/game/public/assets/backgrounds');
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
const TILE = 48;
const QUALITY = Number(process.env.BG_QUALITY ?? 0.9);
const MAX_SCALE = Number(process.env.BG_MAX_SCALE ?? 1.5);

/** @type {Record<string, {width:number,height:number,wallBase:number,wallFraction:number}>} */
const ZONES = {
  exterior: { width: 26, height: 15, wallBase: 430, wallFraction: 0.42 },
  patio: { width: 28, height: 17, wallBase: 470, wallFraction: 0.459 },
  piso1: { width: 28, height: 13, wallBase: 410, wallFraction: 0.43 },
  salon1: { width: 20, height: 12, wallBase: 377, wallFraction: 0.36 },
  salon2: { width: 20, height: 12, wallBase: 487, wallFraction: 0.475 },
  salon3: { width: 20, height: 12, wallBase: 490, wallFraction: 0.478 },
  'salon-primero': { width: 20, height: 12, wallBase: 500, wallFraction: 0.488 },
  artes: { width: 20, height: 12, wallBase: 325, wallFraction: 0.317 },
  'salon-ingles': { width: 20, height: 12, wallBase: 330, wallFraction: 0.322 },
  huerto: { width: 22, height: 14, wallBase: 213, wallFraction: 0.208 },
  cancha: { width: 28, height: 16, wallBase: 393, wallFraction: 0.385 },
};

const requested = process.argv.slice(2);
const zones = requested.length > 0 ? requested : Object.keys(ZONES);
for (const zone of zones) {
  if (!ZONES[zone]) throw new Error(`Zona desconocida: ${zone}`);
}

await fs.mkdir(OUT_DIR, { recursive: true });
const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-first-run', '--disable-gpu'],
});
const page = await browser.newPage();
const report = [];

for (const zone of zones) {
  const config = ZONES[zone];
  const sourcePath = path.join(SOURCE_DIR, `${zone}.png`);
  const mapWidth = config.width * TILE;
  const mapHeight = config.height * TILE;
  const aspect = mapWidth / mapHeight;
  const sourceUrl = `data:image/png;base64,${(await fs.readFile(sourcePath)).toString('base64')}`;

  const result = await page.evaluate(
    async ({ sourceUrl, config, mapWidth, mapHeight, aspect, quality, maxScale }) => {
      const image = new Image();
      image.src = sourceUrl;
      await image.decode();
      const { naturalWidth: srcW, naturalHeight: srcH } = image;

      // Recorte con la proporción exacta del mapa que deja la línea del muro
      // en `wallFraction`. Se limita el alto para no salir de la pintura.
      const maxHeight = Math.min(
        srcH,
        config.wallBase / config.wallFraction,
        (srcH - config.wallBase) / (1 - config.wallFraction),
        srcW / aspect,
      );
      const cropHeight = Math.floor(maxHeight);
      const cropWidth = Math.floor(cropHeight * aspect);
      const cropTop = Math.round(
        Math.min(
          srcH - cropHeight,
          Math.max(0, config.wallBase - config.wallFraction * cropHeight),
        ),
      );
      const cropLeft = Math.floor((srcW - cropWidth) / 2);

      const outWidth = Math.min(cropWidth, Math.round(mapWidth * maxScale));
      const outHeight = Math.round(outWidth / aspect);

      const canvas = document.createElement('canvas');
      canvas.width = outWidth;
      canvas.height = outHeight;
      const context = canvas.getContext('2d');
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      context.drawImage(
        image,
        cropLeft,
        cropTop,
        cropWidth,
        cropHeight,
        0,
        0,
        outWidth,
        outHeight,
      );
      const dataUrl = canvas.toDataURL('image/webp', quality);
      return {
        dataUrl,
        srcW,
        srcH,
        crop: { x: cropLeft, y: cropTop, width: cropWidth, height: cropHeight },
        out: { width: outWidth, height: outHeight },
        wallBaseOut: Math.round(
          ((config.wallBase - cropTop) * (outHeight / cropHeight)) * (mapHeight / outHeight),
        ),
      };
    },
    { sourceUrl, config, mapWidth, mapHeight, aspect, quality: QUALITY, maxScale: MAX_SCALE },
  );

  const base64 = result.dataUrl.slice(result.dataUrl.indexOf(',') + 1);
  const buffer = Buffer.from(base64, 'base64');
  const outPath = path.join(OUT_DIR, `${zone}.webp`);
  await fs.writeFile(outPath, buffer);
  report.push({
    zone,
    file: `${zone}.webp`,
    map: `${mapWidth}x${mapHeight}`,
    source: `${result.srcW}x${result.srcH}`,
    crop: `${result.crop.width}x${result.crop.height}+${result.crop.x}+${result.crop.y}`,
    output: `${result.out.width}x${result.out.height}`,
    wallBasePx: result.wallBaseOut,
    wallBaseRow: Number((result.wallBaseOut / TILE).toFixed(2)),
    kb: Math.round(buffer.byteLength / 1024),
  });
  console.log(
    `${zone.padEnd(15)} ${String(Math.round(buffer.byteLength / 1024)).padStart(5)} KB  ` +
      `${result.out.width}x${result.out.height}  base y=${result.wallBaseOut}px (fila ${(result.wallBaseOut / TILE).toFixed(2)})`,
  );
}

await browser.close();
const totalKb = report.reduce((sum, item) => sum + item.kb, 0);
console.log(`\nTotal: ${(totalKb / 1024).toFixed(2)} MB en ${report.length} fondos.`);
await fs.writeFile(path.join(OUT_DIR, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
