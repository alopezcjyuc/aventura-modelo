import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';

const BASE_URL = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
const ARTIFACTS = '.verify-torre';
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
const WORLD = { width: 960, height: 540 };
const PROFILE_ID = 'probe-pt16';

await fs.mkdir(ARTIFACTS, { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-first-run', '--disable-gpu', '--mute-audio'],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'es-MX' });
await context.addInitScript(() => {
  window.__spoken = [];
  if ('speechSynthesis' in window) {
    const synth = window.speechSynthesis;
    const original = synth.speak.bind(synth);
    synth.speak = (utterance) => {
      window.__spoken.push({ text: utterance.text, lang: utterance.lang });
      try {
        original(utterance);
      } catch {
        // sin voz disponible en headless
      }
    };
  }
});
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
  await cdp.send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key,
    code,
    windowsVirtualKeyCode: keyCode,
    nativeVirtualKeyCode: keyCode,
  });
  await page.waitForTimeout(70);
  await cdp.send('Input.dispatchKeyEvent', {
    type: 'keyUp',
    key,
    code,
    windowsVirtualKeyCode: keyCode,
    nativeVirtualKeyCode: keyCode,
  });
}
async function shot(name) {
  await page.screenshot({ path: `${ARTIFACTS}/${name}.png` });
}
const torreState = () =>
  page.evaluate(() => {
    const game = window.__aventuraGame;
    const scene = game?.scene.getScene('Torre');
    if (!scene || !scene.towerGroup) return { active: false };
    const block = scene.movingBlock;
    return {
      active: game.scene.isActive('Torre'),
      created: scene.created,
      phase: scene.phase,
      placed: scene.placed,
      total: 8,
      towerBlocks: scene.towerGroup.list?.length ?? 0,
      towerAngle: Number((scene.towerGroup.angle ?? 0).toFixed(2)),
      overlayShown: scene.overlayShown,
      movingBlock: block ? { x: Math.round(block.x), y: Math.round(block.y) } : null,
    };
  });
const waitForPlaced = async (target, timeout = 4000) => {
  const start = Date.now();
  for (;;) {
    const state = await torreState();
    if (!state.active) return state;
    const settled = state.phase === 'aiming' || state.phase === 'finished';
    if (state.placed >= target && state.towerBlocks >= target && settled) return state;
    if (Date.now() - start > timeout) {
      throw new Error(`Timeout esperando bloques ${target}: ${JSON.stringify(state)}`);
    }
    await page.waitForTimeout(20);
  }
};
const waitForOverlay = async (timeout = 4000) => {
  const start = Date.now();
  for (;;) {
    const state = await torreState();
    if (state.active && state.overlayShown) return state;
    if (Date.now() - start > timeout) {
      throw new Error(`Timeout esperando panel final: ${JSON.stringify(state)}`);
    }
    await page.waitForTimeout(25);
  }
};
const spoken = () => page.evaluate(() => window.__spoken ?? []);
const readDb = () =>
  page.evaluate(
    (profileId) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('aventura-modelo');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction(['profiles', 'minigameSessions'], 'readonly');
          const profilesReq = tx.objectStore('profiles').get(profileId);
          const sessionsReq = tx.objectStore('minigameSessions').getAll();
          tx.oncomplete = () => {
            const profile = profilesReq.result;
            resolve({
              stars: profile?.stars ?? null,
              sessions: (sessionsReq.result ?? [])
                .filter((entry) => entry.playerId === profileId)
                .map((entry) => ({
                  gameId: entry.gameId,
                  area: entry.area,
                  rounds: entry.rounds,
                  correct: entry.correct,
                  stars: entry.stars,
                })),
            });
            db.close();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    PROFILE_ID,
  );

const summary = { screenshots: [], spoken: [], steps: {}, problems };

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
            JSON.stringify({ zone: 'patio', spawn: { x: 18.8, y: 13.2 } }),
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
await page.waitForTimeout(1600);

summary.steps.worldStart = await page.evaluate(() => {
  const world = window.__aventuraGame.scene.getScene('World');
  const nearest = world.nearest;
  return { nearestLabel: nearest?.label ?? null, nearestKind: nearest?.kind ?? null };
});
await shot('01-patio-estacion');
summary.screenshots.push('01-patio-estacion.png');

// Entrar a la estación con E.
await pressKey('e', 'KeyE', 69);
await page.waitForTimeout(300);
await clickScene(272, 432, 200);
await page.waitForFunction(() => window.__aventuraGame?.scene.isActive('Torre'), null, { timeout: 10000 });
await page.waitForFunction(() => window.__aventuraGame?.scene.getScene('Torre')?.created === true, null, {
  timeout: 10000,
});
await page.waitForTimeout(650);
summary.spoken.push(...(await spoken()).slice(-1));
const escucharBefore = (await spoken()).length;
await clickScene(866, 40, 350);
summary.spoken.push(...(await spoken()).slice(escucharBefore));
await page.waitForTimeout(500);
await shot('02-torre-inicio');
summary.screenshots.push('02-torre-inicio.png');
summary.steps.start = await torreState();

// Bloque 1: toque en la escena.
await clickScene(480, 300, 0);
summary.steps.dropMid = await torreState();
await shot('03-caida');
summary.screenshots.push('03-caida.png');
summary.steps.block1 = await waitForPlaced(1);

// Bloque 2: barra espaciadora.
await pressKey(' ', 'Space', 32);
summary.steps.block2 = await waitForPlaced(2);

// Bloques 3 a 8: botón «Colocar».
summary.steps.buttonBlocks = [];
for (let target = 3; target <= 8; target += 1) {
  await clickScene(826, 492, 0);
  const state = await waitForPlaced(target);
  summary.steps.buttonBlocks.push({ target, placed: state.placed, phase: state.phase });
}
summary.steps.finish = await waitForOverlay();
await page.waitForTimeout(300);
await shot('04-torre-completa');
summary.screenshots.push('04-torre-completa.png');
await page.waitForTimeout(400);
await shot('05-meta');
summary.screenshots.push('05-meta.png');
summary.steps.afterFinishDb = await readDb();

// Otra vuelta.
await clickScene(392, 356, 300);
await page.waitForFunction(
  () => {
    const scene = window.__aventuraGame?.scene.getScene('Torre');
    return scene?.created === true && scene.placed === 0 && scene.phase === 'aiming';
  },
  null,
  { timeout: 10000 },
);
await page.waitForTimeout(500);
summary.steps.afterRestart = await torreState();
await shot('06-otra-vuelta');
summary.screenshots.push('06-otra-vuelta.png');

// Salir al patio.
await clickScene(78, 40, 900);
await page.waitForFunction(() => window.__aventuraGame?.scene.isActive('World'), null, { timeout: 10000 });
await page.waitForTimeout(900);
summary.steps.worldReturn = await page.evaluate(() => {
  const game = window.__aventuraGame;
  const world = game.scene.getScene('World');
  return {
    worldActive: game.scene.isActive('World'),
    torreActive: game.scene.isActive('Torre'),
    nearestLabel: world.nearest?.label ?? null,
  };
});
await shot('07-regreso-patio');
summary.screenshots.push('07-regreso-patio.png');
summary.steps.finalDb = await readDb();
summary.problems = problems;

await fs.writeFile(`${ARTIFACTS}/summary.json`, JSON.stringify(summary, null, 2));
await browser.close();
console.log(JSON.stringify(summary, null, 2));
