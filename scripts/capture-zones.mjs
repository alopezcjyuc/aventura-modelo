// Capturas de cada zona del mundo para revisar fondos, props y colisiones.
// Uso: node scripts/capture-zones.mjs   (requiere el dev server en 5173)
import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';

const BASE_URL = (process.env.GAME_URL ?? 'http://127.0.0.1:5173/').replace(/\/?$/, '/');
const ARTIFACTS = process.env.ARTIFACTS_DIR ?? '.verify-zones';
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
const ZONES = process.env.CAPTURE_ZONES
  ? process.env.CAPTURE_ZONES.split(',').map((zone) => zone.trim())
  : [
      'exterior',
      'patio',
      'piso1',
      'salon1',
      'salon2',
      'salon3',
      'salon-primero',
      'artes',
      'salon-ingles',
      'huerto',
      'cancha',
    ];

await fs.mkdir(ARTIFACTS, { recursive: true });
const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-first-run', '--disable-gpu', '--mute-audio'],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'es-MX' });
const page = await context.newPage();
const cdp = await context.newCDPSession(page);

async function clickScene(x, y, wait = 900) {
  const box = await page.locator('canvas').boundingBox();
  if (!box) throw new Error('Canvas no encontrado');
  const px = box.x + (x * box.width) / 960;
  const py = box.y + (y * box.height) / 540;
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: px, y: py, button: 'none', buttons: 0 });
  await page.waitForTimeout(60);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: px, y: py, button: 'left', buttons: 1, clickCount: 1 });
  await page.waitForTimeout(90);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: px, y: py, button: 'left', buttons: 0, clickCount: 1 });
  await page.waitForTimeout(wait);
}

async function waitForScene(key, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const { result } = await cdp.send('Runtime.evaluate', {
      expression: `window.__aventuraGame ? window.__aventuraGame.scene.getScenes(true).map((s) => s.scene.key) : []`,
      returnByValue: true,
    });
    if (Array.isArray(result.value) && result.value.includes(key)) return true;
    await page.waitForTimeout(200);
  }
  return false;
}

await page.goto(BASE_URL, { waitUntil: 'networkidle' });
await page.waitForSelector('canvas');
await waitForScene('Title', 30000);
await page.waitForTimeout(600);
await clickScene(480, 380, 1800);
await waitForScene('Profiles');
await clickScene(480, 450, 1600);
await waitForScene('Customize');
await page.locator('#nickname-input').fill('Niña');
await clickScene(480, 505, 2400);
for (let index = 0; index < 12; index += 1) {
  const done = await page.evaluate(() =>
    window.__aventuraGame.scene
      .getScenes(true)
      .some((scene) =>
        (function scan(list) {
          return list.some(
            (object) =>
              (typeof object.text === 'string' && object.text.includes('¡Ya te conozco un poco mejor!')) ||
              (Array.isArray(object.list) && scan(object.list)),
          );
        })(scene.children.list),
      ),
  );
  if (done) break;
  await clickScene(320, 372, 500);
  await clickScene(480, 484, 2200);
}
await clickScene(480, 446, 2200);
await waitForScene('World');

for (const zone of ZONES) {
  // Reinicia el mundo en la zona pedida; el spawn se toma del mapa.
  await page.evaluate((zone) => {
    const game = window.__aventuraGame;
    game.scene.start('World', { zone });
  }, zone);
  await page.waitForTimeout(1400);
  await page.screenshot({ path: `${ARTIFACTS}/${zone}.png`, timeout: 60000 });

  // Segunda captura pegada al muro pintado para revisar la barrera superior.
  await page.evaluate((zone) => {
    const game = window.__aventuraGame;
    const world = game.scene.getScene('World');
    const map = world.map;
    game.scene.start('World', { zone, spawn: { x: map.width / 2, y: 5.5 } });
  }, zone);
  await page.waitForTimeout(1400);
  await page.screenshot({ path: `${ARTIFACTS}/${zone}-top.png`, timeout: 60000 });
  const position = await page.evaluate(() => {
    const world = window.__aventuraGame.scene.getScene('World');
    return { x: Math.round(world.player.x), y: Math.round(world.player.y) };
  });
  console.log(`${zone}: jugador en ${position.x},${position.y}`);
}

await browser.close();
console.log(`Capturas en ${ARTIFACTS}`);
