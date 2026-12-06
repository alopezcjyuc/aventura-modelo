// Capturas del cuadro de diálogo con retrato para revisar el acomodo.
// Uso: node scripts/capture-dialogue.mjs   (requiere el dev server en 5173)
import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';

const BASE_URL = (process.env.GAME_URL ?? 'http://127.0.0.1:5173/').replace(/\/?$/, '/');
const ARTIFACTS = process.env.ARTIFACTS_DIR ?? '.verify-zones';
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);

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

async function pressE() {
  await cdp.send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key: 'e',
    code: 'KeyE',
    windowsVirtualKeyCode: 69,
    nativeVirtualKeyCode: 69,
  });
  await page.waitForTimeout(80);
  await cdp.send('Input.dispatchKeyEvent', {
    type: 'keyUp',
    key: 'e',
    code: 'KeyE',
    windowsVirtualKeyCode: 69,
    nativeVirtualKeyCode: 69,
  });
  await page.waitForTimeout(700);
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

const shots = [
  { zone: 'patio', spawn: { x: 14.5, y: 9.2 }, file: 'dialogue-directora' },
  { zone: 'salon1', spawn: { x: 13.5, y: 7.2 }, file: 'dialogue-maestra' },
];

for (const shot of shots) {
  await page.evaluate((shot) => {
    const game = window.__aventuraGame;
    game.scene.start('World', { zone: shot.zone, spawn: shot.spawn });
  }, shot);
  await page.waitForTimeout(1600);
  await pressE();
  await page.screenshot({ path: `${ARTIFACTS}/${shot.file}.png`, timeout: 60000 });
  console.log(`${shot.zone}: captura ${shot.file}.png`);
}

await browser.close();
console.log(`Capturas en ${ARTIFACTS}`);
