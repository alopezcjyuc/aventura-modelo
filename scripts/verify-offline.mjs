import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';

const BASE_URL = (process.env.PREVIEW_URL ?? 'http://127.0.0.1:4173/').replace(/\/?$/, '/');
const ARTIFACTS = process.env.ARTIFACTS_DIR ?? '.verify-offline';
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32'
    ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
    : undefined);

await fs.mkdir(ARTIFACTS, { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-first-run', '--disable-gpu', '--mute-audio'],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'es-MX' });
const problems = [];

function watch(page, label) {
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`${label} console: ${message.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`${label} pageerror: ${error.message}`));
}

const game = await context.newPage();
watch(game, 'game');

await game.goto(BASE_URL, { waitUntil: 'networkidle' });
await game.waitForSelector('canvas');
await game.waitForTimeout(1500);

await game.evaluate(async () => {
  await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller) {
    await new Promise((resolve) => {
      navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true });
      setTimeout(resolve, 5000);
    });
  }
});
const controlled = await game.evaluate(() => Boolean(navigator.serviceWorker.controller));
console.log('service worker controlling page:', controlled);

const cacheDump = await game.evaluate(async () => {
  const names = await caches.keys();
  const entries = {};
  for (const name of names) {
    const cache = await caches.open(name);
    entries[name] = (await cache.keys()).map((request) => request.url);
  }
  return entries;
});
console.log('cache entries:', JSON.stringify(cacheDump, null, 2));

// Descarga del pack en línea: es lo que hace el juego al abrir la Biblioteca.
const packOnline = await game.evaluate(async () => {
  const response = await fetch('./packs/lenguaje-2/pack.json', { cache: 'no-store' });
  return response.ok ? (await response.json()).id : null;
});

// El pack de cuentos es grande; se descarga completo una vez (como al abrir Cuentos).
const storyPackOnline = await game.evaluate(async () => {
  const response = await fetch('./packs/cuentos/pack.json', { cache: 'no-store' });
  if (!response.ok) return { id: null, files: 0, expected: 0 };
  const manifest = await response.json();
  const files = [...manifest.assets, ...manifest.audio];
  let ok = 0;
  const concurrency = 6;
  let index = 0;
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      for (;;) {
        const current = index;
        index += 1;
        if (current >= files.length) return;
        const fileResponse = await fetch(`./packs/cuentos/${files[current]}`).catch(() => null);
        if (fileResponse && fileResponse.ok) {
          await fileResponse.arrayBuffer();
          ok += 1;
        }
      }
    }),
  );
  return { id: manifest.id, files: ok, expected: files.length };
});

await context.setOffline(true);

let reloadError = '';
let gameTitle = '';
let canvasCount = 0;
try {
  await game.reload({ waitUntil: 'domcontentloaded' });
  await game.waitForSelector('canvas', { timeout: 20000 });
  await game.waitForTimeout(2500);
  gameTitle = await game.title();
  canvasCount = await game.locator('canvas').count();
} catch (error) {
  reloadError = error.message;
  gameTitle = await game.title().catch(() => '');
  canvasCount = await game.locator('canvas').count().catch(() => 0);
}
await game.screenshot({ path: `${ARTIFACTS}/offline-game.png` });
const gameBody = await game.locator('body').innerText().catch(() => '');
const storyOffline = await game.evaluate(async () => {
  const urls = new Set();
  for (const name of await caches.keys()) {
    const cache = await caches.open(name);
    for (const request of await cache.keys()) {
      if (request.url.includes('/packs/cuentos/story/') && request.url.endsWith('.webp')) {
        urls.add(request.url);
      }
    }
  }
  const unique = [...urls];
  const statuses = await Promise.all(
    unique.map((url) => fetch(url).then((response) => response.status).catch(() => 0)),
  );
  return { total: unique.length, failed: statuses.filter((status) => status !== 200).length };
});
console.log('offline reload:', { reloadError, gameTitle, canvasCount, body: gameBody.slice(0, 300), problems });
console.log('offline story scenes:', storyOffline);

const packOffline = await game.evaluate(async () => {
  const response = await fetch('./packs/lenguaje-2/pack.json', { cache: 'no-store' }).catch(
    () => null,
  );
  return response && response.ok ? (await response.json()).id : null;
});
const storyPackOffline = await game.evaluate(async () => {
  const response = await fetch('./packs/cuentos/pack.json', { cache: 'no-store' }).catch(
    () => null,
  );
  return response && response.ok ? (await response.json()).id : null;
});
console.log('offline pack:', { packOnline, packOffline, storyPackOnline, storyPackOffline });

const parent = await context.newPage();
watch(parent, 'parent');
await parent.goto(new URL('parent.html', BASE_URL).toString(), { waitUntil: 'domcontentloaded' });
await parent.waitForSelector('#parent-root', { timeout: 20000 });
await parent.waitForTimeout(1000);
await parent.screenshot({ path: `${ARTIFACTS}/offline-parent.png` });
const parentText = await parent.locator('body').innerText().catch(() => '');

await context.setOffline(false);

console.log(
  JSON.stringify(
    {
      controlled,
      gameTitle,
      canvasCount,
      parentHasHeading: parentText.includes('Aventura Modelo'),
      storyOffline,
      packOnline,
      packOffline,
      storyPackOnline,
      storyPackOffline,
      problems,
    },
    null,
    2,
  ),
);
await browser.close();

const failures = [...problems];
if (!controlled) failures.push('service worker did not take control');
if (gameTitle !== 'Aventura Modelo') failures.push(`game did not load offline (title: ${gameTitle})`);
if (canvasCount !== 1) failures.push(`expected 1 canvas offline, found ${canvasCount}`);
if (!parentText.includes('Aventura Modelo')) failures.push('parent panel did not load offline');
if (packOnline !== 'lenguaje-2') failures.push(`pack unavailable online (${packOnline})`);
if (packOffline !== 'lenguaje-2') failures.push(`pack unavailable offline (${packOffline})`);
if (storyPackOnline.id !== 'cuentos' || storyPackOnline.files !== storyPackOnline.expected) {
  failures.push(
    `story pack incomplete online (${storyPackOnline.files}/${storyPackOnline.expected})`,
  );
}
if (storyPackOffline !== 'cuentos') {
  failures.push(`story pack unavailable offline (${storyPackOffline})`);
}
if (storyOffline.total < 50 || storyOffline.failed > 0) {
  failures.push(
    `story scenes unavailable offline (${storyOffline.total} cached, ${storyOffline.failed} failed)`,
  );
}

if (failures.length > 0) {
  console.error('\nOffline verification failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('\nOffline verification passed.');
}
