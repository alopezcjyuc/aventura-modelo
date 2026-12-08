/*
 * Genera los personajes que faltan con Retro Diffusion v2 y guarda los PNG en
 * `.retro/`. Después `pixellab-sheets.mjs` los normaliza a las hojas 768x528.
 * Uso: set -a && . workers/aventura-api/.dev.vars && set +a && node scripts/retrodiffusion-cast.mjs alumno-6 jesi
 * Costo: `--check` sólo consulta el precio (gratis); sin flag genera y cobra.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { chromium } from 'playwright-core';
import os from 'node:os';

const API = 'https://api.retrodiffusion.ai/v2';
const OUT = '.retro';
const STATE_PATH = path.join(OUT, 'state.json');
const STYLE = process.env.RD_STYLE ?? 'rd_core__default';
const NUM_IMAGES = Number(process.env.RD_IMAGES ?? 2);
const SIZE = 128;

const FRAMING =
  'full body head-to-toe visible, occupying about 90 percent of canvas height with a small empty margin above the head and below the feet, never cropped at the waist, no ground, no floor, no cast shadow under the feet, on a plain medium grey background';

const CHARACTERS = {
  'alumno-6': {
    name: 'Leo',
    seed: 6107,
    prompt: `Chibi kindergarten boy, six years old, big head and small body, light skin, short red hair, white short-sleeve t-shirt, blue shorts, white socks, black sneakers, friendly smile, standing front view facing the viewer, ${FRAMING}`,
  },
  jesi: {
    name: 'Jesi',
    seed: 6203,
    reference: '.pixellab/jesi/Idle/rotations/south.png',
    prompt: `The same kindergarten teacher as the reference image, now with a slightly robust build, a wider torso and rounder face, tan skin, brown hair in two long braids, round glasses, white short-sleeve blouse with two chest pockets, blue pleated knee-length skirt, white socks, black shoes, friendly smile, standing front view facing the viewer, ${FRAMING}`,
  },
};

const key = process.env.RETRO_API_KEY;
if (!key) throw new Error('RETRO_API_KEY no esta en el entorno. Carga .dev.vars primero.');

const checkOnly = process.argv.includes('--check');
const keys = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
if (keys.length === 0) throw new Error('Uso: node scripts/retrodiffusion-cast.mjs [--check] alumno-6 [jesi ...]');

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
      'X-RD-Token': key,
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`${options.method ?? 'GET'} ${pathname} -> ${response.status}: ${JSON.stringify(body).slice(0, 400)}`);
  }
  return body;
}

async function referenceImage(keyName) {
  const def = CHARACTERS[keyName];
  if (!def.reference) return null;
  const bytes = await fs.readFile(def.reference);
  return bytes.toString('base64');
}

async function buildPayload(keyName) {
  const def = CHARACTERS[keyName];
  const payload = {
    prompt: def.prompt,
    prompt_style: STYLE,
    width: SIZE,
    height: SIZE,
    num_images: NUM_IMAGES,
    remove_bg: true,
    seed: def.seed,
    upscale_output_factor: 1,
  };
  const reference = await referenceImage(keyName);
  if (reference) payload.reference_images = [reference];
  return payload;
}

async function waitTask(taskId) {
  const started = Date.now();
  for (;;) {
    const task = await api(`/inferences/tasks/${taskId}`);
    if (task.status === 'succeeded') return task.result;
    if (task.status === 'failed') throw new Error(`tarea fallo: ${JSON.stringify(task.error).slice(0, 400)}`);
    if (Date.now() - started > 10 * 60 * 1000) throw new Error('la tarea excedio 10 min');
    await new Promise((resolve) => setTimeout(resolve, 2500));
  }
}

async function saveImages(keyName, result) {
  const dir = path.join(OUT, keyName);
  await fs.mkdir(dir, { recursive: true });
  const saved = [];
  for (const [index, base64] of (result.base64_images ?? []).entries()) {
    const file = path.join(dir, `candidate-${index + 1}.png`);
    await fs.writeFile(file, Buffer.from(base64, 'base64'));
    saved.push(file);
  }
  for (const [index, url] of (result.output_urls ?? []).entries()) {
    const response = await fetch(url.replace(/^data:image\/png;base64,/, ''));
    if (!response.ok) continue;
    const bytes = Buffer.from(await response.arrayBuffer());
    const file = path.join(dir, `candidate-${(result.base64_images?.length ?? 0) + index + 1}.png`);
    await fs.writeFile(file, bytes);
    saved.push(file);
  }
  if (saved.length === 0) throw new Error(`${keyName}: la generacion no devolvio imagenes`);
  return saved;
}

async function inspect(files) {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH ??
      (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined),
    headless: true,
    args: ['--no-first-run', '--disable-gpu'],
  });
  const page = await browser.newPage();
  const rows = [];
  for (const file of files) {
    const bytes = await fs.readFile(file);
    rows.push({ file: path.basename(file), src: `data:image/png;base64,${bytes.toString('base64')}` });
  }
  const report = await page.evaluate(async (items) => {
    const load = (src) =>
      new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = src;
      });
    const output = [];
    for (const item of items) {
      const image = await load(item.src);
      const canvas = new OffscreenCanvas(image.width, image.height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(image, 0, 0);
      const data = ctx.getImageData(0, 0, image.width, image.height).data;
      let minX = image.width;
      let minY = image.height;
      let maxX = -1;
      let maxY = -1;
      let partial = 0;
      let opaque = 0;
      for (let y = 0; y < image.height; y += 1) {
        for (let x = 0; x < image.width; x += 1) {
          const alpha = data[(y * image.width + x) * 4 + 3];
          if (alpha > 0 && alpha < 255) partial += 1;
          if (alpha > 8) {
            opaque += 1;
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
          }
        }
      }
      const corners = [
        [0, 0],
        [image.width - 1, 0],
        [0, image.height - 1],
        [image.width - 1, image.height - 1],
      ].map(([x, y]) => data[(y * image.width + x) * 4 + 3]);
      output.push({
        file: item.file,
        width: image.width,
        height: image.height,
        bbox: { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 },
        opaque,
        partial,
        corners,
      });
    }
    return output;
  }, rows);
  await browser.close();
  return report;
}

const credits = await api('/inferences/credits');
console.log(`saldo disponible: $${Number(credits.balance).toFixed(2)}`);

for (const keyName of keys) {
  const def = CHARACTERS[keyName];
  if (!def) throw new Error(`Personaje desconocido: ${keyName}`);
  const payload = await buildPayload(keyName);

  if (checkOnly) {
    const estimate = await api('/inferences', {
      method: 'POST',
      body: JSON.stringify({ ...payload, check_cost: true }),
    });
    console.log(`${keyName}: costo estimado $${Number(estimate.balance_cost).toFixed(2)} (no se cobro)`);
    continue;
  }

  const signature = crypto.createHash('sha1').update(JSON.stringify(payload)).digest('hex');
  const previous = state[keyName];
  const idempotency =
    previous?.signature === signature && previous?.idempotency ? previous.idempotency : crypto.randomUUID();
  state[keyName] = { ...previous, signature, seed: def.seed, idempotency };
  await fs.writeFile(STATE_PATH, JSON.stringify(state, null, 2));

  console.log(`${keyName}: generando ${payload.num_images} propuestas...`);
  let accepted;
  try {
    accepted = await api('/inferences', {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotency },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    if (!String(error.message).includes('idempotency_conflict')) throw error;
    state[keyName].idempotency = crypto.randomUUID();
    await fs.writeFile(STATE_PATH, JSON.stringify(state, null, 2));
    accepted = await api('/inferences', {
      method: 'POST',
      headers: { 'Idempotency-Key': state[keyName].idempotency },
      body: JSON.stringify(payload),
    });
  }
  state[keyName].taskId = accepted.task_id;
  await fs.writeFile(STATE_PATH, JSON.stringify(state, null, 2));
  const result = await waitTask(accepted.task_id);
  const files = await saveImages(keyName, result);
  state[keyName].files = files;
  state[keyName].cost = result.balance_cost;
  await fs.writeFile(STATE_PATH, JSON.stringify(state, null, 2));
  console.log(
    `${keyName}: ${files.length} imagenes, costo $${Number(result.balance_cost).toFixed(2)}, saldo $${Number(result.remaining_balance).toFixed(2)}`,
  );
  console.table(await inspect(files));
}
