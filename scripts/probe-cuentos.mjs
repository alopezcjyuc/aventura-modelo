import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';

const BASE_URL = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
const ARTIFACTS = '.verify-cuentos';
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
const WORLD = { width: 960, height: 540 };
const PROFILE_ID = 'probe-cuentos';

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
const cdp = await context.newCDPSession(page);

let canvasBox = null;
async function clickScene(x, y, wait = 120) {
  if (!canvasBox) canvasBox = await page.locator('canvas').boundingBox();
  const px = canvasBox.x + (x * canvasBox.width) / WORLD.width;
  const py = canvasBox.y + (y * canvasBox.height) / WORLD.height;
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: px, y: py, button: 'none', buttons: 0 });
  await page.waitForTimeout(40);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: px, y: py, button: 'left', buttons: 1, clickCount: 1 });
  await page.waitForTimeout(70);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: px, y: py, button: 'left', buttons: 0, clickCount: 1 });
  if (wait) await page.waitForTimeout(wait);
}
async function pressKey(key, code, keyCode) {
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
  await page.waitForTimeout(70);
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
}
async function shot(name) {
  await page.screenshot({ path: `${ARTIFACTS}/${name}.png` });
}
const readStores = () =>
  page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('aventura-modelo');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const names = [...db.objectStoreNames];
          const store = names.includes('packState') ? 'packState' : names.find((n) => /pack/i.test(n));
          if (!store) {
            resolve({ packs: [], stores: names });
            db.close();
            return;
          }
          const tx = db.transaction(store, 'readonly');
          const all = tx.objectStore(store).getAll();
          tx.oncomplete = () => {
            resolve({
              packs: (all.result ?? []).map((entry) => ({
                id: entry.id,
                version: entry.version,
                bytes: entry.bytes,
                hash: String(entry.hash ?? '').slice(0, 12),
              })),
              stores: names,
            });
            db.close();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
  );

const summary = { screenshots: [], steps: {}, problems };

await page.goto(BASE_URL, { waitUntil: 'load' });
await page.waitForTimeout(2200);

