/*
 * Genera el reparto fijo con PixelLab v2 y descarga cada ZIP en `.pixellab/`.
 * Uso: set -a && . workers/aventura-api/.dev.vars && set +a && node scripts/pixellab-cast.mjs mia gael
 * Reanudable: el estado vive en `.pixellab/state.json` y no recrea personajes existentes.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const API = 'https://api.pixellab.ai/v2';
const OUT = '.pixellab';
const STATE_PATH = path.join(OUT, 'state.json');

const CHARACTERS = {
  mia: {
    name: 'Mia',
    description:
      'Chibi kindergarten girl, six years old, Latina, big head and small body, warm medium skin, brown hair in a high ponytail tied with a blue ribbon bow, white short-sleeve school blouse, blue pleated skirt, white socks, black Mary Jane shoes, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  gael: {
    name: 'Gael',
    description:
      'Chibi kindergarten boy, six years old, Latino, big head and small body, tan skin, short black hair, yellow baseball cap, blue short-sleeve polo shirt, blue shorts, white socks, black sneakers, cheerful smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  ceci: {
    static: true,
    name: 'Ceci',
    description:
      'Chibi school principal woman, adult, big head and small body, light skin, short black bob hair with bangs, white short-sleeve blouse, blue knee-length skirt, black shoes, warm smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  carlitos: {
    static: true,
    name: 'Carlitos',
    description:
      'Chibi school caretaker man, adult, big head and small body, tan skin, short brown hair, yellow baseball cap, blue short-sleeve t-shirt, blue shorts, white socks, dark sneakers, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  vale: {
    static: true,
    name: 'Vale',
    description:
      'Chibi kindergarten teacher woman, adult, big head and small body, medium skin, black hair in a ponytail, round glasses, white short-sleeve blouse, blue knee-length skirt, black shoes, kind smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  cristy: {
    static: true,
    name: 'Miss Cristy',
    description:
      'Chibi English teacher woman, adult, big head and small body, slightly robust build, medium skin, brown hair in a ponytail, blue short-sleeve blouse, blue knee-length skirt, black shoes, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  fer: {
    static: true,
    name: 'Fer',
    description:
      'Chibi kindergarten teacher woman, adult, big head and small body, light skin, blonde hair with straight bangs, blue short-sleeve blouse, blue knee-length skirt, black shoes, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  yuyi: {
    static: true,
    name: 'Yuyi',
    description:
      'Chibi kindergarten teacher woman, adult, big head and small body, tan skin, black hair in two long braids with a small hair bow, blue short-sleeve blouse, blue knee-length skirt, black shoes, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  wendy: {
    static: true,
    name: 'Wendy',
    description:
      'Chibi kindergarten teacher woman, adult, big head and small body, tan skin, brown hair in two long braids, blue short-sleeve blouse, blue knee-length skirt, black shoes, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  karlita: {
    static: true,
    name: 'Karlita',
    description:
      'Chibi kindergarten teacher woman, adult, big head and small body, medium skin, black hair in a ponytail with a small hair bow, blue short-sleeve blouse, blue knee-length skirt, black shoes, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  jesi: {
    static: true,
    name: 'Jesi',
    description:
      'Chibi kindergarten teacher woman, adult, big head and small body, slightly robust build, tan skin, brown hair in two long braids, round glasses, white short-sleeve blouse, blue knee-length skirt, black shoes, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  diane: {
    static: true,
    name: 'Diane',
    description:
      'Chibi kindergarten teacher woman, adult, big head and small body, light tan skin, brown hair with straight bangs, white short-sleeve blouse, blue knee-length skirt, black shoes, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  aranza: {
    static: true,
    name: 'Aranza',
    description:
      'Chibi art teacher woman, adult, big head and small body, light skin, brown hair in a high ponytail, white short-sleeve blouse, blue knee-length skirt, black shoes, cheerful smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  julia: {
    static: true,
    name: 'Julia',
    description:
      'Chibi art teacher woman, adult, big head and small body, light tan skin, black hair with straight bangs, white short-sleeve blouse, blue knee-length skirt, black shoes, warm smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'alumno-1': {
    static: true,
    name: 'Sofia',
    description:
      'Chibi kindergarten girl, six years old, big head and small body, medium skin, brown hair in two braids with a small hair bow, white short-sleeve school blouse, blue pleated skirt, white socks, black Mary Jane shoes, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'alumno-2': {
    static: true,
    name: 'Diego',
    description:
      'Chibi kindergarten boy, six years old, big head and small body, tan skin, short black hair, white short-sleeve t-shirt, blue shorts, white socks, black sneakers, cheerful smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'alumno-3': {
    static: true,
    name: 'Valeria',
    description:
      'Chibi kindergarten girl, six years old, big head and small body, light skin, blonde hair in a high ponytail with a small blue hair bow, blue short-sleeve t-shirt, blue pleated skirt, white socks, black Mary Jane shoes, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'alumno-4': {
    static: true,
    name: 'Mateo',
    description:
      'Chibi kindergarten boy, six years old, big head and small body, medium skin, brown hair with straight bangs, round glasses, white short-sleeve t-shirt, blue shorts, white socks, black sneakers, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'alumno-5': {
    static: true,
    name: 'Camila',
    description:
      'Chibi kindergarten girl, six years old, big head and small body, tan skin, black hair in a ponytail, blue short-sleeve blouse, blue pleated skirt, white socks, black Mary Jane shoes, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'alumno-6': {
    static: true,
    name: 'Leo',
    description:
      'Chibi kindergarten boy, six years old, big head and small body, light skin, short red hair, white short-sleeve t-shirt, blue shorts, white socks, black sneakers, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
  'miss-nat': {
    static: true,
    name: 'Miss Nat',
    description:
      'Chibi English teacher woman, adult, big head and small body, light skin, bright golden blonde hair the color of wheat, hair in a high ponytail, solid light blue short-sleeve blouse with no stripes, blue knee-length skirt, black shoes, friendly smile, standing front view, full body, centered, transparent background, clean dark outlines, 16-bit pixel art, bright cheerful palette.',
  },
};

if (!process.env.PIXELLAB_API_KEY) {
  throw new Error('PIXELLAB_API_KEY no esta en el entorno. Carga .dev.vars primero.');
}

await fs.mkdir(OUT, { recursive: true });
let state = {};
try {
  state = JSON.parse(await fs.readFile(STATE_PATH, 'utf8'));
} catch {
  state = {};
}

async function api(pathname, options = {}) {
  const response = await fetch(`${API}${pathname}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${process.env.PIXELLAB_API_KEY}`,
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`${options.method ?? 'GET'} ${pathname} -> ${response.status}: ${body.slice(0, 400)}`);
  }
  const type = response.headers.get('content-type') ?? '';
  if (type.includes('application/json')) return response.json();
  return response.arrayBuffer();
}

async function waitJob(jobId, label) {
  const started = Date.now();
  for (;;) {
    const job = await api(`/background-jobs/${jobId}`);
    if (job.status === 'completed') {
      console.log(`  ${label}: completado (${Math.round((Date.now() - started) / 1000)}s)`);
      return job;
    }
    if (job.status === 'failed') throw new Error(`${label} fallo: ${JSON.stringify(job).slice(0, 500)}`);
    if (Date.now() - started > 20 * 60 * 1000) throw new Error(`${label} excedio 20 min`);
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
}

async function getCharacter(key) {
  const def = CHARACTERS[key];
  if (!def) throw new Error(`Personaje desconocido: ${key}`);
  const existing = state[key];
  if (existing?.characterId && existing?.created) {
    console.log(`${key}: reutiliza personaje ${existing.characterId}`);
    return existing;
  }
  console.log(`${key}: creando personaje 128x128...`);
  const created = await api('/create-character-v3', {
    method: 'POST',
    body: JSON.stringify({
      description: def.description,
      name: def.name,
      image_size: { width: 128, height: 128 },
      view: 'low top-down',
      template_id: 'mannequin',
      no_background: true,
    }),
  });
  console.log(`  job ${created.background_job_id}`);
  const job = await waitJob(created.background_job_id, 'personaje');
  state[key] = {
    ...existing,
    characterId: created.character_id,
    created: true,
    creationJob: created.background_job_id,
    creationResult: job.last_response ?? null,
  };
  await fs.writeFile(STATE_PATH, JSON.stringify(state, null, 2));
  return state[key];
}

async function animateWalk(key) {
  const entry = await getCharacter(key);
  if (CHARACTERS[key].static) {
    console.log(`${key}: NPC estatico, sin caminata`);
    return entry;
  }
  if (entry.walk?.completed) {
    console.log(`${key}: caminata ya generada`);
    return entry;
  }
  console.log(`${key}: animando caminata sur/norte/este (1 direccion a la vez)...`);
  let groupId = entry.walk?.animationGroupId ?? null;
  const directions = { ...(entry.walk?.directions ?? {}) };
  if (Object.keys(directions).length === 0 && entry.walk?.jobIds?.length) {
    directions.south = entry.walk.jobIds[0];
  }
  const done = new Set(entry.walk?.done ?? []);
  for (const direction of ['south', 'north', 'east']) {
    if (done.has(direction)) continue;
    let jobId = directions[direction];
    if (!jobId) {
      const response = await api('/characters/animations', {
        method: 'POST',
        body: JSON.stringify({
          character_id: entry.characterId,
          animation_name: 'walk',
          mode: 'template',
          template_animation_id: 'walking',
          directions: [direction],
          ...(groupId ? { animation_group_id: groupId } : {}),
        }),
      });
      groupId = response.animation_group_id ?? groupId;
      jobId = response.background_job_ids[0];
      directions[direction] = jobId;
      entry.walk = { completed: false, animationGroupId: groupId, directions, done: [...done] };
      await fs.writeFile(STATE_PATH, JSON.stringify(state, null, 2));
    }
    await waitJob(jobId, `caminata ${direction}`);
    done.add(direction);
    entry.walk = { completed: false, animationGroupId: groupId, directions, done: [...done] };
    await fs.writeFile(STATE_PATH, JSON.stringify(state, null, 2));
  }
  entry.walk = {
    completed: true,
    animationGroupId: groupId,
    directions,
    done: [...done],
    jobIds: Object.values(directions),
  };
  await fs.writeFile(STATE_PATH, JSON.stringify(state, null, 2));
  return entry;
}

async function download(key) {
  const entry = state[key];
  if (!entry?.characterId) throw new Error(`${key} no tiene personaje`);
  const zipPath = path.join(OUT, `${key}.zip`);
  const buffer = await api(`/characters/${entry.characterId}/zip`);
  await fs.writeFile(zipPath, Buffer.from(buffer));
  const dir = path.join(OUT, key);
  await fs.rm(dir, { recursive: true, force: true });
  await fs.mkdir(dir, { recursive: true });
  execFileSync('unzip', ['-q', '-o', zipPath, '-d', dir]);
  const files = [];
  async function walk(current) {
    for (const item of await fs.readdir(current, { withFileTypes: true })) {
      const full = path.join(current, item.name);
      if (item.isDirectory()) await walk(full);
      else files.push(path.relative(dir, full));
    }
  }
  await walk(dir);
  console.log(`${key}: ${files.length} archivos descargados`);
  console.log(files.filter((file) => /rotations|walk|metadata/i.test(file)).slice(0, 40).join('\n'));
  entry.downloaded = true;
  await fs.writeFile(STATE_PATH, JSON.stringify(state, null, 2));
}

const keys = process.argv.slice(2);
if (keys.length === 0) throw new Error('Uso: node .pixellab-gen.mjs mia [gael ...]');
for (const key of keys) {
  await animateWalk(key);
  await download(key);
}
