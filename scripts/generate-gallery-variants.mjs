// Genera variantes de la galería a partir de las hojas pixel art existentes y
// aplica las reglas de uniforme escolar (sin depender de proveedores externos).
// Uso: node scripts/generate-gallery-variants.mjs
//
// Reglas:
// - Niños: short o pantalón azul; con pantalón solo playera blanca; con short
//   playera blanca o azul; nunca coletas (solo corto, flequillo o rizos).
// - Niñas: falda o short azul (nunca pantalón); blusa o playera blanca o azul.
// - Ambos: tenis azules o zapatos negros.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const PUBLIC = path.resolve('apps/game/public/assets/characters');
const PREVIEW_DIR = path.resolve('.pixellab');
const CELL_W = 128;
const CELL_H = 176;

const HAIR = {
  rubio: '#e6c169',
  negro: '#262021',
  rojo: '#c94f2d',
  violeta: '#8a5bc8',
  azul: '#3a63a8',
  castano: '#6b4226',
};
const SKIN = {
  clara: '#ffdbc1',
  media: '#e8b48a',
  morena: '#a97149',
  bronce: '#82502f',
};
const SHIRT_WHITE = '#fbf7ee';
const SHIRT_BLUE = '#3f7edb';
const CAP_ROJA = '#c94f2d';
const CAP_AMARILLA = '#e6c169';

// Correcciones a las hojas base para cumplir las reglas de uniforme y calzado.
// `rect` es [y0, y1, x0, x1] dentro de cada celda de 128x176.
const BASE_FIXES = {
  'gal-fleco': [
    // playera azul -> playera blanca (usa pantalón)
    { from: '#4399ee', to: SHIRT_WHITE, tol: 60, rect: [52, 108, 0, 128] },
    // zapatos gris azulado -> zapatos negros
    { from: '#2f3145', to: '#1a1b1e', tol: 52, rect: [156, 176, 0, 128] },
    { from: '#79777f', to: '#3a3a3c', tol: 28, rect: [156, 176, 0, 128] },
  ],
  'gal-oscuro': [
    // playera azul -> playera blanca (usa pantalón)
    { from: '#0771dd', to: SHIRT_WHITE, tol: 52, rect: [52, 108, 0, 128] },
    // zapatos grises -> zapatos negros
    { from: '#383836', to: '#1a1b1e', tol: 48, rect: [156, 176, 0, 128] },
  ],
  'gal-crespo': [
    // tenis blancos/grises -> tenis azules (sin tocar calcetines)
    { from: '#fbfcfc', to: '#cfe6fb', tol: 32, rect: [154, 176, 0, 128] },
    { from: '#c1c1cc', to: '#9ec0ef', tol: 32, rect: [154, 176, 0, 128] },
    { from: '#9c9ca1', to: '#6fa0e2', tol: 32, rect: [154, 176, 0, 128] },
    { from: '#8b8b8e', to: '#5b8fd6', tol: 32, rect: [154, 176, 0, 128] },
    { from: '#7a787a', to: '#3f7edb', tol: 32, rect: [154, 176, 0, 128] },
    { from: '#525254', to: '#2b4a80', tol: 32, rect: [154, 176, 0, 128] },
    { from: '#454344', to: '#2b4a80', tol: 32, rect: [154, 176, 0, 128] },
  ],
};