await page.evaluate(
  ({ id }) =>
    new Promise((resolve, reject) => {
      const req = indexedDB.open('aventura-modelo');
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const db = req.result;
        const now = Date.now();
        const profile = {
          id,
          nickname: 'Sofi',
          characterId: 'nina',
          customization: {},
          mascotImage: null,
          stars: 0,
          playSeconds: 0,
          createdAt: now,
          updatedAt: now,
          flags: { evaluationCompleted: true },
        };
        const tx = db.transaction('profiles', 'readwrite');
        tx.objectStore('profiles').put(profile);
        tx.oncomplete = () => {
          db.close();
          localStorage.setItem(
            `aventura-modelo-pos-${id}`,
            JSON.stringify({ zone: 'salon1', spawn: { x: 15.5, y: 5.1 } }),
          );
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
    }),
  { id: PROFILE_ID },
);

await page.reload({ waitUntil: 'load' });
await page.waitForTimeout(2600);
canvasBox = await page.locator('canvas').boundingBox();

await page.waitForFunction(() => window.__aventuraGame?.scene.isActive('Title'), null, { timeout: 15000 });
await clickScene(480, 380, 300);
await page.waitForFunction(() => window.__aventuraGame?.scene.isActive('Profiles'), null, { timeout: 15000 });
await page.waitForTimeout(300);
await clickScene(480, 450, 300);
await page.waitForFunction(() => window.__aventuraGame?.scene.isActive('World'), null, { timeout: 15000 });
await page.waitForTimeout(1500);
summary.steps.nearest = await page.evaluate(() => {
  const world = window.__aventuraGame.scene.getScene('World');
  return { zone: world.zone, label: world.nearest?.label ?? null, kind: world.nearest?.kind ?? null };
});
summary.steps.packsBefore = await readStores();

const openedAt = Date.now();
await pressKey('e', 'KeyE', 69);
await page.waitForSelector('.story-dom', { timeout: 10000 });
const gateSeen = (await page.locator('.story-pack-gate').count()) > 0;
await page.waitForSelector('.story-card-open', { timeout: 30000 });
await page.waitForFunction(
  () => {
    const images = [...document.querySelectorAll('.story-card-art img')];
    return (
      images.length > 0 &&
      images.every((img) => img.complete && img.naturalWidth > 0 && img.src.includes('/packs/cuentos/story/'))
    );
  },
  null,
  { timeout: 30000 },
);
summary.steps.packLoadedMs = Date.now() - openedAt;
summary.steps.gateSeen = gateSeen;
summary.steps.packsAfter = await readStores();
summary.steps.shelfImages = await page.evaluate(() =>
  [...document.querySelectorAll('.story-card-art img')].map((img) => ({
    src: new URL(img.src).pathname,
    width: img.naturalWidth,
    height: img.naturalHeight,
  })),
);
await shot('01-cuentos-pack');
summary.screenshots.push('01-cuentos-pack.png');

// Abrir un cuento clásico y verificar la ilustración desde el pack.
await page.locator('.story-card-open').first().click();
await page.waitForSelector('.story-cover', { timeout: 15000 });
await page.waitForFunction(
  () => {
    const img = document.querySelector('.story-cover-bg');
    return img && img.complete && img.naturalWidth > 0;
  },
  null,
  { timeout: 15000 },
);
summary.steps.coverSrc = await page.evaluate(() => {
  const img = document.querySelector('.story-cover-bg');
  return { src: new URL(img.src).pathname, width: img.naturalWidth, height: img.naturalHeight };
});
await shot('02-cuento-portada');
summary.screenshots.push('02-cuento-portada.png');

await page.locator('.story-primary-big').click();
await page.waitForSelector('.story-illustration img', { timeout: 10000 });
await page.waitForFunction(
  () => {
    const img = document.querySelector('.story-illustration img');
    return img && img.complete && img.naturalWidth > 0;
  },
  null,
  { timeout: 15000 },
);
summary.steps.pageSrc = await page.evaluate(() => {
  const img = document.querySelector('.story-illustration img');
  return { src: new URL(img.src).pathname, width: img.naturalWidth, height: img.naturalHeight };
});
await shot('03-cuento-lectura');
summary.screenshots.push('03-cuento-lectura.png');

// Verificar que un clip Opus real se reproduzca hasta el final (sin error de decodificación).
summary.steps.opusPlayback = await page.evaluate(async () => {
  const manifest = await (await fetch('./assets/manifest.json', { cache: 'no-store' })).json();
  const entry = manifest.entries.find((item) => item.id === 'voz-ceci-saludo');
  const url = new URL(entry.file, document.baseURI).toString();
  return new Promise((resolve) => {
    const audio = new Audio(url);
    const started = performance.now();
    let resolved = false;
    const done = (result) => {
      if (resolved) return;
      resolved = true;
      resolve({ ...result, file: entry.file, ms: Math.round(performance.now() - started) });
    };
    audio.onended = () => done({ result: 'ended', duration: Number(audio.duration.toFixed(2)) });
    audio.onerror = () => done({ result: 'error', code: audio.error?.code ?? null });
    audio.play().then(
      () => undefined,
      (error) => done({ result: 'rejected', message: String(error?.name ?? error) }),
    );
    setTimeout(() => done({ result: 'timeout', duration: Number(audio.duration || 0) }), 6000);
  });
});

// Cerrar el cuento y el overlay.
await page.keyboard.press('Escape');
await page.waitForTimeout(250);
await page.keyboard.press('Escape');
await page.waitForTimeout(250);
await page.keyboard.press('Escape');
await page.waitForTimeout(250);
summary.steps.overlayClosed = (await page.locator('.story-dom').count()) === 0;
summary.problems = problems;

await fs.writeFile(`${ARTIFACTS}/summary.json`, JSON.stringify(summary, null, 2));
await browser.close();
console.log(JSON.stringify(summary, null, 2));
