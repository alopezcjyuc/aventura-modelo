import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';

const BASE_URL = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
const ARTIFACTS = '.verify-audios';
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);

const EXPECTED = [
  'dialogo-rigo-saludo',
  'dialogo-rigo-cancha',
  'dialogo-rigo-mapa',
  'dialogo-betty-saludo',
  'dialogo-betty-entrada',
  'dialogo-betty-ayuda',
  'dialogo-alumno-7-saludo',
  'dialogo-alumno-7-cancha',
  'dialogo-alumno-7-mapa',
  'instruccion-mate-patrones',
  'instruccion-mate-figuras',
  'instruccion-mate-sumas',
  'instruccion-mate-restas',
  'instruccion-mate-clasificar',
  'instruccion-mate-medir',
  'instruccion-mate-mas-alta',
  'instruccion-mate-mas-baja',
];

await fs.mkdir(ARTIFACTS, { recursive: true });
const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-first-run', '--disable-gpu', '--mute-audio'],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'es-MX' });
const page = await context.newPage();
const problems = [];
page.on('console', (message) => {
  if (message.type() === 'error') problems.push(message.text());
});
page.on('pageerror', (error) => problems.push(error.message));
await page.goto(BASE_URL, { waitUntil: 'load' });
await page.waitForTimeout(1200);

const result = await page.evaluate(async (expected) => {
  const manifest = await (await fetch('./assets/manifest.json', { cache: 'no-store' })).json();
  const entries = new Map(manifest.entries.map((entry) => [entry.id, entry]));
  const rows = [];
  for (const id of expected) {
    const entry = entries.get(id);
    if (!entry) {
      rows.push({ id, ok: false, error: 'sin entrada en el manifiesto' });
      continue;
    }
    const url = new URL(entry.file, document.baseURI).toString();
    try {
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const bytes = await response.arrayBuffer();
      if (bytes.byteLength < 1000) throw new Error(`archivo vacío (${bytes.byteLength} bytes)`);
      const context = new AudioContext();
      const decoded = await context.decodeAudioData(bytes.slice(0));
      const duration = Number(decoded.duration.toFixed(2));
      await context.close();
      if (duration < 0.3 || duration > 12) throw new Error(`duración inusual ${duration}s`);
      rows.push({
        id,
        ok: true,
        file: entry.file,
        kind: entry.kind,
        text: entry.text,
        bytes: bytes.byteLength,
        duration,
      });
    } catch (error) {
      rows.push({ id, ok: false, error: String(error?.message ?? error) });
    }
  }
  return { total: manifest.entries.length, rows };
}, EXPECTED);

const failures = [];
if (problems.length > 0) failures.push(`errores de consola: ${problems.join('; ')}`);
for (const row of result.rows) {
  if (!row.ok) failures.push(`${row.id}: ${row.error}`);
}

const summary = { checks: result.rows, problems, failures };
await fs.writeFile(`${ARTIFACTS}/summary.json`, JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
await browser.close();
if (failures.length > 0) process.exit(1);
