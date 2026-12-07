/*
 * Normaliza los ZIP de `.pixellab/` a hojas de 768x528 (6x3) en
 * apps/game/public/assets/characters. Los NPC estáticos repiten su rotación
 * en las seis columnas.
 * Uso: node scripts/pixellab-sheets.mjs mia gael ceci carlitos vale miss-nat
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { chromium } from 'playwright-core';

const ROOT = '.pixellab';
const OUT = 'apps/game/public/assets/characters';
const CELL_W = 128;
const CELL_H = 176;
const TARGET_HEIGHT = 166;
const FEET_Y = 170;

const keys = process.argv.slice(2);
if (keys.length === 0) throw new Error('Uso: node .pixellab-sheet.mjs mia [gael ...]');

await fs.mkdir(OUT, { recursive: true });
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ??
    (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined),
  headless: true,
  args: ['--no-first-run', '--disable-gpu'],
});
const page = await browser.newPage();
const report = {};

for (const key of keys) {
  const dir = path.join(ROOT, key, 'Idle', 'animations', 'walking');
  const rows = [];
  for (const direction of ['south', 'north', 'east']) {
    const animDir = path.join(dir, direction);
    let files;
    try {
      files = (await fs.readdir(animDir)).filter((file) => file.endsWith('.png')).sort();
    } catch {
      files = [];
    }
    if (files.length === 0) {
      const rotation = path.join(ROOT, key, 'Idle', 'rotations', `${direction}.png`);
      files = Array(6).fill(path.basename(rotation));
      rows.push(
        await Promise.all(
          files.map(async () => {
            const bytes = await fs.readFile(rotation);
            return `data:image/png;base64,${bytes.toString('base64')}`;
          }),
        ),
      );
      continue;
    }
    if (files.length !== 6) throw new Error(`${key}/${direction}: se esperaban 6 cuadros, hay ${files.length}`);
    rows.push(
      await Promise.all(
        files.map(async (file) => {
          const bytes = await fs.readFile(path.join(dir, direction, file));
          return `data:image/png;base64,${bytes.toString('base64')}`;
        }),
      ),
    );
  }

  const result = await page.evaluate(
    async ({ rows, cellW, cellH, targetHeight, feetY }) => {
      const load = (src) =>
        new Promise((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = reject;
          image.src = src;
        });
      const images = await Promise.all(rows.map((row) => Promise.all(row.map(load))));

      const probe = new OffscreenCanvas(128, 128);
      const probeCtx = probe.getContext('2d', { willReadFrequently: true });
      let minX = 128;
      let minY = 128;
      let maxX = -1;
      let maxY = -1;
      for (const row of images) {
        for (const image of row) {
          probeCtx.clearRect(0, 0, 128, 128);
          probeCtx.drawImage(image, 0, 0);
          const data = probeCtx.getImageData(0, 0, 128, 128).data;
          for (let y = 0; y < 128; y += 1) {
            for (let x = 0; x < 128; x += 1) {
              if (data[(y * 128 + x) * 4 + 3] > 8) {
                if (x < minX) minX = x;
                if (y < minY) minY = y;
                if (x > maxX) maxX = x;
                if (y > maxY) maxY = y;
              }
            }
          }
        }
      }
      const bbox = { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
      const scale = Math.min(targetHeight / bbox.height, 124 / bbox.width);
      const sheet = new OffscreenCanvas(cellW * 6, cellH * 3);
      const ctx = sheet.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      const drawWidth = 128 * scale;
      const drawX = cellW / 2 - (bbox.x + bbox.width / 2) * scale;
      const drawY = feetY - (bbox.y + bbox.height) * scale;

      const preview = new OffscreenCanvas(cellW * 6, cellH);
      const previewCtx = preview.getContext('2d');
      previewCtx.imageSmoothingEnabled = false;
      previewCtx.fillStyle = '#f7ead7';
      previewCtx.fillRect(0, 0, preview.width, preview.height);

      images.forEach((row, rowIndex) => {
        row.forEach((image, frameIndex) => {
          ctx.drawImage(image, drawX + frameIndex * cellW, drawY + rowIndex * cellH, drawWidth, drawWidth);
          if (rowIndex === 0) {
            previewCtx.drawImage(image, drawX + frameIndex * cellW, drawY, drawWidth, drawWidth);
          }
        });
      });

      const toBase64 = async (canvas) => {
        const blob = await canvas.convertToBlob({ type: 'image/png' });
        const bytes = new Uint8Array(await blob.arrayBuffer());
        let binary = '';
        for (const byte of bytes) binary += String.fromCharCode(byte);
        return btoa(binary);
      };
      return {
        sheet: await toBase64(sheet),
        preview: await toBase64(preview),
        bbox,
        scale,
      };
    },
    { rows, cellW: CELL_W, cellH: CELL_H, targetHeight: TARGET_HEIGHT, feetY: FEET_Y },
  );

  await fs.writeFile(path.join(OUT, `${key}.png`), Buffer.from(result.sheet, 'base64'));
  await fs.writeFile(path.join(ROOT, `preview-${key}.png`), Buffer.from(result.preview, 'base64'));
  const size = (await fs.stat(path.join(OUT, `${key}.png`))).size;
  report[key] = { bbox: result.bbox, scale: Number(result.scale.toFixed(3)), bytes: size };
  console.log(`${key}: bbox ${JSON.stringify(result.bbox)} scale ${result.scale.toFixed(3)} -> ${(size / 1024).toFixed(1)} KB`);
}

await browser.close();
await fs.writeFile(path.join(ROOT, 'sheet-report.json'), JSON.stringify(report, null, 2));
