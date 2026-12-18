import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';

const BASE_URL = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
const ARTIFACTS = '.verify-carrera';
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
const WORLD = { width: 960, height: 540 };
const PROFILE_ID = 'probe-pt01';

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
const raceState = () =>
  page.evaluate(() => {
    const game = window.__aventuraGame;
    const scene = game?.scene.getScene('ObstacleRace');
    if (!scene || !scene.player) return { active: false };
    const body = scene.player.body;
    const nearest = scene.obstacles?.[0];
    return {
      active: game.scene.isActive('ObstacleRace'),
      state: scene.state,
      cleared: scene.clearedCount,
      clean: scene.cleanCount,
      travel: Math.round(scene.travel),
      scrollSpeed: Math.round(scene.scrollSpeed),
      obstacleCount: scene.obstacles?.length ?? 0,
      nextKind: nearest?.kind ?? null,
      nextX: nearest ? Math.round(nearest.x) : null,
      archX: scene.finishArch ? Math.round(scene.finishArch.x) : null,
      playerY: Math.round(scene.player.y),
      grounded: Boolean(body.blocked.down || body.touching.down),
      anim: scene.player.anims?.currentAnim?.key ?? null,
    };
  });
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
              playSeconds: profile?.playSeconds ?? null,
              sessions: (sessionsReq.result ?? [])
                .filter((entry) => entry.playerId === profileId)
                .map((entry) => ({
                  gameId: entry.gameId,
                  area: entry.area,
                  rounds: entry.rounds,
                  correct: entry.correct,
                  stars: entry.stars,
                  durationMs: entry.durationMs,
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
await page.waitForTimeout(2600);
canvasBox = await page.locator('canvas').boundingBox();

// Título → perfiles → mundo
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

// Entrar a la estación con E
await pressKey('e', 'KeyE', 69);
await page.waitForTimeout(300);
await clickScene(272, 432, 200);
await page.waitForFunction(() => window.__aventuraGame?.scene.isActive('ObstacleRace'), null, { timeout: 10000 });
await page.waitForTimeout(650);
await page.waitForFunction(() => window.__aventuraGame?.scene.getScene('ObstacleRace')?.created === true, null, { timeout: 10000 });
summary.spoken.push(...(await spoken()).slice(-1));
const escucharBefore = (await spoken()).length;
await clickScene(866, 40, 350);
summary.spoken.push(...(await spoken()).slice(escucharBefore));
await page.waitForTimeout(1900);
await shot('02-carrera-inicio');
summary.screenshots.push('02-carrera-inicio.png');
summary.steps.raceStart = await raceState();

const JUMP_AT = 286;
const waitForNextX = async (threshold, timeout = 12000) => {
  const start = Date.now();
  for (;;) {
    const state = await raceState();
    if (!state.active || state.state !== 'running') return state;
    if (state.nextX !== null && state.nextX <= threshold) return state;
    if (Date.now() - start > timeout) throw new Error(`Timeout esperando obstacle x<=${threshold}`);
    await page.waitForTimeout(25);
  }
};
const waitForCleared = async (target, timeout = 5000) => {
  const start = Date.now();
  for (;;) {
    const state = await raceState();
    if (!state.active || state.state !== 'running' || state.cleared >= target) return state;
    if (Date.now() - start > timeout) throw new Error(`Timeout esperando cleared>=${target}`);
    await page.waitForTimeout(20);
  }
};

const methods = ['tap', 'bump', 'button', 'key', 'tap', 'tap', 'tap', 'tap'];
for (let k = 0; k < 8; k += 1) {
  const method = methods[k];
  if (method === 'bump') {
    const st = await waitForCleared(k + 1, 6000);
    await shot('05-topeton');
    summary.screenshots.push('05-topeton.png');
    summary.steps.bump = { ...st, expectedCleared: k + 1 };
    continue;
  }
  const before = await waitForNextX(JUMP_AT);
  if (method === 'tap') await clickScene(480, 320, 0);
  else if (method === 'button') await clickScene(826, 492, 0);
  else if (method === 'key') await pressKey(' ', 'Space', 32);
  if (k === 0) {
    await page.waitForTimeout(330);
    const mid = await raceState();
    await shot('03-salto-obstaculo');
    summary.screenshots.push('03-salto-obstaculo.png');
    summary.steps.jumpMid = mid;
  }
  const after = await waitForCleared(k + 1, 4000);
  if (k === 0) {
    await shot('04-obstaculo-superado');
    summary.screenshots.push('04-obstaculo-superado.png');
    summary.steps.cleanPass = { ...after, beforeKind: before.nextKind, method };
  }
  summary.steps[`obstacle-${k}`] = {
    method,
    kind: before.nextKind,
    cleared: after.cleared,
    clean: after.clean,
    playerY: after.playerY,
  };
}

// Meta
for (let i = 0; i < 200; i += 1) {
  const st = await raceState();
  if (st.state === 'finishing') {
    summary.steps.finishing = st;
  }
  if (st.state === 'finished') {
    summary.steps.finished = st;
    break;
  }
  await page.waitForTimeout(40);
}
await page.waitForTimeout(700);
await shot('06-meta');
summary.screenshots.push('06-meta.png');
summary.steps.afterFinishDb = await readDb();

// Otra vuelta
await clickScene(392, 356, 900);
summary.steps.afterRestart = await raceState();
await shot('07-otra-vuelta');
summary.screenshots.push('07-otra-vuelta.png');
await page.waitForTimeout(300);
summary.steps.dbAfterRestart = await readDb();

// Salir al patio
await clickScene(78, 40, 900);
await page.waitForFunction(() => window.__aventuraGame?.scene.isActive('World'), null, { timeout: 10000 });
await page.waitForTimeout(900);
summary.steps.worldReturn = await page.evaluate(() => {
  const game = window.__aventuraGame;
  const world = game.scene.getScene('World');
  return {
    worldActive: game.scene.isActive('World'),
    raceActive: game.scene.isActive('ObstacleRace'),
    nearestLabel: world.nearest?.label ?? null,
  };
});
await shot('08-regreso-patio');
summary.screenshots.push('08-regreso-patio.png');
summary.steps.finalDb = await readDb();
summary.problems = problems;

await fs.writeFile(`${ARTIFACTS}/summary.json`, JSON.stringify(summary, null, 2));
await browser.close();
console.log(JSON.stringify(summary, null, 2));