const VARIANTS = [
  // Niñas (11 variantes sobre 4 hojas base conformes: coletas, trenzas, corona, rizos)
  {
    id: 'gal-coletas-doradas',
    base: 'gal-coletas',
    name: 'Coletas doradas',
    characterId: 'nina',
    customization: {
      hairStyle: 'dos-coletas', hairColor: 'rubio', shirtColor: 'blanco', skinTone: 'media',
      accessory: 'ninguno', topStyle: 'blusa', bottomStyle: 'falda',
    },
    rules: [
      { from: '#793d1c', to: HAIR.rubio, tol: 95, rect: [0, 106, 0, 128] },
      { from: '#fcd1a5', to: SKIN.media, tol: 75 },
    ],
  },
  {
    id: 'gal-coletas-negras',
    base: 'gal-coletas',
    name: 'Coletas negras',
    characterId: 'nina',
    customization: {
      hairStyle: 'dos-coletas', hairColor: 'negro', shirtColor: 'blanco', skinTone: 'morena',
      accessory: 'ninguno', topStyle: 'blusa', bottomStyle: 'falda',
    },
    rules: [
      { from: '#793d1c', to: HAIR.negro, tol: 95, rect: [0, 106, 0, 128] },
      { from: '#fcd1a5', to: SKIN.morena, tol: 78 },
    ],
  },
  {
    id: 'gal-coletas-azules',
    base: 'gal-coletas',
    name: 'Coletas azules',
    characterId: 'nina',
    customization: {
      hairStyle: 'dos-coletas', hairColor: 'castano', shirtColor: 'azul', skinTone: 'media',
      accessory: 'ninguno', topStyle: 'blusa', bottomStyle: 'falda',
    },
    rules: [{ from: '#fdfcf9', to: SHIRT_BLUE, tol: 48, rect: [52, 108, 0, 128] }],
  },
  {
    id: 'gal-trenzas-claras',
    base: 'gal-trenzas',
    name: 'Trenzas claras',
    characterId: 'nina',
    customization: {
      hairStyle: 'trenzas', hairColor: 'negro', shirtColor: 'azul', skinTone: 'clara',
      accessory: 'ninguno', topStyle: 'playera', bottomStyle: 'short',
    },
    rules: [{ from: '#ee9d45', to: SKIN.clara, tol: 72 }],
  },
  {
    id: 'gal-trenzas-blancas',
    base: 'gal-trenzas',
    name: 'Trenzas blancas',
    characterId: 'nina',
    customization: {
      hairStyle: 'trenzas', hairColor: 'negro', shirtColor: 'blanco', skinTone: 'bronce',
      accessory: 'ninguno', topStyle: 'playera', bottomStyle: 'short',
    },
    rules: [
      { from: '#ee9d45', to: SKIN.bronce, tol: 72 },
      { from: '#1662ca', to: SHIRT_WHITE, tol: 48, rect: [52, 108, 0, 128] },
    ],
  },
  {
    id: 'gal-princesa',
    base: 'gal-corona',
    name: 'Princesa',
    characterId: 'nina',
    customization: {
      hairStyle: 'coleta', hairColor: 'rubio', shirtColor: 'azul', skinTone: 'clara',
      accessory: 'corona', topStyle: 'playera', bottomStyle: 'falda',
    },
    rules: [
      { from: '#742a8a', to: HAIR.rubio, tol: 96 },
      { from: '#f39d59', to: SKIN.clara, tol: 68 },
    ],
  },
  {
    id: 'gal-corona-roja',
    base: 'gal-corona',
    name: 'Corona roja',
    characterId: 'nina',
    customization: {
      hairStyle: 'coleta', hairColor: 'rojo', shirtColor: 'azul', skinTone: 'media',
      accessory: 'corona', topStyle: 'playera', bottomStyle: 'falda',
    },
    rules: [
      { from: '#742a8a', to: HAIR.rojo, tol: 96 },
      { from: '#f39d59', to: SKIN.media, tol: 68 },
    ],
  },
  {
    id: 'gal-reina',
    base: 'gal-corona',
    name: 'Reina',
    characterId: 'nina',
    customization: {
      hairStyle: 'coleta', hairColor: 'negro', shirtColor: 'blanco', skinTone: 'morena',
      accessory: 'corona', topStyle: 'playera', bottomStyle: 'falda',
    },
    rules: [
      { from: '#742a8a', to: HAIR.negro, tol: 96 },
      { from: '#f39d59', to: SKIN.morena, tol: 68 },
      { from: '#63acf9', to: SHIRT_WHITE, tol: 55, rect: [50, 108, 0, 128] },
    ],
  },
  {
    id: 'gal-rizos-dorados',
    base: 'gal-rizos',
    name: 'Rizos dorados',
    characterId: 'nina',
    customization: {
      hairStyle: 'rizos', hairColor: 'rubio', shirtColor: 'blanco', skinTone: 'media',
      accessory: 'mono', topStyle: 'blusa', bottomStyle: 'falda',
    },
    rules: [
      { from: '#251d24', to: HAIR.rubio, tol: 18 },
      { from: '#ab6943', to: SKIN.media, tol: 24 },
    ],
  },
  {
    id: 'gal-rizos-azules',
    base: 'gal-rizos',
    name: 'Rizos azules',
    characterId: 'nina',
    customization: {
      hairStyle: 'rizos', hairColor: 'azul', shirtColor: 'blanco', skinTone: 'media',
      accessory: 'mono', topStyle: 'blusa', bottomStyle: 'falda',
    },
    rules: [
      { from: '#251d24', to: HAIR.azul, tol: 18 },
      { from: '#ab6943', to: SKIN.media, tol: 24 },
    ],
  },
  {
    id: 'gal-rizos-castanos',
    base: 'gal-rizos',
    name: 'Rizos castaños',
    characterId: 'nina',
    customization: {
      hairStyle: 'rizos', hairColor: 'castano', shirtColor: 'blanco', skinTone: 'morena',
      accessory: 'mono', topStyle: 'blusa', bottomStyle: 'falda',
    },
    rules: [
      { from: '#251d24', to: HAIR.castano, tol: 18 },
      { from: '#ab6943', to: SKIN.morena, tol: 24 },
    ],
  },
  // Niños (11 variantes sobre 4 hojas base conformes: fleco, gorra, oscuro, crespo)
  {
    id: 'gal-fleco-rubio',
    base: 'gal-fleco',
    name: 'Flequillo rubio',
    characterId: 'nino',
    customization: {
      hairStyle: 'fleco', hairColor: 'rubio', shirtColor: 'blanco', skinTone: 'media',
      accessory: 'ninguno', topStyle: 'playera', bottomStyle: 'pantalon',
    },
    rules: [
      { from: '#683714', to: HAIR.rubio, tol: 92, rect: [0, 78, 0, 128] },
      { from: '#fbad59', to: SKIN.media, tol: 68 },
    ],
  },
  {
    id: 'gal-fleco-rojo',
    base: 'gal-fleco',
    name: 'Flequillo rojo',
    characterId: 'nino',
    customization: {
      hairStyle: 'fleco', hairColor: 'rojo', shirtColor: 'blanco', skinTone: 'clara',
      accessory: 'ninguno', topStyle: 'playera', bottomStyle: 'pantalon',
    },
    rules: [
      { from: '#683714', to: HAIR.rojo, tol: 92, rect: [0, 78, 0, 128] },
      { from: '#fbad59', to: SKIN.clara, tol: 68 },
    ],
  },
  {
    id: 'gal-fleco-oscuro',
    base: 'gal-fleco',
    name: 'Flequillo oscuro',
    characterId: 'nino',
    customization: {
      hairStyle: 'fleco', hairColor: 'negro', shirtColor: 'blanco', skinTone: 'morena',
      accessory: 'ninguno', topStyle: 'playera', bottomStyle: 'pantalon',
    },
    rules: [
      { from: '#683714', to: HAIR.negro, tol: 92, rect: [0, 78, 0, 128] },
      { from: '#fbad59', to: SKIN.morena, tol: 68 },
    ],
  },
  {
    id: 'gal-gorra-roja',
    base: 'gal-gorra',
    name: 'Gorra roja',
    characterId: 'nino',
    customization: {
      hairStyle: 'corto', hairColor: 'rojo', shirtColor: 'blanco', skinTone: 'morena',
      accessory: 'gorra', topStyle: 'playera', bottomStyle: 'short',
    },
    rules: [
      { from: '#1b5bb6', to: CAP_ROJA, tol: 130, rect: [0, 78, 0, 128] },
      { from: '#fcd6a8', to: SKIN.morena, tol: 72 },
    ],
  },
  {
    id: 'gal-gorra-amarilla',
    base: 'gal-gorra',
    name: 'Gorra amarilla',
    characterId: 'nino',
    customization: {
      hairStyle: 'corto', hairColor: 'rubio', shirtColor: 'blanco', skinTone: 'clara',
      accessory: 'gorra', topStyle: 'playera', bottomStyle: 'short',
    },
    rules: [
      { from: '#1b5bb6', to: CAP_AMARILLA, tol: 130, rect: [0, 78, 0, 128] },
      { from: '#fcd6a8', to: SKIN.clara, tol: 72 },
    ],
  },
  {
    id: 'gal-oscuro-claro',
    base: 'gal-oscuro',
    name: 'Lentes claros',
    characterId: 'nino',
    customization: {
      hairStyle: 'corto', hairColor: 'negro', shirtColor: 'blanco', skinTone: 'media',
      accessory: 'lentes', topStyle: 'playera', bottomStyle: 'pantalon',
    },
    rules: [{ from: '#fcd4a9', to: SKIN.media, tol: 70 }],
  },
  {
    id: 'gal-oscuro-moreno',
    base: 'gal-oscuro',
    name: 'Lentes morenos',
    characterId: 'nino',
    customization: {
      hairStyle: 'corto', hairColor: 'negro', shirtColor: 'blanco', skinTone: 'morena',
      accessory: 'lentes', topStyle: 'playera', bottomStyle: 'pantalon',
    },
    rules: [{ from: '#fcd4a9', to: SKIN.morena, tol: 70 }],
  },
  {
    id: 'gal-crespo-rubio',
    base: 'gal-crespo',
    name: 'Crespo rubio',
    characterId: 'nino',
    customization: {
      hairStyle: 'rizos', hairColor: 'rubio', shirtColor: 'blanco', skinTone: 'media',
      accessory: 'ninguno', topStyle: 'playera', bottomStyle: 'short',
    },
    rules: [
      { from: '#29150b', to: HAIR.rubio, tol: 82 },
      { from: '#c47655', to: SKIN.media, tol: 95 },
    ],
  },
  {
    id: 'gal-crespo-oscuro',
    base: 'gal-crespo',
    name: 'Crespo oscuro',
    characterId: 'nino',
    customization: {
      hairStyle: 'rizos', hairColor: 'negro', shirtColor: 'blanco', skinTone: 'morena',
      accessory: 'ninguno', topStyle: 'playera', bottomStyle: 'short',
    },
    rules: [
      { from: '#29150b', to: HAIR.negro, tol: 82 },
      { from: '#c47655', to: SKIN.morena, tol: 95 },
    ],
  },
  {
    id: 'gal-crespo-rojo',
    base: 'gal-crespo',
    name: 'Crespo rojo',
    characterId: 'nino',
    customization: {
      hairStyle: 'rizos', hairColor: 'rojo', shirtColor: 'blanco', skinTone: 'media',
      accessory: 'ninguno', topStyle: 'playera', bottomStyle: 'short',
    },
    rules: [
      { from: '#29150b', to: HAIR.rojo, tol: 82 },
      { from: '#c47655', to: SKIN.media, tol: 95 },
    ],
  },
  {
    id: 'gal-crespo-azul',
    base: 'gal-crespo',
    name: 'Crespo azul',
    characterId: 'nino',
    customization: {
      hairStyle: 'rizos', hairColor: 'castano', shirtColor: 'azul', skinTone: 'bronce',
      accessory: 'ninguno', topStyle: 'playera', bottomStyle: 'short',
    },
    rules: [{ from: '#fbfcfc', to: SHIRT_BLUE, tol: 45, rect: [52, 112, 0, 128] }],
  },
];

