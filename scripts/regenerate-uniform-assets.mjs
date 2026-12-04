// Regenera los retratos de alumnos del paquete para que cumplan el uniforme.
// Uso: node scripts/regenerate-uniform-assets.mjs
// Requiere Google Chrome y playwright-core (ya usados por los scripts de verificación).
//
// - Niña: conserva el retrato base y lo viste con blusa blanca, cuello y moño azul,
//   falda short azul, calcetines blancos y zapatos rojos.
// - Niño: cambia la playera verde por playera azul y oscurece el short para separarlo.
// - Caminar: cambia la playera amarilla por playera azul.
// El script es idempotente: si un recurso ya cumple, lo deja intacto.
import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const MANIFEST = path.resolve('apps/game/public/assets/manifest.json');
const PREVIEW_DIR = path.resolve('.verify-visual');
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);

/** Mismo checksum FNV-1a que usa `buildManifest` en @aventura/asset-contracts. */
function checksum(value) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

function pngBuffer(dataUrl) {
  return Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
}

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-first-run', '--disable-gpu'],
});
const page = await browser.newPage({ viewport: { width: 600, height: 600 } });

/** Aplica una transformación al PNG y devuelve el PNG resultante como data URL. */
async function render(dataUrl, mode) {
  return page.evaluate(
    async ({ src, mode }) => {
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = src;
      });
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, 256, 256);

      const clamp = (value) => Math.max(0, Math.min(255, value));
      const roundRect = (x, y, w, h, r) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
      };
      const recolor = (match, ramp) => {
        const image = ctx.getImageData(0, 0, 256, 256);
        const d = image.data;
        for (let y = 0; y < 256; y += 1) {
          for (let x = 0; x < 256; x += 1) {
            const i = (y * 256 + x) * 4;
            const r = d[i];
            const g = d[i + 1];
            const b = d[i + 2];
            const a = d[i + 3];
            if (a < 16 || !match(r, g, b, x, y)) continue;
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            const k = Math.max(0, Math.min(1, (lum - ramp.lumMin) / (ramp.lumMax - ramp.lumMin)));
            d[i] = clamp(ramp.from[0] + (ramp.to[0] - ramp.from[0]) * k);
            d[i + 1] = clamp(ramp.from[1] + (ramp.to[1] - ramp.from[1]) * k);
            d[i + 2] = clamp(ramp.from[2] + (ramp.to[2] - ramp.from[2]) * k);
            d[i + 3] = a;
          }
        }
        ctx.putImageData(image, 0, 0);
      };

      const BLUE = { from: [21, 87, 159], to: [63, 143, 232] };
      const BLUE_DARK = { from: [13, 74, 143], to: [40, 112, 186] };

      if (mode === 'nina-portrait') {
        recolor(
          (r, g, b, x, y) =>
            x >= 68 &&
            x <= 186 &&
            y >= 132 &&
            y <= 200 &&
            r > 150 &&
            g > 90 &&
            b < 120 &&
            r >= g &&
            g > b + 30 &&
            r - b > 60,
          { from: [186, 212, 238], to: [255, 255, 255], lumMin: 122, lumMax: 206 },
        );

        // Retira los pantalones largos debajo de la falda.
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.rect(94, 201, 60, 24);
        ctx.fill();
        ctx.restore();

        // Piernas y calcetines blancos.
        for (const x of [106, 132]) {
          ctx.fillStyle = '#f8c99b';
          roundRect(x, 198, 18, 30, 7);
          ctx.fill();
          ctx.fillStyle = 'rgba(190,112,74,0.22)';
          roundRect(x + 11, 200, 7, 26, 4);
          ctx.fill();
          ctx.fillStyle = '#fffdf6';
          roundRect(x - 1, 216, 20, 10, 5);
          ctx.fill();
          ctx.fillStyle = '#bfe0ff';
          roundRect(x - 1, 219, 20, 2.2, 1.1);
          ctx.fill();
        }

        // Falda short azul con pliegues.
        const skirt = new Path2D();
        skirt.moveTo(98, 186);
        skirt.lineTo(158, 186);
        skirt.lineTo(172, 206);
        skirt.quadraticCurveTo(128, 211, 84, 206);
        skirt.closePath();
        const grad = ctx.createLinearGradient(84, 186, 172, 214);
        grad.addColorStop(0, '#2f86e0');
        grad.addColorStop(0.55, '#1d6fd1');
        grad.addColorStop(1, '#15579f');
        ctx.fillStyle = grad;
        ctx.fill(skirt);
        ctx.strokeStyle = 'rgba(13,36,64,0.75)';
        ctx.lineWidth = 1.6;
        ctx.stroke(skirt);

        ctx.save();
        ctx.clip(skirt);
        ctx.strokeStyle = 'rgba(13,36,64,0.28)';
        ctx.lineWidth = 1.4;
        for (const [x1, x2] of [
          [112, 102],
          [128, 128],
          [144, 154],
        ]) {
          ctx.beginPath();
          ctx.moveTo(x1, 188);
          ctx.lineTo(x2, 211);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath();
        ctx.moveTo(100, 188);
        ctx.lineTo(120, 188);
        ctx.lineTo(108, 209);
        ctx.lineTo(90, 205);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Cintura.
        ctx.fillStyle = '#15579f';
        roundRect(96, 183, 64, 7, 3);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        roundRect(100, 184, 56, 2, 1);
        ctx.fill();

        // Cuello marinero con escote en V.
        const collar = new Path2D();
        collar.moveTo(104, 136);
        collar.quadraticCurveTo(128, 132, 152, 136);
        collar.lineTo(154, 144);
        collar.quadraticCurveTo(140, 146, 132, 153);
        collar.lineTo(128, 155);
        collar.lineTo(124, 153);
        collar.quadraticCurveTo(116, 146, 102, 144);
        collar.closePath();
        ctx.fillStyle = '#1d6fd1';
        ctx.fill(collar);
        ctx.strokeStyle = 'rgba(13,36,64,0.55)';
        ctx.lineWidth = 1.2;
        ctx.stroke(collar);
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(106, 137);
        ctx.quadraticCurveTo(128, 134, 150, 137);
        ctx.stroke();

        // Moño azul.
        ctx.fillStyle = '#1d6fd1';
        ctx.strokeStyle = 'rgba(13,36,64,0.6)';
        ctx.lineWidth = 1.1;
        const leftLoop = new Path2D();
        leftLoop.moveTo(128, 153);
        leftLoop.quadraticCurveTo(115, 145, 113, 153);
        leftLoop.quadraticCurveTo(115, 161, 128, 153);
        leftLoop.closePath();
        ctx.fill(leftLoop);
        ctx.stroke(leftLoop);
        const rightLoop = new Path2D();
        rightLoop.moveTo(128, 153);
        rightLoop.quadraticCurveTo(141, 145, 143, 153);
        rightLoop.quadraticCurveTo(141, 161, 128, 153);
        rightLoop.closePath();
        ctx.fill(rightLoop);
        ctx.stroke(rightLoop);
        ctx.fillStyle = '#15579f';
        ctx.beginPath();
        ctx.arc(128, 153, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.arc(126.9, 151.9, 1, 0, Math.PI * 2);
        ctx.fill();
      } else if (mode === 'nino-shirt') {
        recolor(
          (r, g, b, x, y) =>
            x >= 82 && x <= 172 && y >= 138 && y <= 195 && g > r + 25 && g > b + 30 && g > 90,
          { ...BLUE, lumMin: 92, lumMax: 158 },
        );
      } else if (mode === 'nino-shorts') {
        recolor(
          (r, g, b, x, y) =>
            x >= 90 && x <= 160 && y >= 194 && y <= 220 && b > r + 25 && b > 95,
          { ...BLUE_DARK, lumMin: 70, lumMax: 150 },
        );
        // Cintura y costura central para separar short de playera.
        ctx.fillStyle = 'rgba(13,36,64,0.5)';
        roundRect(96, 195, 66, 3.5, 1.5);
        ctx.fill();
        ctx.strokeStyle = 'rgba(13,36,64,0.3)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(128, 198);
        ctx.lineTo(128, 216);
        ctx.stroke();
      } else {
        // Playera amarilla de la hoja de animación.
        recolor(
          (r, g, b, x, y) =>
            x >= 88 &&
            x <= 168 &&
            y >= 120 &&
            y <= 195 &&
            r > 180 &&
            g > 110 &&
            b < 120 &&
            r > g &&
            g > b + 30,
          { ...BLUE, lumMin: 134, lumMax: 208 },
        );
      }

      return canvas.toDataURL('image/png');
    },
    { src: dataUrl, mode },
  );
}

