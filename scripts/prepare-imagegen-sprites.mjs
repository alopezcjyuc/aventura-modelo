/*
 * Convierte sprites generados con ImageGen (fondo magenta plano) al formato de
 * rotación de PixelLab: 128x128 RGBA con el personaje centrado y los pies abajo.
 * Después hay que correr `scripts/pixellab-sheets.mjs` con las mismas claves.
 * Uso: node scripts/prepare-imagegen-sprites.mjs alumno-6=ruta.png [jesi=ruta.png ...]
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { chromium } from 'playwright-core';

const OUT = '.pixellab';
const TARGET = 128;
const BLOCK = 8;
const FEET_Y = 123;
const EDGE_TOLERANCE = 200;
const FRINGE_TOLERANCE = 240;

const pairs = process.argv.slice(2).map((arg) => {
  const index = arg.indexOf('=');
  if (index < 1) throw new Error(`Argumento invalido: ${arg} (usa clave=ruta.png)`);
  return { key: arg.slice(0, index), file: arg.slice(index + 1) };
});
if (pairs.length === 0) throw new Error('Uso: node scripts/prepare-imagegen-sprites.mjs clave=ruta.png [...]');

const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ??
    (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined),
  headless: true,
  args: ['--no-first-run', '--disable-gpu'],
});
const page = await browser.newPage();

for (const { key, file } of pairs) {
  const bytes = await fs.readFile(file);
  const dataUrl = `data:image/png;base64,${bytes.toString('base64')}`;
  const result = await page.evaluate(
    async ({ src, target, block, feetY, edgeTolerance, fringeTolerance }) => {
      const image = await new Promise((resolve, reject) => {
        const node = new Image();
        node.onload = () => resolve(node);
        node.onerror = reject;
        node.src = src;
      });
      const full = new OffscreenCanvas(image.width, image.height);
      const fullCtx = full.getContext('2d', { willReadFrequently: true });
      fullCtx.drawImage(image, 0, 0);
      const source = fullCtx.getImageData(0, 0, image.width, image.height);
      const pixels = source.data;
      const width = image.width;
      const height = image.height;

      const distanceToMagenta = (index) => {
        const dr = pixels[index] - 255;
        const dg = pixels[index + 1];
        const db = pixels[index + 2] - 255;
        return Math.sqrt(dr * dr + dg * dg + db * db);
      };

      // 1) Relleno por inundación desde los bordes: sólo el fondo conectado al
      // marco se vuelve transparente.
      const remove = new Uint8Array(width * height);
      const queue = [];
      const consider = (x, y) => {
        if (x < 0 || y < 0 || x >= width || y >= height) return;
        const cell = y * width + x;
        if (remove[cell]) return;
        if (distanceToMagenta(cell * 4) > edgeTolerance) return;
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

      // 2) Fringe: píxeles casi magenta pegados al fondo ya recortado.
      const fringe = [];
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const cell = y * width + x;
          if (remove[cell]) continue;
          if (distanceToMagenta(cell * 4) > fringeTolerance) continue;
          const neighbors = [
            [x + 1, y],
            [x - 1, y],
            [x, y + 1],
            [x, y - 1],
          ];
          if (neighbors.some(([nx, ny]) => nx >= 0 && ny >= 0 && nx < width && ny < height && remove[ny * width + nx])) {
            fringe.push(cell);
          }
        }
      }
      for (const cell of fringe) remove[cell] = 1;

      // 2b) Magenta puro encerrado dentro del sprite (huecos entre mechones).
      for (let cell = 0; cell < width * height; cell += 1) {
        if (distanceToMagenta(cell * 4) < 120) remove[cell] = 1;
      }

      for (let cell = 0; cell < width * height; cell += 1) {
        if (remove[cell]) pixels[cell * 4 + 3] = 0;
      }

      // 3) Reducción por bloques: color dominante y alfa por cobertura.
      const scaled = new OffscreenCanvas(target, target);
      const scaledCtx = scaled.getContext('2d', { willReadFrequently: true });
      const out = scaledCtx.createImageData(target, target);
      const ratioX = width / target;
      const ratioY = height / target;
      for (let ty = 0; ty < target; ty += 1) {
        for (let tx = 0; tx < target; tx += 1) {
          const counts = new Map();
          let opaque = 0;
          let total = 0;
          const startX = Math.floor(tx * ratioX);
          const endX = Math.min(width, Math.floor((tx + 1) * ratioX));
          const startY = Math.floor(ty * ratioY);
          const endY = Math.min(height, Math.floor((ty + 1) * ratioY));
          for (let y = startY; y < endY; y += 1) {
            for (let x = startX; x < endX; x += 1) {
              const cell = y * width + x;
              total += 1;
              if (pixels[cell * 4 + 3] === 0) continue;
              opaque += 1;
              const color = (pixels[cell * 4] << 16) | (pixels[cell * 4 + 1] << 8) | pixels[cell * 4 + 2];
              counts.set(color, (counts.get(color) ?? 0) + 1);
            }
          }
          const outIndex = (ty * target + tx) * 4;
          if (opaque === 0 || opaque / Math.max(total, 1) < 0.5) {
            out.data[outIndex + 3] = 0;
            continue;
          }
          let best = 0;
          let bestCount = -1;
          for (const [color, count] of counts) {
            if (count > bestCount) {
              best = color;
              bestCount = count;
            }
          }
          out.data[outIndex] = (best >> 16) & 0xff;
          out.data[outIndex + 1] = (best >> 8) & 0xff;
          out.data[outIndex + 2] = best & 0xff;
          out.data[outIndex + 3] = 255;
        }
      }
      // 3b) Restos magenta que sobrevivieron a la reducción.
      const low = out.data;
      const magenta = (index) => {
        const dr = low[index] - 255;
        const dg = low[index + 1];
        const db = low[index + 2] - 255;
        return Math.sqrt(dr * dr + dg * dg + db * db);
      };
      const halo = [];
      for (let y = 0; y < target; y += 1) {
        for (let x = 0; x < target; x += 1) {
          const index = (y * target + x) * 4;
          if (low[index + 3] === 0 || magenta(index) > 200) continue;
          const touching =
            (x > 0 && low[index - 1] === 0) ||
            (x < target - 1 && low[index + 7] === 0) ||
            (y > 0 && low[index - target * 4 + 3] === 0) ||
            (y < target - 1 && low[index + target * 4 + 3] === 0);
          if (touching) halo.push(index);
        }
      }
      for (const index of halo) low[index + 3] = 0;
      scaledCtx.putImageData(out, 0, 0);

      // 4) Centrar y apoyar los pies en FEET_Y.
      let minX = target;
      let minY = target;
      let maxX = -1;
      let maxY = -1;
      let opaquePixels = 0;
      for (let y = 0; y < target; y += 1) {
        for (let x = 0; x < target; x += 1) {
          if (out.data[(y * target + x) * 4 + 3] === 0) continue;
          opaquePixels += 1;
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
      if (maxX < 0) throw new Error('la imagen quedo vacia despues del recorte');
      const shiftX = Math.round(target / 2 - (minX + maxX + 1) / 2);
      const shiftY = feetY - maxY;
      const final = new OffscreenCanvas(target, target);
      const finalCtx = final.getContext('2d');
      finalCtx.imageSmoothingEnabled = false;
      finalCtx.drawImage(scaled, shiftX, shiftY);

      const blob = await final.convertToBlob({ type: 'image/png' });
      const buffer = new Uint8Array(await blob.arrayBuffer());
      let binary = '';
      for (const byte of buffer) binary += String.fromCharCode(byte);
      return {
        png: btoa(binary),
        bbox: { x: minX + shiftX, y: minY + shiftY, width: maxX - minX + 1, height: maxY - minY + 1 },
        opaquePixels,
      };
    },
    { src: dataUrl, target: TARGET, block: BLOCK, feetY: FEET_Y, edgeTolerance: EDGE_TOLERANCE, fringeTolerance: FRINGE_TOLERANCE },
  );

  const dir = path.join(OUT, key, 'Idle', 'rotations');
  await fs.mkdir(dir, { recursive: true });
  const png = Buffer.from(result.png, 'base64');
  for (const direction of ['south', 'north', 'east']) {
    await fs.writeFile(path.join(dir, `${direction}.png`), png);
  }
  console.log(`${key}: bbox ${JSON.stringify(result.bbox)}, ${result.opaquePixels} px opacos -> ${dir}`);
}

await browser.close();