const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ??
    (process.platform === 'win32'
      ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
      : undefined),
  headless: true,
  args: ['--no-first-run', '--disable-gpu'],
});
const page = await browser.newPage();
fs.mkdirSync(PREVIEW_DIR, { recursive: true });

async function processSheet(src, rules) {
  return page.evaluate(
    async ({ src, rules, cellW, cellH }) => {
      const img = await new Promise((resolve, reject) => {
        const node = new Image();
        node.onload = () => resolve(node);
        node.onerror = reject;
        node.src = src;
      });
      const canvas = new OffscreenCanvas(img.width, img.height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0);
      const image = ctx.getImageData(0, 0, img.width, img.height);
      const d = image.data;

      const parseHex = (hex) => [
        Number.parseInt(hex.slice(1, 3), 16),
        Number.parseInt(hex.slice(3, 5), 16),
        Number.parseInt(hex.slice(5, 7), 16),
      ];
      const rgbToHsl = ([r, g, b]) => {
        const rn = r / 255, gn = g / 255, bn = b / 255;
        const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
        let h = 0, s = 0;
        const l = (max + min) / 2;
        if (max !== min) {
          const delta = max - min;
          s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
          if (max === rn) h = (gn - bn) / delta + (gn < bn ? 6 : 0);
          else if (max === gn) h = (bn - rn) / delta + 2;
          else h = (rn - gn) / delta + 4;
          h *= 60;
        }
        return { h, s, l };
      };
      const hslToRgb = ({ h, s, l }) => {
        const c = (1 - Math.abs(2 * l - 1)) * s;
        const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
        const m = l - c / 2;
        let r = 0, g = 0, b = 0;
        if (h < 60) [r, g, b] = [c, x, 0];
        else if (h < 120) [r, g, b] = [x, c, 0];
        else if (h < 180) [r, g, b] = [0, c, x];
        else if (h < 240) [r, g, b] = [0, x, c];
        else if (h < 300) [r, g, b] = [x, 0, c];
        else [r, g, b] = [c, 0, x];
        return [
          Math.round((r + m) * 255),
          Math.round((g + m) * 255),
          Math.round((b + m) * 255),
        ];
      };

      const compiled = rules.map((rule) => ({
        from: parseHex(rule.from),
        to: parseHex(rule.to),
        tol: rule.tol,
        rect: rule.rect ?? null,
        fromHsl: rgbToHsl(parseHex(rule.from)),
        toHsl: rgbToHsl(parseHex(rule.to)),
      }));

      for (let y = 0; y < img.height; y += 1) {
        const cellY = y % cellH;
        for (let x = 0; x < img.width; x += 1) {
          const i = (y * img.width + x) * 4;
          if (d[i + 3] < 24) continue;
          const cellX = x % cellW;
          const r = d[i], g = d[i + 1], b = d[i + 2];
          let best = null;
          let bestScore = Infinity;
          for (const rule of compiled) {
            if (rule.rect) {
              const [y0, y1, x0, x1] = rule.rect;
              if (cellY < y0 || cellY > y1 || cellX < x0 || cellX > x1) continue;
            }
            const dist = Math.hypot(r - rule.from[0], g - rule.from[1], b - rule.from[2]);
            if (dist > rule.tol) continue;
            const score = dist / rule.tol;
            if (score < bestScore) {
              bestScore = score;
              best = rule;
            }
          }
          if (!best) continue;
          const p = rgbToHsl([r, g, b]);
          const { fromHsl, toHsl } = best;
          const l = Math.min(1, Math.max(0, p.l + (toHsl.l - fromHsl.l)));
          const s =
            toHsl.s < 0.08
              ? Math.min(1, Math.max(0, p.s * 0.18))
              : Math.min(1, Math.max(0, p.s + (toHsl.s - fromHsl.s)));
          const [nr, ng, nb] = hslToRgb({ h: toHsl.h, s, l });
          d[i] = nr;
          d[i + 1] = ng;
          d[i + 2] = nb;
        }
      }
      ctx.putImageData(image, 0, 0);

      const preview = new OffscreenCanvas(img.width, cellH);
      const pctx = preview.getContext('2d');
      pctx.imageSmoothingEnabled = false;
      pctx.drawImage(canvas, 0, 0);
      const toBase64 = async (surface) => {
        const blob = await surface.convertToBlob({ type: 'image/png' });
        const bytes = new Uint8Array(await blob.arrayBuffer());
        let binary = '';
        for (const byte of bytes) binary += String.fromCharCode(byte);
        return btoa(binary);
      };
      return { sheet: await toBase64(canvas), preview: await toBase64(preview) };
    },
    { src, rules, cellW: CELL_W, cellH: CELL_H },
  );
}

