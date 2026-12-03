// Verificación visual rápida del track visual.
// Uso: node scripts/visual-check.mjs  (requiere el dev server o preview en GAME_URL)
// Toma capturas de las pantallas principales y valida fuentes, iconos y errores de consola.
import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';

const BASE_URL = (process.env.GAME_URL ?? 'http://127.0.0.1:5173/').replace(/\/?$/, '/');
const ARTIFACTS = process.env.ARTIFACTS_DIR ?? '.verify-visual';
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);

await fs.mkdir(ARTIFACTS, { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-first-run', '--disable-gpu', '--mute-audio'],
});
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  locale: 'es-MX',
});
const page = await context.newPage();
const problems = [];
page.on('console', (message) => {
  if (message.type() === 'error') problems.push(`console: ${message.text()}`);
});
page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
const cdp = await context.newCDPSession(page);

async function shot(name) {
  await page.screenshot({ path: `${ARTIFACTS}/${name}.png` });
}

async function clickScene(x, y, wait = 1000) {
  const box = await page.locator('canvas').boundingBox();
  if (!box) throw new Error('Canvas no encontrado');
  const px = box.x + (x * box.width) / 960;
  const py = box.y + (y * box.height) / 540;
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: px, y: py, button: 'none', buttons: 0 });
  await page.waitForTimeout(60);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: px, y: py, button: 'left', buttons: 1, clickCount: 1 });
  await page.waitForTimeout(100);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: px, y: py, button: 'left', buttons: 0, clickCount: 1 });
  await page.waitForTimeout(wait);
}

async function evaluate(expression) {
  const { result } = await cdp.send('Runtime.evaluate', { expression, returnByValue: true });
  return result.value;
}

await page.goto(BASE_URL, { waitUntil: 'networkidle' });
await page.waitForSelector('canvas');
await page.waitForTimeout(3000);
await shot('01-title');

const fonts = await evaluate(`({
  fredoka: document.fonts.check('16px Fredoka'),
  nunito: document.fonts.check('16px Nunito'),
})`);
if (!fonts?.fredoka) problems.push('Fuente Fredoka no disponible');
if (!fonts?.nunito) problems.push('Fuente Nunito no disponible');

const canvasCount = await page.locator('canvas').count();
if (canvasCount !== 1) problems.push(`Se esperaba 1 canvas, hay ${canvasCount}`);

// Pantalla de perfiles
await clickScene(480, 380, 1800);
await shot('02-profiles');

// Volver al título para dejar el estado limpio
await clickScene(96, 46, 1200);
await shot('03-title-back');

const summary = { url: BASE_URL, fonts, canvasCount, problems };
console.log(JSON.stringify(summary, null, 2));
await browser.close();

if (problems.length > 0) {
  console.error('\nVerificación visual con problemas:');
  for (const problem of problems) console.error(`- ${problem}`);
  process.exitCode = 1;
} else {
  console.log('\nVerificación visual correcta.');
}
