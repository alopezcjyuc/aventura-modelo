import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';

const BASE_URL = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
const ARTIFACTS = '.verify-escondite';
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
const WORLD = { width: 960, height: 540 };
const PROFILE_ID = 'probe-pt06';

const OBJECTS = [
  { id: 'escondite-pelota', zone: 'patio', x: 16.4, y: 9.4, label: 'Encontrar la pelota' },
  { id: 'escondite-osito', zone: 'exterior', x: 9.4, y: 9.2, label: 'Encontrar el osito' },
  { id: 'escondite-brotes', zone: 'huerto', x: 15.5, y: 5.5, label: 'Encontrar los brotes' },
  { id: 'escondite-pincel', zone: 'artes', x: 16.0, y: 9.6, label: 'Encontrar el pincel' },
  { id: 'escondite-libro', zone: 'salon1', x: 7.6, y: 10.2, label: 'Encontrar el libro' },
  { id: 'escondite-estrella', zone: 'salon-ingles', x: 6.6, y: 9.4, label: 'Encontrar la estrella' },
];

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
const hideState = () =>
  page.evaluate(() => {
    const game = window.__aventuraGame;
    const world = game?.scene.getScene('World');
    if (!world?.player) return { active: false };
    return {
      active: game.scene.isActive('World'),
      zone: world.zone,
      hideHudVisible: Boolean(world.hideHud?.visible),
      hideExitVisible: Boolean(world.hideExitButton?.visible),
      hideText: world.hideText?.text ?? null,
      hiddenIds: world.hiddenVisuals ? [...world.hiddenVisuals.keys()] : [],
      nearestLabel: world.nearest?.label ?? null,
      nearestKind: world.nearest?.kind ?? null,
      modalOpen: Boolean(world.modal?.isOpen),
    };
  });
const restartWorld = async (zone, spawn, expectedHiddenId = null) => {
  await page.evaluate(
    ({ zone, spawn }) => {
      const world = window.__aventuraGame?.scene.getScene('World');
      world.scene.restart({ zone, spawn });
    },
    { zone, spawn },
  );
  await page.waitForFunction(
    ({ zone, expectedHiddenId }) => {
      const world = window.__aventuraGame?.scene.getScene('World');
      if (!world || !world.scene.isActive() || world.zone !== zone || !world.player) return false;
      return expectedHiddenId ? Boolean(world.hiddenVisuals?.has(expectedHiddenId)) : true;
    },
    { zone, expectedHiddenId },
    { timeout: 12000 },
  );
  await page.waitForTimeout(900);
};
const waitForNearest = async (label, timeout = 4000) => {
  const start = Date.now();
  for (;;) {
    const state = await hideState();
    if (state.nearestLabel === label) return state;
    if (Date.now() - start > timeout) {
      throw new Error(`Timeout esperando aviso ${label}: ${JSON.stringify(state)}`);
    }
    await page.waitForTimeout(25);
  }
};
const waitForHideText = async (text, timeout = 5000) => {
  const start = Date.now();
  for (;;) {
    const state = await hideState();
    if (!state.active || state.hideText === text) return state;
    if (Date.now() - start > timeout) {
      throw new Error(`Timeout esperando HUD ${text}: ${JSON.stringify(state)}`);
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

summary.steps.worldStart = await hideState();
await shot('01-patio-estacion');
summary.screenshots.push('01-patio-estacion.png');

// Iniciar la búsqueda en la estación del patio con E.
await pressKey('e', 'KeyE', 69);
await page.waitForTimeout(300);
await clickScene(688, 432, 200);
const started = await waitForHideText('El escondite · 0/6');
await page.waitForTimeout(250);
const startSpoken = (await spoken()).slice(-1);
summary.spoken.push(...startSpoken);
summary.steps.started = await hideState();
await shot('02-escondite-inicio');
summary.screenshots.push('02-escondite-inicio.png');

// Recorrer los seis objetos en sus zonas.
summary.steps.found = [];
for (let index = 0; index < OBJECTS.length; index += 1) {
  const object = OBJECTS[index];
  await restartWorld(object.zone, { x: object.x - 0.25, y: object.y + 0.25 }, object.id);
  const before = await waitForNearest(object.label);
  if (index === 0) {
    await shot('03-objeto-oculto');
    summary.screenshots.push('03-objeto-oculto.png');
  }
  if (index === 2) {
    await shot('04-huerto-objeto');
    summary.screenshots.push('04-huerto-objeto.png');
  }
  await pressKey('e', 'KeyE', 69);
  if (index < OBJECTS.length - 1) {
    const after = await waitForHideText(`El escondite · ${index + 1}/6`);
    summary.steps.found.push({
      id: object.id,
      zone: object.zone,
      beforeNearest: before.nearestLabel,
      hiddenAfter: after.hiddenIds.length,
      hud: after.hideText,
    });
    if (index === 0) {
      await page.waitForTimeout(250);
      await shot('05-encontrado');
      summary.screenshots.push('05-encontrado.png');
    }
  } else {
    await page.waitForFunction(
      () => {
        const world = window.__aventuraGame?.scene.getScene('World');
        return Boolean(world?.modal?.isOpen);
      },
      null,
      { timeout: 8000 },
    );
    await page.waitForTimeout(500);
    summary.steps.completed = await hideState();
    summary.steps.afterCompleteDb = await readDb();
    await shot('06-completa');
    summary.screenshots.push('06-completa.png');
    // Cerrar el panel con «Seguir explorando».
    await clickScene(480, 432, 300);
    summary.steps.modalClosed = await hideState();
  }
}

// Segunda ronda: iniciar, encontrar un objeto y salir con el botón «Salir».
await restartWorld('patio', { x: 18.8, y: 13.2 });
await waitForNearest('Rincón de juegos tranquilos');
await pressKey('e', 'KeyE', 69);
await page.waitForTimeout(300);
await clickScene(688, 432, 200);
await waitForHideText('El escondite · 0/6');
summary.steps.restartStarted = await hideState();
await restartWorld('patio', { x: 16.15, y: 9.65 }, 'escondite-pelota');
await waitForNearest('Encontrar la pelota');
await pressKey('e', 'KeyE', 69);
summary.steps.partial = await waitForHideText('El escondite · 1/6');
await shot('07-parcial');
summary.screenshots.push('07-parcial.png');

await clickScene(360, 116, 450);
await page.waitForFunction(
  () => {
    const world = window.__aventuraGame?.scene.getScene('World');
    return Boolean(world && world.hideHud && !world.hideHud.visible);
  },
  null,
  { timeout: 6000 },
);
await page.waitForTimeout(500);
summary.steps.afterExit = await hideState();
summary.steps.finalDb = await readDb();
await shot('08-salida');
summary.screenshots.push('08-salida.png');
summary.problems = problems;

await fs.writeFile(`${ARTIFACTS}/summary.json`, JSON.stringify(summary, null, 2));
await browser.close();
console.log(JSON.stringify(summary, null, 2));
