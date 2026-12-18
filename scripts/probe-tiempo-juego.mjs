import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';

const BASE_URL = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
const ARTIFACTS = '.verify-tiempo';
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);

const failures = [];
const problems = [];
const checks = {};
const summary = { checks, failures, problems, screenshots: [] };

function check(name, condition, detail) {
  checks[name] = { ok: Boolean(condition), detail };
  if (!condition) failures.push(`${name}${detail !== undefined ? `: ${JSON.stringify(detail)}` : ''}`);
}

async function readState(page) {
  return page.evaluate(() => {
    const raw = localStorage.getItem('aventura-modelo-play-limit');
    return raw ? JSON.parse(raw) : null;
  });
}

await fs.mkdir(ARTIFACTS, { recursive: true });
const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-first-run', '--disable-gpu', '--mute-audio'],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'es-MX' });
const parent = await context.newPage();
const game = await context.newPage();
for (const [label, page] of [
  ['panel', parent],
  ['juego', game],
]) {
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`${label}: ${message.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`${label}: ${error.message}`));
}

async function shot(page, name) {
  await page.screenshot({ path: `${ARTIFACTS}/${name}.png` });
  summary.screenshots.push(`${name}.png`);
}

async function clickScene(page, x, y, wait = 300) {
  const box = await page.locator('canvas').boundingBox();
  const px = box.x + (x * box.width) / 960;
  const py = box.y + (y * box.height) / 540;
  const cdp = await context.newCDPSession(page);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: px, y: py, button: 'none', buttons: 0 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: px, y: py, button: 'left', buttons: 1, clickCount: 1 });
  await page.waitForTimeout(70);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: px, y: py, button: 'left', buttons: 0, clickCount: 1 });
  await page.waitForTimeout(wait);
}

try {
  // 1. Panel de adultos: PIN, pestaña Tiempo, presets y personalizado.
  await parent.goto(new URL('parent.html', BASE_URL).toString(), { waitUntil: 'networkidle' });
  await parent.locator('.pin-form input').nth(0).fill('1234');
  await parent.locator('.pin-form input').nth(1).fill('1234');
  await parent.getByRole('button', { name: 'Crear PIN y entrar' }).click();
  await parent.getByRole('heading', { name: 'Hola, familia' }).waitFor({ timeout: 15000 });
  await parent.getByRole('button', { name: 'Tiempo', exact: true }).click();
  await parent.locator('.time-clock').waitFor({ timeout: 5000 });
  check('panel-pestana-tiempo', (await parent.locator('.time-clock').innerText()) === 'Sin límite');
  check('panel-presets', (await parent.locator('.time-preset').allInnerTexts()).join('|') === '5 min|10 min|30 min|Personalizado');
  check('panel-sin-limite-deshabilitado', await parent.getByRole('button', { name: 'Quitar límite (sin bloqueo)' }).isDisabled());
  await shot(parent, '01-panel-sin-limite');

  for (const minutes of [5, 10, 30]) {
    await parent.getByRole('button', { name: `${minutes} min`, exact: true }).click();
    await parent.waitForFunction(
      (expected) => document.querySelector('.time-clock')?.textContent?.trim() === expected,
      `${minutes}:00`,
      { timeout: 4000 },
    );
    const state = await readState(parent);
    check(`preset-${minutes}`, state?.limitMinutes === minutes && state?.remainingMs === minutes * 60_000 && !state?.locked, state);
  }
  await shot(parent, '02-panel-30min');

  // Personalizado válido.
  await parent.locator('#play-limit-custom').fill('7');
  await parent.getByRole('button', { name: 'Guardar límite' }).click();
  await parent.waitForFunction(
    () => document.querySelector('.time-clock')?.textContent?.trim() === '7:00',
    null,
    { timeout: 4000 },
  );
  const customState = await readState(parent);
  check('personalizado-7', customState?.limitMinutes === 7 && customState?.remainingMs === 420_000, customState);
  check(
    'personalizado-activo',
    (await parent.locator('.time-preset.active').innerText()) === 'Personalizado',
  );

  // Personalizado inválido: no debe cambiar el límite.
  await parent.locator('#play-limit-custom').fill('999');
  await parent.getByRole('button', { name: 'Guardar límite' }).click();
  await parent.locator('.notice.error').waitFor({ timeout: 3000 });
  check('personalizado-invalido', (await parent.locator('.notice.error').innerText()).includes('1 y 240'));
  check('personalizado-invalido-conserva', (await readState(parent))?.limitMinutes === 7);

  // Dejar 1 minuto para acelerar el bloqueo.
  await parent.locator('#play-limit-custom').fill('1');
  await parent.getByRole('button', { name: 'Guardar límite' }).click();
  await parent.waitForFunction(
    () => document.querySelector('.time-clock')?.textContent?.trim() === '1:00',
    null,
    { timeout: 4000 },
  );
  await shot(parent, '03-panel-1min');

  // 2. Juego: antes de pulsar Jugar el contador no corre.
  await game.goto(BASE_URL, { waitUntil: 'load' });
  await game.bringToFront();
  await game.waitForFunction(() => document.visibilityState === 'visible', null, { timeout: 5000 });
  await game.waitForFunction(() => window.__aventuraGame?.scene.isActive('Title'), null, { timeout: 25000 });
  await game.waitForFunction(() => window.__aventuraPlayLimit?.getState()?.limitMinutes === 1, null, { timeout: 10000 });
  const beforePlay = await readState(game);
  await game.waitForTimeout(1200);
  const stillBeforePlay = await readState(game);
  check('contador-no-corre-en-titulo', beforePlay?.remainingMs === 60_000 && stillBeforePlay?.remainingMs === 60_000, {
    beforePlay: beforePlay?.remainingMs,
    after: stillBeforePlay?.remainingMs,
  });
  await shot(game, '04-juego-titulo');

  // Pulsar Jugar: el contador empieza a correr y aparece el aviso de 1 minuto.
  await clickScene(game, 480, 380, 400);
  await game.waitForFunction(() => window.__aventuraGame?.scene.isActive('Profiles'), null, { timeout: 12000 });
  await game.waitForFunction(
    () => {
      const raw = JSON.parse(localStorage.getItem('aventura-modelo-play-limit') ?? 'null');
      return raw && raw.remainingMs < 60_000 && !raw.locked;
    },
    null,
    { timeout: 8000 },
  );
  const playing = await readState(game);
  check('contador-corre-al-jugar', playing?.remainingMs < 60_000 && playing?.remainingMs > 30_000 && !playing?.locked, playing?.remainingMs);
  const warning = await game.locator('.play-limit-warning').innerText().catch(() => '');
  check('aviso-1-minuto', warning.includes('Queda 1 minuto de juego'), warning);
  await shot(game, '05-juego-aviso-1min');

  // 3. Adelantar el reloj para comprobar el bloqueo real.
  await game.evaluate(() => {
    const controller = window.__aventuraPlayLimit;
    const state = controller.getState();
    controller.debugSkip(state.remainingMs - 2200);
  });
  await game.locator('.play-limit-lock').waitFor({ timeout: 8000 });
  await game.waitForTimeout(300);
  const lock = await game.evaluate(() => {
    const overlay = document.querySelector('.play-limit-lock');
    const app = document.getElementById('app');
    const loop = window.__aventuraGame?.loop;
    return {
      title: overlay?.querySelector('h2')?.textContent?.trim(),
      copy: overlay?.querySelector('.play-limit-lock__copy')?.textContent?.trim(),
      link: overlay?.querySelector('a')?.getAttribute('href'),
      iconLoaded: Boolean(overlay?.querySelector('img')?.complete && overlay?.querySelector('img')?.naturalWidth > 0),
      appInert: app?.hasAttribute('inert'),
      appHidden: app?.getAttribute('aria-hidden'),
      loopRunning: loop?.running,
      state: window.__aventuraPlayLimit?.getState(),
    };
  });
  check('bloqueo-titulo', lock.title === 'Tiempo de juego terminado', lock.title);
  check('bloqueo-enlace-panel', Boolean(lock.link && lock.link.includes('parent.html')), lock.link);
  check('bloqueo-icono', lock.iconLoaded);
  check('bloqueo-app-inerte', lock.appInert === true && lock.appHidden === 'true', { inert: lock.appInert, hidden: lock.appHidden });
  check('bloqueo-loop-dormido', lock.loopRunning === false, lock.loopRunning);
  check('bloqueo-estado', lock.state?.locked === true && lock.state?.remainingMs === 0, lock.state);
  const storedLocked = await readState(game);
  check('bloqueo-persistido', storedLocked?.locked === true && storedLocked?.remainingMs === 0, storedLocked);
  await shot(game, '06-juego-bloqueado');

  // El panel refleja el bloqueo y permite reiniciar.
  await parent.bringToFront();
  await parent.waitForFunction(
    () => document.querySelector('.time-clock')?.textContent?.trim() === '0:00',
    null,
    { timeout: 4000 },
  );
  const parentLocked = await parent.evaluate(() => ({
    tone: document.querySelector('.time-status')?.className,
    state: document.querySelector('.time-state')?.textContent?.trim(),
    button: document.querySelector('.time-status button')?.textContent?.trim(),
  }));
  check('panel-ve-bloqueo', parentLocked.tone.includes('locked') && parentLocked.button === 'Reiniciar tiempo y desbloquear', parentLocked);
  await shot(parent, '07-panel-bloqueado');

  // 4. Recargar el juego bloqueado y comprobar que el bloqueo sobrevive.
  await game.bringToFront();
  await game.reload({ waitUntil: 'load' });
  await game.locator('.play-limit-lock').waitFor({ timeout: 20000 });
  await game.waitForTimeout(500);
  const reloaded = await game.evaluate(() => ({
    locked: window.__aventuraPlayLimit?.getState()?.locked,
    loopRunning: window.__aventuraGame?.loop?.running,
    overlay: Boolean(document.querySelector('.play-limit-lock')),
    appInert: document.getElementById('app')?.hasAttribute('inert'),
  }));
  check('bloqueo-tras-recargar', reloaded.locked === true && reloaded.overlay && reloaded.appInert, reloaded);
  check('loop-dormido-tras-recargar', reloaded.loopRunning === false, reloaded.loopRunning);
  await shot(game, '08-bloqueado-tras-recargar');

  // Vista móvil horizontal del bloqueo (844×390): botón visible dentro del viewport.
  await game.setViewportSize({ width: 844, height: 390 });
  await game.waitForTimeout(250);
  const mobileLock = await game.evaluate(() => {
    const rect = (selector) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom), right: Math.round(r.right) };
    };
    return {
      viewport: { w: innerWidth, h: innerHeight },
      card: rect('.play-limit-lock__card'),
      button: rect('.play-limit-lock__button'),
      overflowX: document.documentElement.scrollWidth > innerWidth + 1,
    };
  });
  check(
    'bloqueo-movil-cabe',
    mobileLock.button && mobileLock.button.bottom <= 390 && mobileLock.button.x >= 0 && mobileLock.button.right <= 844 && !mobileLock.overflowX,
    mobileLock,
  );
  await shot(game, '09-bloqueado-horizontal');
  await game.setViewportSize({ width: 1280, height: 800 });

  // 5. Reiniciar desde el panel: desbloquea, pero no arranca hasta Jugar.
  await parent.bringToFront();
  await parent.getByRole('button', { name: 'Reiniciar tiempo y desbloquear' }).click();
  await parent.waitForFunction(
    () => document.querySelector('.time-clock')?.textContent?.trim() === '1:00',
    null,
    { timeout: 4000 },
  );
  const afterReset = await readState(parent);
  check('panel-reinicia', afterReset?.limitMinutes === 1 && afterReset?.remainingMs === 60_000 && afterReset?.locked === false, afterReset);

  await game.bringToFront();
  await game.locator('.play-limit-lock').waitFor({ state: 'detached', timeout: 5000 });
  await game.waitForFunction(() => window.__aventuraGame?.scene.isActive('Title'), null, { timeout: 15000 });
  await game.waitForFunction(() => document.visibilityState === 'visible', null, { timeout: 5000 });
  await game.waitForTimeout(900);
  const afterUnlock = await game.evaluate(() => ({
    state: window.__aventuraPlayLimit?.getState(),
    loopRunning: window.__aventuraGame?.loop?.running,
    inert: document.getElementById('app')?.hasAttribute('inert'),
    titleActive: window.__aventuraGame?.scene.isActive('Title'),
  }));
  check('desbloqueo-quita-capa', afterUnlock.inert === false && afterUnlock.loopRunning === true && !afterUnlock.state?.locked, afterUnlock);
  check('desbloqueo-no-inicia-solo', afterUnlock.state?.remainingMs === 60_000, afterUnlock.state);
  await shot(game, '10-juego-desbloqueado');

  // Pulsar Jugar de nuevo: vuelve a correr.
  await clickScene(game, 480, 380, 400);
  await game.waitForFunction(() => window.__aventuraGame?.scene.isActive('Profiles'), null, { timeout: 12000 });
  await game.waitForFunction(
    () => {
      const raw = JSON.parse(localStorage.getItem('aventura-modelo-play-limit') ?? 'null');
      return raw && raw.remainingMs < 60_000 && !raw.locked;
    },
    null,
    { timeout: 8000 },
  );
  const restarted = await readState(game);
  check('jugar-reinicia-contador', restarted?.remainingMs < 60_000 && !restarted?.locked, restarted?.remainingMs);

  // 6. Quitar el límite lo desactiva y limpia el almacenamiento auxiliar.
  await parent.bringToFront();
  await parent.getByRole('button', { name: 'Quitar límite (sin bloqueo)' }).click();
  await parent.waitForFunction(
    () => document.querySelector('.time-clock')?.textContent?.trim() === 'Sin límite',
    null,
    { timeout: 4000 },
  );
  await parent.waitForFunction(
    () => localStorage.getItem('aventura-modelo-play-limit') === null,
    null,
    { timeout: 4000 },
  );
  check('quitar-limite-panel', (await readState(parent)) === null);
  await game.bringToFront();
  await game.waitForFunction(() => window.__aventuraPlayLimit?.getState() === null, null, { timeout: 4000 });
  const noLimit = await game.evaluate(() => ({
    state: window.__aventuraPlayLimit?.getState(),
    overlay: Boolean(document.querySelector('.play-limit-lock')),
    loopRunning: window.__aventuraGame?.loop?.running,
  }));
  check('quitar-limite-juego', noLimit.state === null && !noLimit.overlay && noLimit.loopRunning === true, noLimit);
  await shot(parent, '11-panel-sin-limite-final');

  check('sin-errores-consola', problems.length === 0, problems);
} catch (error) {
  failures.push(`Excepción: ${error.stack ?? error.message}`);
  await game.screenshot({ path: `${ARTIFACTS}/error-juego.png` }).catch(() => {});
  await parent.screenshot({ path: `${ARTIFACTS}/error-panel.png` }).catch(() => {});
} finally {
  await browser.close();
}

await fs.writeFile(`${ARTIFACTS}/summary.json`, JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
if (failures.length > 0) process.exit(1);
