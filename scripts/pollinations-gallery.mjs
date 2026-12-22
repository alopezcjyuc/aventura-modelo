// Genera avatares estáticos para la galería con Pollinations (image edits sobre
// una referencia pixel art propia), recorta el fondo magenta y deja las
// rotaciones listas para `scripts/pixellab-sheets.mjs`.
// Uso: node scripts/pollinations-gallery.mjs [--force] [gal-ondas gal-mono ...]
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { chromium } from 'playwright-core';

const API = 'https://gen.pollinations.ai/v1/images/edits';
const MODEL = process.env.POLLINATIONS_IMAGE_MODEL ?? 'black-forest-labs/flux.2-klein-4b';
const RAW_DIR = '.art-source/pollinations-gallery';
const ROT = '.pixellab';
const VAR_PATH = 'workers/aventura-api/.dev.vars';
const GIRL_REF = '.pixellab/gal-coletas/Idle/rotations/south.png';
const BOY_REF = '.pixellab/poll-ref-boy.png';
const BOY_SHEET = 'apps/game/public/assets/characters/gal-fleco.png';

const STYLE =
  'Create a NEW character in the EXACT same 16-bit pixel art chibi style and proportions as the reference image: ' +
  'kindergarten child, six years old, big head and small body, standing front view, full body, centered, ' +
  'clean dark outlines, crisp pixel art, bright cheerful palette, isolated on a solid flat pure magenta #FF00FF background, ' +
  'no text, no shadow, no extra objects';

