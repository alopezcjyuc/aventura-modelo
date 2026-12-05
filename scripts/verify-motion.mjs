// Verifica las transiciones y el modo «menos movimiento».
// Uso: node scripts/verify-motion.mjs   (requiere pnpm dev en 5173)
import { chromium } from 'playwright-core';
import os from 'node:os';

const BASE_URL = (process.env.GAME_URL ?? 'http://127.0.0.1:5173/').replace(/\/?$/, '/');
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);

const settings = {
  id: 'global',
  volume: 0.8,
  musicVolume: 0.2,
  muted: false,
  speechEnabled: true,
  browserVoiceFallback: false,
  reducedMotion: false,
};

async function openContext(browser, reducedMotionOS = false) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    locale: 'es-MX',
    reducedMotion: reducedMotionOS ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForSelector('canvas');
  await waitForScene(page, 'Title');
  await page.waitForTimeout(400);
  return { context, page };
}

async function waitForScene(page, key, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if ((await activeScene(page)).includes(key)) return true;
    await page.waitForTimeout(200);
  }
  return false;
}

async function tweens(page) {
  return page.evaluate(() => {
    const scene = window.__aventuraGame.scene.getScene('Title');
    return scene.tweens.getTweens().filter((tween) => tween.isActive()).length;
  });
}

async function activeScene(page) {
  return page.evaluate(() => window.__aventuraGame.scene.getScenes(true).map((scene) => scene.scene.key));
}

async function clickScene(page, x, y, wait = 600) {
  const box = await page.locator('canvas').boundingBox();
  const cdp = await page.context().newCDPSession(page);
  const px = box.x + (x * box.width) / 960;
  const py = box.y + (y * box.height) / 540;
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: px, y: py, button: 'none', buttons: 0 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: px, y: py, button: 'left', buttons: 1, clickCount: 1 });
  await page.waitForTimeout(80);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: px, y: py, button: 'left', buttons: 0, clickCount: 1 });
  await page.waitForTimeout(wait);
  await cdp.detach();
}

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-first-run', '--disable-gpu', '--mute-audio'],
});
const problems = [];

const normal = await openContext(browser);
const normalTweens = await tweens(normal.page);
if (normalTweens === 0) problems.push('el título no tiene animaciones ambientales');
await clickScene(normal.page, 480, 380, 700);
if (!(await waitForScene(normal.page, 'Profiles', 6000))) {
  problems.push('la transición normal a Perfiles no ocurrió');
}
await normal.context.close();

const reduced = await openContext(browser);
await reduced.page.evaluate((next) => {
  window.__aventuraMotion.configureMotion({ ...next, reducedMotion: true });
  window.__aventuraGame.scene.getScene('Title').scene.restart();
}, settings);
await reduced.page.waitForTimeout(1000);
const reducedTweens = await tweens(reduced.page);
if (reducedTweens !== 0) problems.push(`con menos movimiento quedaron ${reducedTweens} animaciones`);
await clickScene(reduced.page, 480, 380, 700);
if (!(await waitForScene(reduced.page, 'Profiles', 6000))) {
  problems.push('la transición con menos movimiento a Perfiles no ocurrió');
}
await reduced.context.close();

const osReduced = await openContext(browser, true);
const osTweens = await tweens(osReduced.page);
if (osTweens !== 0) problems.push(`el ajuste del sistema no se respetó: ${osTweens} animaciones`);
await osReduced.context.close();

await browser.close();

console.log(
  JSON.stringify(
    { normalTweens, reducedTweens, osTweens, transitionOk: problems.length === 0, problems },
    null,
    2,
  ),
);
if (problems.length > 0) {
  console.error('Verificación de movimiento fallida.');
  process.exit(1);
}
console.log('Verificación de movimiento correcta.');