/** Devuelve true si algún píxel cumple la expresión (variables r,g,b,a,x,y). */
async function hasPixels(dataUrl, predicate) {
  return page.evaluate(
    async ({ src, predicate }) => {
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = src;
      });
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, 256, 256);
      const data = ctx.getImageData(0, 0, 256, 256).data;
      const fn = new Function('r', 'g', 'b', 'a', 'x', 'y', `return ${predicate};`);
      for (let y = 0; y < 256; y += 1) {
        for (let x = 0; x < 256; x += 1) {
          const i = (y * 256 + x) * 4;
          if (fn(data[i], data[i + 1], data[i + 2], data[i + 3], x, y)) return true;
        }
      }
      return false;
    },
    { src: dataUrl, predicate },
  );
}

const YELLOW_SHIRT =
  "a > 16 && x >= 88 && x <= 168 && y >= 120 && y <= 195 && r > 180 && g > 110 && b < 120 && r > g && g > b + 30";
const GREEN_SHIRT =
  "a > 16 && x >= 82 && x <= 172 && y >= 138 && y <= 195 && g > r + 25 && g > b + 30 && g > 90";
const BLUE_SKIRT =
  "a > 16 && x >= 82 && x <= 174 && y >= 198 && y <= 210 && b > r + 40 && b > 150";