const LOOKS = {
  // Niñas (10 diseños nuevos, uniforme conforme: falda o short azul; blusa/playera blanca o azul; zapatos negros o tenis azules)
  'gal-ondas': {
    name: 'Ondas',
    characterId: 'nina',
    customization: {
      hairStyle: 'coleta', hairColor: 'castano', shirtColor: 'blanco', skinTone: 'media',
      accessory: 'ninguno', topStyle: 'blusa', bottomStyle: 'falda',
    },
    seed: 103,
    description:
      'medium brown skin, long wavy chestnut brown hair falling over her shoulders (no pigtails, no ponytail), ' +
      'white short-sleeve school blouse with a small blue ribbon at the collar, blue pleated skirt, white socks, black Mary Jane shoes, friendly smile',
  },
  'gal-mono': {
    name: 'Moño',
    characterId: 'nina',
    customization: {
      hairStyle: 'coleta', hairColor: 'negro', shirtColor: 'blanco', skinTone: 'morena',
      accessory: 'mono', topStyle: 'blusa', bottomStyle: 'falda',
    },
    seed: 107,
    description:
      'brown skin, black hair in a high ponytail with a big blue bow, white short-sleeve school blouse, ' +
      'blue pleated skirt, white socks, black Mary Jane shoes, friendly smile',
  },
  'gal-cinta': {
    name: 'Cinta',
    characterId: 'nina',
    customization: {
      hairStyle: 'fleco', hairColor: 'rojo', shirtColor: 'blanco', skinTone: 'clara',
      accessory: 'ninguno', topStyle: 'blusa', bottomStyle: 'falda',
    },
    seed: 109,
    description:
      'fair skin, straight auburn red hair in a bob with bangs and a blue headband (no pigtails), ' +
      'white short-sleeve school blouse with a small blue ribbon at the collar, blue pleated skirt, white socks, black Mary Jane shoes, friendly smile',
  },
  'gal-trenzas-altas': {
    name: 'Trenzas altas',
    characterId: 'nina',
    customization: {
      hairStyle: 'trenzas', hairColor: 'negro', shirtColor: 'azul', skinTone: 'bronce',
      accessory: 'ninguno', topStyle: 'playera', bottomStyle: 'short',
    },
    seed: 113,
    description:
      'dark bronze skin, black hair in two high braids with blue ties, blue short-sleeve school t-shirt, ' +
      'blue shorts, white socks, blue sneakers, friendly smile',
  },
  'gal-bucles': {
    name: 'Bucles',
    characterId: 'nina',
    customization: {
      hairStyle: 'rizos', hairColor: 'rubio', shirtColor: 'blanco', skinTone: 'clara',
      accessory: 'ninguno', topStyle: 'blusa', bottomStyle: 'falda',
    },
    seed: 127,
    description:
      'fair skin, shoulder-length curly blonde hair with small blue hair clips (no pigtails), ' +
      'white short-sleeve school blouse, blue pleated skirt, white socks, black Mary Jane shoes, friendly smile',
  },
  'gal-coletas-rojas': {
    name: 'Coletas rojas',
    characterId: 'nina',
    customization: {
      hairStyle: 'dos-coletas', hairColor: 'rojo', shirtColor: 'blanco', skinTone: 'media',
      accessory: 'ninguno', topStyle: 'playera', bottomStyle: 'short',
    },
    seed: 131,
    description:
      'medium tan skin, auburn red hair in two high pigtails with blue ribbons, white short-sleeve school t-shirt, ' +
      'blue shorts, white socks, blue sneakers, friendly smile',
  },
  'gal-reina-azul': {
    name: 'Reina azul',
    characterId: 'nina',
    customization: {
      hairStyle: 'coleta', hairColor: 'castano', shirtColor: 'azul', skinTone: 'clara',
      accessory: 'corona', topStyle: 'playera', bottomStyle: 'falda',
    },
    seed: 137,
    description:
      'light skin, long straight dark brown hair with a small golden crown, blue short-sleeve school t-shirt, ' +
      'blue pleated skirt, white socks, black Mary Jane shoes, confident friendly smile',
  },
  'gal-melena': {
    name: 'Melena',
    characterId: 'nina',
    customization: {
      hairStyle: 'coleta', hairColor: 'negro', shirtColor: 'blanco', skinTone: 'bronce',
      accessory: 'lentes', topStyle: 'blusa', bottomStyle: 'falda',
    },
    seed: 139,
    description:
      'bronze skin, long wavy black hair, round glasses with blue frames, white short-sleeve school blouse, ' +
      'blue pleated skirt, white socks, black Mary Jane shoes, friendly smile',
  },
  'gal-chispas': {
    name: 'Chispas',
    characterId: 'nina',
    customization: {
      hairStyle: 'fleco', hairColor: 'rubio', shirtColor: 'azul', skinTone: 'clara',
      accessory: 'mono', topStyle: 'playera', bottomStyle: 'short',
    },
    seed: 149,
    description:
      'fair skin, short blonde bob hair with bangs and a small blue bow (no pigtails), blue short-sleeve school t-shirt, ' +
      'blue shorts, white socks, blue sneakers, bright cheerful smile',
  },
  'gal-dorada': {
    name: 'Dorada',
    characterId: 'nina',
    customization: {
      hairStyle: 'dos-coletas', hairColor: 'castano', shirtColor: 'blanco', skinTone: 'morena',
      accessory: 'ninguno', topStyle: 'blusa', bottomStyle: 'falda',
    },
    seed: 151,
    description:
      'medium brown skin, golden-brown curly hair in two rounded puffs, white short-sleeve school blouse, ' +
      'blue pleated skirt, white socks, black Mary Jane shoes, friendly smile',
  },
  // Niños (10 diseños nuevos, uniforme conforme: short o pantalón azul; con pantalón solo playera blanca; sin coletas; tenis azules)
  'gal-rizo-corto': {
    name: 'Rizo corto',
    characterId: 'nino',
    customization: {
      hairStyle: 'rizos', hairColor: 'castano', shirtColor: 'blanco', skinTone: 'clara',
      accessory: 'ninguno', topStyle: 'playera', bottomStyle: 'pantalon',
    },
    seed: 211,
    description:
      'fair skin, short curly dark brown hair, white short-sleeve school t-shirt, blue trousers, white socks, blue sneakers, cheerful smile',
  },
  'gal-rubio': {
    name: 'Rubio',
    characterId: 'nino',
    customization: {
      hairStyle: 'corto', hairColor: 'rubio', shirtColor: 'blanco', skinTone: 'clara',
      accessory: 'ninguno', topStyle: 'playera', bottomStyle: 'short',
    },
    seed: 223,
    description:
      'fair skin, short side-parted blonde hair, white short-sleeve school t-shirt, blue shorts, white socks, blue sneakers, cheerful smile',
  },
  'gal-rizos-cortos': {
    name: 'Rizos cortos',
    characterId: 'nino',
    customization: {
      hairStyle: 'rizos', hairColor: 'negro', shirtColor: 'blanco', skinTone: 'bronce',
      accessory: 'ninguno', topStyle: 'playera', bottomStyle: 'pantalon',
    },
    seed: 227,
    description:
      'bronze skin, short coily black hair (no braids, no ponytail), white short-sleeve school t-shirt, blue trousers, white socks, blue sneakers, cheerful smile',
  },
  'gal-lentes-rojos': {
    name: 'Lentes rojos',
    characterId: 'nino',
    customization: {
      hairStyle: 'corto', hairColor: 'rojo', shirtColor: 'blanco', skinTone: 'clara',
      accessory: 'lentes', topStyle: 'playera', bottomStyle: 'short',
    },
    seed: 229,
    description:
      'fair skin with freckles, short messy auburn red hair, round glasses, white short-sleeve school t-shirt, blue shorts, white socks, blue sneakers, cheerful smile',
  },
  'gal-gorra-azul': {
    name: 'Gorra azul',
    characterId: 'nino',
    customization: {
      hairStyle: 'corto', hairColor: 'negro', shirtColor: 'blanco', skinTone: 'morena',
      accessory: 'gorra', topStyle: 'playera', bottomStyle: 'pantalon',
    },
    seed: 233,
    description:
      'tan brown skin, short black hair, blue baseball cap, white short-sleeve school t-shirt, blue trousers, white socks, blue sneakers, cheerful smile',
  },
  'gal-corto-azul': {
    name: 'Corto azul',
    characterId: 'nino',
    customization: {
      hairStyle: 'corto', hairColor: 'negro', shirtColor: 'azul', skinTone: 'media',
      accessory: 'ninguno', topStyle: 'playera', bottomStyle: 'short',
    },
    seed: 239,
    description:
      'medium brown skin, short black hair with a neat side part (no ponytail, no top knot), blue short-sleeve school t-shirt, blue shorts, white socks, blue sneakers, cheerful smile',
  },
  'gal-ondulado': {
    name: 'Ondulado',
    characterId: 'nino',
    customization: {
      hairStyle: 'fleco', hairColor: 'castano', shirtColor: 'blanco', skinTone: 'media',
      accessory: 'ninguno', topStyle: 'playera', bottomStyle: 'short',
    },
    seed: 241,
    description:
      'medium tan skin, short wavy chestnut hair with side bangs, white short-sleeve school t-shirt, blue shorts, white socks, blue sneakers, cheerful smile',
  },
  'gal-rizos-oscuros': {
    name: 'Rizos oscuros',
    characterId: 'nino',
    customization: {
      hairStyle: 'rizos', hairColor: 'negro', shirtColor: 'azul', skinTone: 'bronce',
      accessory: 'lentes', topStyle: 'playera', bottomStyle: 'short',
    },
    seed: 251,
    description:
      'bronze skin, short black curly hair, round glasses, blue short-sleeve school t-shirt, blue shorts, white socks, blue sneakers, cheerful smile',
  },
  'gal-rey': {
    name: 'Rey',
    characterId: 'nino',
    customization: {
      hairStyle: 'corto', hairColor: 'castano', shirtColor: 'blanco', skinTone: 'morena',
      accessory: 'corona', topStyle: 'playera', bottomStyle: 'pantalon',
    },
    seed: 257,
    description:
      'medium brown skin, short dark brown hair, small golden crown, white short-sleeve school t-shirt, blue trousers, white socks, blue sneakers, cheerful smile',
  },
  'gal-flequillo-claro': {
    name: 'Flequillo claro',
    characterId: 'nino',
    customization: {
      hairStyle: 'fleco', hairColor: 'castano', shirtColor: 'blanco', skinTone: 'morena',
      accessory: 'ninguno', topStyle: 'playera', bottomStyle: 'pantalon',
    },
    seed: 263,
    description:
      'brown skin, straight light brown hair with bangs, white short-sleeve school t-shirt, blue trousers, white socks, blue sneakers, cheerful smile',
  },
};

