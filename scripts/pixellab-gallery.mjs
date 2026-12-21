// Genera avatares estáticos de la galería con PixelLab (pixflux, 128x128) y los
// deja listos para `scripts/pixellab-sheets.mjs`.
// Uso: node scripts/pixellab-gallery.mjs gal-rizos [gal-crespo ...]
import fs from 'node:fs/promises';
import path from 'node:path';

const API = 'https://api.pixellab.ai';
const OUT = '.art-source/gallery';
const ROT = '.pixellab';

const LOOKS = {
  'gal-rizos': {
    name: 'Rizos',
    description:
      'Chibi kindergarten girl, six years old, Latina, big head and small body, bronze skin, black curly afro hair in a cute rounded puff with a small blue ribbon bow, white short-sleeve school blouse, blue pleated skirt, white socks, black Mary Jane shoes, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'gal-crespo': {
    name: 'Crespo',
    description:
      'Chibi kindergarten boy, six years old, Latino, big head and small body, bronze skin, short curly brown hair, white short-sleeve t-shirt, blue shorts, white socks, black sneakers, cheerful smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  // Nuevas niñas (2026-12-21)
  'gal-ondas': {
    name: 'Ondas',
    description:
      'Chibi kindergarten girl, six years old, Latina, big head and small body, medium brown skin, long wavy chestnut hair falling over her shoulders, white short-sleeve school blouse with a small blue ribbon at the collar, blue pleated skirt, white socks, black Mary Jane shoes, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'gal-mono': {
    name: 'Moño',
    description:
      'Chibi kindergarten girl, six years old, Latina, big head and small body, brown skin, black hair in a high ponytail with a big blue bow, white short-sleeve school blouse, blue pleated skirt, white socks, black Mary Jane shoes, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'gal-cinta': {
    name: 'Cinta',
    description:
      'Chibi kindergarten girl, six years old, big head and small body, fair skin, straight auburn red hair in a bob with bangs and a blue headband, white short-sleeve school blouse, blue trousers, white socks, black shoes, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'gal-trenzas-altas': {
    name: 'Trenzas altas',
    description:
      'Chibi kindergarten girl, six years old, big head and small body, dark bronze skin, black hair in two high braids with blue ties, blue short-sleeve school t-shirt, blue shorts, white socks, black sneakers, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'gal-bucles': {
    name: 'Bucles',
    description:
      'Chibi kindergarten girl, six years old, big head and small body, fair skin, shoulder-length curly blonde hair with small blue hair clips, white short-sleeve school blouse, blue pleated skirt, white socks, black Mary Jane shoes, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'gal-coletas-rojas': {
    name: 'Coletas rojas',
    description:
      'Chibi kindergarten girl, six years old, big head and small body, medium tan skin, auburn red hair in two high pigtails with blue ribbons, white short-sleeve school t-shirt, blue shorts, white socks, black sneakers, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'gal-reina': {
    name: 'Reina',
    description:
      'Chibi kindergarten girl, six years old, big head and small body, light skin, long straight dark brown hair with a small golden crown, blue short-sleeve school t-shirt, blue pleated skirt, white socks, black shoes, confident friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'gal-melena': {
    name: 'Melena',
    description:
      'Chibi kindergarten girl, six years old, big head and small body, bronze skin, long wavy black hair, round glasses with blue frames, white short-sleeve school blouse, blue trousers, white socks, black shoes, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'gal-chispas': {
    name: 'Chispas',
    description:
      'Chibi kindergarten girl, six years old, big head and small body, fair skin, short blonde bob hair with bangs and a small blue bow, blue short-sleeve school t-shirt, blue shorts, white socks, black sneakers, bright cheerful smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'gal-dorada': {
    name: 'Dorada',
    description:
      'Chibi kindergarten girl, six years old, big head and small body, medium brown skin, golden-brown curly hair in two rounded puffs, white short-sleeve school blouse, blue pleated skirt, white socks, black Mary Jane shoes, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  // Nuevos niños (2026-12-21)
  'gal-rizo-corto': {
    name: 'Rizo corto',
    description:
      'Chibi kindergarten boy, six years old, big head and small body, fair skin, short curly dark brown hair, blue short-sleeve school t-shirt, blue trousers, white socks, black sneakers, cheerful smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'gal-rubio': {
    name: 'Rubio',
    description:
      'Chibi kindergarten boy, six years old, big head and small body, fair skin, short side-parted blonde hair, white short-sleeve school t-shirt, blue shorts, white socks, black sneakers, cheerful smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'gal-trencitas': {
    name: 'Trencitas',
    description:
      'Chibi kindergarten boy, six years old, big head and small body, bronze skin, black hair styled in short neat cornrow braids, white short-sleeve school t-shirt, blue trousers, white socks, black sneakers, cheerful smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'gal-lentes-rojos': {
    name: 'Lentes rojos',
    description:
      'Chibi kindergarten boy, six years old, big head and small body, fair skin with freckles, short messy auburn hair, round glasses, white short-sleeve school t-shirt, blue shorts, white socks, black sneakers, cheerful smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'gal-gorra-azul': {
    name: 'Gorra azul',
    description:
      'Chibi kindergarten boy, six years old, big head and small body, tan brown skin, short black hair, blue baseball cap, white short-sleeve school t-shirt, blue trousers, white socks, black sneakers, cheerful smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'gal-coletita': {
    name: 'Coletita',
    description:
      'Chibi kindergarten boy, six years old, big head and small body, medium brown skin, short brown hair with a tiny top knot, blue short-sleeve school t-shirt, blue shorts, white socks, black sneakers, cheerful smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'gal-ondulado': {
    name: 'Ondulado',
    description:
      'Chibi kindergarten boy, six years old, big head and small body, medium tan skin, wavy chestnut hair with side bangs, white short-sleeve school t-shirt, blue shorts, white socks, black sneakers, cheerful smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'gal-rizos-oscuros': {
    name: 'Rizos oscuros',
    description:
      'Chibi kindergarten boy, six years old, big head and small body, bronze skin, short black curly hair, round glasses, blue short-sleeve school t-shirt, blue shorts, white socks, black sneakers, cheerful smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'gal-rey': {
    name: 'Rey',
    description:
      'Chibi kindergarten boy, six years old, big head and small body, medium brown skin, short dark brown hair, small golden crown, white short-sleeve school t-shirt, blue trousers, white socks, black sneakers, cheerful smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'gal-flequillo-claro': {
    name: 'Flequillo claro',
    description:
      'Chibi kindergarten boy, six years old, big head and small body, brown skin, straight light brown hair with bangs, blue short-sleeve school t-shirt, blue trousers, white socks, black sneakers, cheerful smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
};

const varsPath = 'workers/aventura-api/.dev.vars';
let key = process.env.PIXELLAB_API_KEY;
if (!key) {
  try {
    const vars = await fs.readFile(varsPath, 'utf8');
    key = vars
      .split(/\r?\n/)
      .map((line) => line.match(/^\s*PIXELLAB_API_KEY\s*=\s*(.+?)\s*$/)?.[1])
      .find(Boolean)
      ?.replace(/^["']|["']$/g, '');
  } catch {
    // sin archivo local
  }
}
if (!key) throw new Error('Falta PIXELLAB_API_KEY en .dev.vars o en el entorno.');

async function api(pathname, options = {}) {
  const response = await fetch(`${API}${pathname}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });
  const text = await response.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  if (!response.ok) {
    throw new Error(`${options.method ?? 'GET'} ${pathname} -> ${response.status}: ${String(text).slice(0, 500)}`);
  }
  return body;
}

const balance = await api('/v2/balance');
console.log('balance inicial:', JSON.stringify(balance));

const keys = process.argv.slice(2);
if (keys.length === 0) throw new Error('Uso: node scripts/pixellab-gallery.mjs gal-rizos [...]');
await fs.mkdir(OUT, { recursive: true });

for (const id of keys) {
  const look = LOOKS[id];
  if (!look) throw new Error(`Look desconocido: ${id}`);
  const target = path.join(OUT, `${id}.png`);
  let pngBytes;
  try {
    pngBytes = await fs.readFile(target);
    console.log(`${id}: ya existe ${target}; se reutiliza`);
  } catch {
    console.log(`${id}: generando con pixflux...`);
    const result = await api('/v2/create-image-pixflux', {
      method: 'POST',
      body: JSON.stringify({
        description: look.description,
        image_size: { width: 128, height: 128 },
        no_background: true,
        view: 'low top-down',
        direction: 'south',
        text_guidance_scale: 8,
      }),
    });
    const raw = result.image?.base64 ?? '';
    const base64 = raw.includes(',') ? raw.slice(raw.indexOf(',') + 1) : raw;
    if (base64.length < 100) throw new Error(`${id}: imagen vacía`);
    pngBytes = Buffer.from(base64, 'base64');
    await fs.writeFile(target, pngBytes);
    console.log(`${id}: ${pngBytes.length} bytes, usage ${JSON.stringify(result.usage ?? null)}`);
  }
  const rotations = path.join(ROT, id, 'Idle', 'rotations');
  await fs.mkdir(rotations, { recursive: true });
  for (const direction of ['south', 'north', 'east']) {
    await fs.writeFile(path.join(rotations, `${direction}.png`), pngBytes);
  }
}

const after = await api('/v2/balance');
console.log('balance final:', JSON.stringify(after));