const DARK_SHORTS =
  "a > 100 && x >= 98 && x <= 160 && y >= 195 && y <= 198 && r < 45 && g < 75 && b < 125";

const manifest = JSON.parse(await fs.readFile(MANIFEST, 'utf8'));
const updated = [];
const previews = [];

async function apply(id, mode, previewName) {
  const entry = manifest.entries.find((item) => item.id === id);
  if (!entry?.file?.startsWith('data:image/png')) {
    console.warn(`Aviso: ${id} no tiene PNG embebido; se omite.`);
    return;
  }
  const nextDataUrl = await render(entry.file, mode);
  entry.file = nextDataUrl;
  entry.checksum = checksum(nextDataUrl);
  entry.version = (entry.version ?? 1) + 1;
  updated.push(`${id} → v${entry.version}`);
  const buffer = pngBuffer(nextDataUrl);
  await fs.writeFile(path.join(PREVIEW_DIR, previewName), buffer);
  previews.push(previewName);
}

await fs.mkdir(PREVIEW_DIR, { recursive: true });

const nina = manifest.entries.find((item) => item.id === 'personaje-nina');
if (nina && !(await hasPixels(nina.file, BLUE_SKIRT))) {
  await apply('personaje-nina', 'nina-portrait', 'nina-uniforme.png');
} else {
  console.log('personaje-nina: ya cumple el uniforme, sin cambios.');
}

const nino = manifest.entries.find((item) => item.id === 'personaje-nino');
if (nino) {
  if (await hasPixels(nino.file, GREEN_SHIRT)) {
    await apply('personaje-nino', 'nino-shirt', 'nino-uniforme.png');
  }
  if (!(await hasPixels(nino.file, DARK_SHORTS))) {
    await apply('personaje-nino', 'nino-shorts', 'nino-uniforme.png');
  }
}

const walk = manifest.entries.find((item) => item.id === 'animacion-nina-caminar');
if (walk && (await hasPixels(walk.file, YELLOW_SHIRT))) {
  await apply('animacion-nina-caminar', 'walk-shirt', 'nina-walk-uniforme.png');
} else {
  console.log('animacion-nina-caminar: ya cumple el uniforme, sin cambios.');
}

if (updated.length > 0) {
  manifest.generatedAt = new Date().toISOString();
  await fs.writeFile(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
}

await browser.close();
console.log(
  updated.length > 0
    ? `Listo. Recursos actualizados: ${updated.join(', ')}.`
    : 'Listo. Todos los recursos ya cumplían el uniforme.',
);
if (previews.length > 0) console.log(`Vistas previas: ${previews.join(', ')}`);