async function readKey() {
  if (process.env.POLLINATIONS_API_KEY) return process.env.POLLINATIONS_API_KEY;
  try {
    const vars = await fs.readFile(VAR_PATH, 'utf8');
    return vars
      .split(/\r?\n/)
      .map((line) => line.match(/^\s*POLLINATIONS_API_KEY\s*=\s*(.+?)\s*$/)?.[1])
      .find(Boolean)
      ?.replace(/^["']|["']$/g, '');
  } catch {
    return undefined;
  }
}

const args = process.argv.slice(2);
const force = args.includes('--force');
const keys = args.filter((arg) => !arg.startsWith('--'));
const ids = keys.length > 0 ? keys : Object.keys(LOOKS);
for (const id of ids) {
  if (!LOOKS[id]) throw new Error(`Look desconocido: ${id}`);
}

const key = await readKey();
if (!key) throw new Error(`Falta POLLINATIONS_API_KEY en ${VAR_PATH} o en el entorno.`);

await fs.mkdir(RAW_DIR, { recursive: true });
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ??
    (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined),
  headless: true,
  args: ['--no-first-run', '--disable-gpu'],
});
const page = await browser.newPage();

const toBase64 = async (surface) => {
  const blob = await surface.convertToBlob({ type: 'image/png' });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
};