// Procesa y guarda las hojas base que necesitan correcciones de uniforme.
const baseCache = new Map();
for (const [base, fixes] of Object.entries(BASE_FIXES)) {
  const file = path.join(PUBLIC, `${base}.png`);
  const bytes = fs.readFileSync(file);
  const result = await processSheet(`data:image/png;base64,${bytes.toString('base64')}`, fixes);
  const fixed = Buffer.from(result.sheet, 'base64');
  fs.writeFileSync(file, fixed);
  baseCache.set(base, `data:image/png;base64,${result.sheet}`);
  console.log(`${base}: hoja base corregida (${fixed.length} bytes)`);
}

const baseData = (base) => {
  if (!baseCache.has(base)) {
    const bytes = fs.readFileSync(path.join(PUBLIC, `${base}.png`));
    baseCache.set(base, `data:image/png;base64,${bytes.toString('base64')}`);
  }
  return baseCache.get(base);
};

const previews = [];
for (const variant of VARIANTS) {
  const out = await processSheet(baseData(variant.base), variant.rules);
  fs.writeFileSync(path.join(PUBLIC, `${variant.id}.png`), Buffer.from(out.sheet, 'base64'));
  fs.writeFileSync(path.join(PREVIEW_DIR, `preview-${variant.id}.png`), Buffer.from(out.preview, 'base64'));
  previews.push({ id: variant.id, name: variant.name, preview: out.preview });
  console.log(`${variant.id}: ${fs.statSync(path.join(PUBLIC, `${variant.id}.png`)).size} bytes`);
}

// Hoja de contacto para revisión visual.
const contact = await page.evaluate(async (items) => {
  const cols = 5;
  const rows = Math.ceil(items.length / cols);
  const cellW = 150;
  const cellH = 186;
  const canvas = new OffscreenCanvas(cols * cellW, rows * (cellH + 28));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff8ea';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    const img = await new Promise((resolve, reject) => {
      const node = new Image();
      node.onload = () => resolve(node);
      node.onerror = reject;
      node.src = `data:image/png;base64,${item.preview}`;
    });
    const col = index % cols;
    const row = Math.floor(index / cols);
    ctx.drawImage(img, 0, 0, 128, 176, col * cellW + 11, row * (cellH + 28), 128, 176);
    ctx.fillStyle = '#14324e';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.name, col * cellW + cellW / 2, row * (cellH + 28) + cellH + 16);
  }
  const blob = await canvas.convertToBlob({ type: 'image/png' });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}, previews);
fs.writeFileSync(path.join(PREVIEW_DIR, 'contact-sheet-variants.png'), Buffer.from(contact, 'base64'));

await browser.close();
console.log(`Listas ${VARIANTS.length} variantes.`);
