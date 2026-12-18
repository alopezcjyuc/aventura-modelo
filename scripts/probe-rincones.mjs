import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';

const BASE_URL = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
const ARTIFACTS = '.verify-rincones';
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
const WORLD = { width: 960, height: 540 };
const PROFILE_ID = 'probe-rincones';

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
async function clickScene(x, y, wait = 150) {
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
const shot = (name) => page.screenshot({ path: `${ARTIFACTS}/${name}.png` });
const worldState = () =>
  page.evaluate(() => {
    const game = window.__aventuraGame;
    const world = game?.scene.getScene('World');
    return {
      worldActive: game.scene.isActive('World'),
      nearest: world?.nearest?.label ?? null,
      nearestKind: world?.nearest?.kind ?? null,
      modalOpen: Boolean(world?.modal?.isOpen),
      modalTitle: world?.modal?.titleText?.text ?? null,
      modalButtons: world?.modal?.actionButtons?.map((button) => button.container?.list?.find((c) => c.text)?.text ?? null) ?? [],
      gamePoints: world?.map?.points?.filter((point) => point.kind === 'game').map((point) => ({ id: point.id, label: point.label, gameIds: point.gameIds })) ?? [],
    };
  });
const waitScene = (key) =>
  page.waitForFunction((sceneKey) => window.__aventuraGame?.scene.isActive(sceneKey), key, { timeout: 12000 });
const backToWorld = async () => {
  await clickScene(78, 40, 500);
  await waitScene('World');
  await page.waitForTimeout(700);
};

const summary = { screenshots: [], steps: {}, problems };
await page.goto(BASE_URL, { waitUntil: 'load' });
await page.waitForTimeout(2000);
await page.evaluate(
  ({ id }) =>
    new Promise((resolve, reject) => {
      const req = indexedDB.open('aventura-modelo');
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const db = req.result;
        const now = Date.now();
        const tx = db.transaction('profiles', 'readwrite');
        tx.objectStore('profiles').put({
          id,
          nickname: 'Sofi',
          characterId: 'nina',
          customization: {
            hairStyle: 'dos-coletas',
            hairColor: 'castano',
            shirtColor: 'blanco',
            skinTone: 'media',
            accessory: 'ninguno',
            topStyle: 'blusa',
            bottomStyle: 'falda',
          },
          mascotImage: null,
          stars: 0,
          playSeconds: 0,
          createdAt: now,
          updatedAt: now,
          flags: { evaluationCompleted: true },
        });
        tx.oncomplete = () => {
          db.close();
          localStorage.setItem(
            `aventura-modelo-pos-${id}`,
            JSON.stringify({ zone: 'patio', spawn: { x: 11.2, y: 13.0 } }),
          );
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
    }),
  { id: PROFILE_ID },
);
await page.reload({ waitUntil: 'load' });
await page.waitForTimeout(2400);
canvasBox = await page.locator('canvas').boundingBox();
await page.waitForFunction(() => window.__aventuraGame?.scene.isActive('Title'), null, { timeout: 15000 });
await clickScene(480, 380, 300);
await page.waitForFunction(() => window.__aventuraGame?.scene.isActive('Profiles'), null, { timeout: 15000 });
await page.waitForTimeout(300);
await clickScene(480, 450, 300);
await waitScene('World');
await page.waitForTimeout(1500);
summary.steps.patio = await worldState();
await shot('01-patio-rincones');
summary.screenshots.push('01-patio-rincones.png');

// RincÃ³n de movimiento: abrir selector con E.
await pressKey('e', 'KeyE', 69);
await page.waitForTimeout(350);
summary.steps.moveModal = await worldState();
await shot('02-selector-movimiento');
summary.screenshots.push('02-selector-movimiento.png');

// Cada botÃ³n del selector abre su juego; se sale de vuelta al patio.
const moveGames = [
  { x: 272, scene: 'ObstacleRace', name: 'carrera' },
  { x: 480, scene: 'Pelota', name: 'pelota' },
  { x: 688, scene: 'Rayuela', name: 'rayuela' },
];
summary.steps.moveLaunches = {};
for (const entry of moveGames) {
  await clickScene(entry.x, 432, 350);
  await waitScene(entry.scene);
  await page.waitForTimeout(450);
  summary.steps.moveLaunches[entry.name] = { scene: entry.scene, active: true };
  await backToWorld();
  if (entry.name !== 'rayuela') await pressKey('e', 'KeyE', 69);
  await page.waitForTimeout(300);
}

// RincÃ³n de juegos tranquilos.
await page.evaluate(() => {
  const world = window.__aventuraGame.scene.getScene('World');
  world.scene.restart({ zone: 'patio', spawn: { x: 18.8, y: 13.2 } });
});
await page.waitForFunction(
  () => {
    const world = window.__aventuraGame?.scene.getScene('World');
    return Boolean(world && world.scene.isActive() && world.nearest?.id === 'patio-quiet');
  },
  null,
  { timeout: 12000 },
);
await page.waitForTimeout(700);
summary.steps.quietStart = await worldState();
await pressKey('e', 'KeyE', 69);
await page.waitForTimeout(350);
summary.steps.quietModal = await worldState();
await shot('03-selector-tranquilos');
summary.screenshots.push('03-selector-tranquilos.png');

const quietGames = [
  { x: 272, scene: 'Torre', name: 'torre' },
  { x: 480, scene: 'Bubbles', name: 'burbujas' },
];
summary.steps.quietLaunches = {};
for (const entry of quietGames) {
  await clickScene(entry.x, 432, 350);
  await waitScene(entry.scene);
  await page.waitForTimeout(450);
  summary.steps.quietLaunches[entry.name] = { scene: entry.scene, active: true };
  await backToWorld();
  await pressKey('e', 'KeyE', 69);
  await page.waitForTimeout(300);
}

// El escondite se inicia desde el mismo selector sin cambiar de escena.
await clickScene(688, 432, 400);
await page.waitForFunction(
  () => {
    const world = window.__aventuraGame?.scene.getScene('World');
    return Boolean(world?.hideHud?.visible);
  },
  null,
  { timeout: 8000 },
);
summary.steps.hideStarted = await page.evaluate(() => {
  const world = window.__aventuraGame.scene.getScene('World');
  return { hideText: world.hideText?.text ?? null, modalOpen: Boolean(world.modal?.isOpen) };
});
await shot('04-escondite-desde-rincon');
summary.screenshots.push('04-escondite-desde-rincon.png');
await clickScene(360, 116, 350);
summary.steps.hideClosed = await page.evaluate(() => {
  const world = window.__aventuraGame.scene.getScene('World');
  return { hideHudVisible: Boolean(world.hideHud?.visible) };
});
summary.problems = problems;
await fs.writeFile(`${ARTIFACTS}/summary.json`, JSON.stringify(summary, null, 2));
await browser.close();
console.log(JSON.stringify(summary, null, 2));