async function ensureBoyRef() {
  try {
    await fs.access(BOY_REF);
    return;
  } catch {
    // se crea desde la hoja base conforme
  }
  const sheet = await fs.readFile(BOY_SHEET);
  const b64 = await page.evaluate(
    async ({ src, out }) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const cell = new OffscreenCanvas(128, 176);
      const ctx = cell.getContext('2d', { willReadFrequently: true });
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, 128, 176, 0, 0, 128, 176);
      const data = ctx.getImageData(0, 0, 128, 176).data;
      let minX = 128, minY = 176, maxX = -1, maxY = -1;
      for (let y = 0; y < 176; y += 1) {
        for (let x = 0; x < 128; x += 1) {
          if (data[(y * 128 + x) * 4 + 3] > 16) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      const bw = maxX - minX + 1;
      const bh = maxY - minY + 1;
      const scale = Math.min(120 / bw, 120 / bh);
      const canvas = new OffscreenCanvas(128, 128);
      const outCtx = canvas.getContext('2d');
      outCtx.imageSmoothingEnabled = false;
      const dw = Math.round(bw * scale);
      const dh = Math.round(bh * scale);
      outCtx.drawImage(cell, minX, minY, bw, bh, Math.round((128 - dw) / 2), Math.round((128 - dh) / 2), dw, dh);
      const blob = await canvas.convertToBlob({ type: out });
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let binary = '';
      for (const byte of bytes) binary += String.fromCharCode(byte);
      return btoa(binary);
    },
    { src: `data:image/png;base64,${sheet.toString('base64')}`, out: 'image/png' },
  );
  await fs.writeFile(BOY_REF, Buffer.from(b64, 'base64'));
}

async function generateRaw(id) {
  const look = LOOKS[id];
  const rawPath = path.join(RAW_DIR, `${id}.jpg`);
  if (!force) {
    try {
      await fs.access(rawPath);
      console.log(`${id}: reutiliza ${rawPath}`);
      return rawPath;
    } catch {
      // genera
    }
  }
  const refPath = look.characterId === 'nina' ? GIRL_REF : BOY_REF;
  const ref = await fs.readFile(refPath);
  const started = Date.now();
  const response = await fetch(API, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      prompt: `${STYLE}: ${look.description}`,
      image: `data:image/png;base64,${ref.toString('base64')}`,
      size: '512x512',
      output_format: 'png',
      seed: look.seed,
      response_format: 'b64_json',
    }),
    signal: AbortSignal.timeout(240000),
  });
  const text = await response.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = null;
  }
  if (!response.ok || !body?.data?.[0]?.b64_json) {
    throw new Error(`${id}: HTTP ${response.status} ${text.slice(0, 400)}`);
  }
  const bytes = Buffer.from(body.data[0].b64_json, 'base64');
  await fs.writeFile(rawPath, bytes);
  console.log(`${id}: generado en ${Date.now() - started} ms (${bytes.length} bytes)`);
  return rawPath;
}

const results = [];
for (const id of ids) {
  try {
    await ensureBoyRef();
    const rawPath = await generateRaw(id);
    const raw = await fs.readFile(rawPath);
    const mime = raw[0] === 0x89 && raw[1] === 0x50 ? 'image/png' : 'image/jpeg';
    const result = await page.evaluate(
      async ({ b64, mime }) => {
        const img = new Image();
        img.src = `data:${mime};base64,${b64}`;
        await img.decode();
        const canvas = new OffscreenCanvas(img.width, img.height);
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, 0, 0);
        const image = ctx.getImageData(0, 0, img.width, img.height);
        const d = image.data;
        const w = img.width;
        const h = img.height;
        const corners = [
          [2, 2],
          [w - 3, 2],
          [2, h - 3],
          [w - 3, h - 3],
        ];
        let br = 0, bg = 0, bb = 0;
        for (const [x, y] of corners) {
          const i = (y * w + x) * 4;
          br += d[i];
          bg += d[i + 1];
          bb += d[i + 2];
        }
        br /= 4;
        bg /= 4;
        bb /= 4;
        const isBg = (r, g, b) => {
          const dist = Math.hypot(r - br, g - bg, b - bb);
          const magenta = Math.min(r, b) - g > 35 && r > 70 && b > 50 && g < 150;
          return dist < 112 || magenta;
        };
        const seen = new Uint8Array(w * h);
        const stack = [];
        const push = (x, y) => {
          if (x < 0 || y < 0 || x >= w || y >= h) return;
          const p = y * w + x;
          if (seen[p]) return;
          seen[p] = 1;
          stack.push(p);
        };
        for (let x = 0; x < w; x += 1) {
          push(x, 0);
          push(x, h - 1);
        }
        for (let y = 0; y < h; y += 1) {
          push(0, y);
          push(w - 1, y);
        }
        while (stack.length > 0) {
          const p = stack.pop();
          const x = p % w;
          const y = (p - x) / w;
          const i = p * 4;
          if (isBg(d[i], d[i + 1], d[i + 2])) {
            d[i + 3] = 0;
            push(x + 1, y);
            push(x - 1, y);
            push(x, y + 1);
            push(x, y - 1);
          }
        }
        // Restos de magenta en huecos internos o bordes suavizados.
        for (let p = 0; p < w * h; p += 1) {
          const i = p * 4;
          const r = d[i], g = d[i + 1], b = d[i + 2];
          if (Math.min(r, b) - g > 30 && r > 80 && b > 60 && g < 140) d[i + 3] = 0;
        }
        for (let pass = 0; pass < 2; pass += 1) {
          const snapshot = new Uint8Array(w * h);
          for (let p = 0; p < w * h; p += 1) snapshot[p] = d[p * 4 + 3] > 16 ? 1 : 0;
          for (let y = 1; y < h - 1; y += 1) {
            for (let x = 1; x < w - 1; x += 1) {
              const p = y * w + x;
              if (!snapshot[p]) continue;
              const edge =
                !snapshot[p - 1] || !snapshot[p + 1] || !snapshot[p - w] || !snapshot[p + w];
              if (!edge) continue;
              const i = p * 4;
              const r = d[i], g = d[i + 1], b = d[i + 2];
              if (Math.min(r, b) - g > 18 && r > 60 && b > 50 && g < 140) d[i + 3] = 0;
            }
          }
        }
        ctx.putImageData(image, 0, 0);
        let minX = w, minY = h, maxX = -1, maxY = -1;
        for (let y = 0; y < h; y += 1) {
          for (let x = 0; x < w; x += 1) {
            if (d[(y * w + x) * 4 + 3] > 16) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX < 0) throw new Error('sin personaje tras recortar el fondo');
        const bw = maxX - minX + 1;
        const bh = maxY - minY + 1;
        const scale = Math.min(120 / bw, 120 / bh);
        const out = new OffscreenCanvas(128, 128);
        const outCtx = out.getContext('2d');
        outCtx.imageSmoothingEnabled = false;
        const dw = Math.round(bw * scale);
        const dh = Math.round(bh * scale);
        outCtx.drawImage(
          canvas,
          minX,
          minY,
          bw,
          bh,
          Math.round((128 - dw) / 2),
          Math.round((128 - dh) / 2),
          dw,
          dh,
        );
        const blob = await out.convertToBlob({ type: 'image/png' });
        const bytes = new Uint8Array(await blob.arrayBuffer());
        let binary = '';
        for (const byte of bytes) binary += String.fromCharCode(byte);
        return { png: btoa(binary), bbox: { minX, minY, bw, bh }, size: dw + 'x' + dh };
      },
      { b64: raw.toString('base64'), mime },
    );
    const rotations = path.join(ROT, id, 'Idle', 'rotations');
    await fs.mkdir(rotations, { recursive: true });
    const png = Buffer.from(result.png, 'base64');
    for (const direction of ['south', 'north', 'east']) {
      await fs.writeFile(path.join(rotations, `${direction}.png`), png);
    }
    console.log(`${id}: recortado ${result.size}, bbox ${JSON.stringify(result.bbox)}`);
    results.push({ id, ok: true });
  } catch (error) {
    console.error(`${id}: ${error instanceof Error ? error.message : String(error)}`);
    results.push({ id, ok: false });
  }
}

await browser.close();
const failed = results.filter((result) => !result.ok);
console.log(`Listos ${results.length - failed.length}/${results.length}.`);
if (failed.length > 0) process.exit(1);
