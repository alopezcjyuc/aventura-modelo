// Sonda del panel de adultos en PWA: orientación, legibilidad, áreas táctiles,
// pestañas fijas y desbordes en vertical/horizontal.
// Uso: node scripts/probe-panel-pwa.mjs   (requiere pnpm dev en 5173)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import os from 'node:os';

const BASE_URL = (process.env.GAME_URL ?? 'http://127.0.0.1:5173/').replace(/\/?$/, '/');
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
const OUT = '.verify-panel-pwa';
const BACKUP = '.verify/backup.json';

const checks = [];
function check(name, ok, detail) {
  checks.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? 'ok' : 'FAIL'} · ${name}${detail === undefined ? '' : ` · ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`}`);
}

function orientationStub() {
  window.__orientationLocks = [];
  const target = screen.orientation || {};
  try {
    Object.defineProperty(target, 'lock', {
      configurable: true,
      value: (orientation) => {
        window.__orientationLocks.push(orientation);
        return Promise.resolve();
      },
    });
  } catch {
    // Sin Screen Orientation API en este navegador.
  }
}

function metricsScript() {
  const root = document.documentElement;
  const nodes = [
    ...document.querySelectorAll(
      '#parent-root p, #parent-root span, #parent-root small, #parent-root dt, #parent-root dd, #parent-root label, #parent-root button, #parent-root a, #parent-root input, #parent-root select, #parent-root strong, #parent-root h1, #parent-root h2, #parent-root h3',
    ),
  ];
  const tiny = nodes
    .map((el) => ({
      selector: `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}`,
      size: Math.round(Number.parseFloat(getComputedStyle(el).fontSize) * 100) / 100,
      text: (el.textContent || '').trim().slice(0, 24),
    }))
    .filter((entry) => entry.size < 12 && entry.text.length > 0);
  const smallTargets = [
    ...document.querySelectorAll('#parent-root button, #parent-root a.button, #parent-root select, #parent-root input'),
  ]
    .filter((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return false;
      if (el.tagName === 'INPUT' && ['checkbox', 'file', 'range'].includes(el.type)) return false;
      return rect.height < 40;
    })
    .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}:${Math.round(el.getBoundingClientRect().height)}`);
  return {
    scrollWidth: root.scrollWidth,
    clientWidth: root.clientWidth,
    overflowX: root.scrollWidth > root.clientWidth + 1,
    tinyCount: tiny.length,
    tiny: tiny.slice(0, 6),
    smallTargets: smallTargets.slice(0, 6),
  };
}

async function unlockWithBackup(page) {
  const inputs = page.locator('.pin-form input');
  await inputs.nth(0).fill('1234');
  await inputs.nth(1).fill('1234');
  await page.getByRole('button', { name: 'Crear PIN y entrar' }).click();
  await page.waitForTimeout(1400);
  await page.getByRole('button', { name: 'Ajustes', exact: true }).click();
  await page.waitForTimeout(400);
  await page.locator('input[type=file]').setInputFiles(BACKUP);
  await page.waitForTimeout(300);
  await page.locator('.dialog .button.primary').click();
  await page.waitForTimeout(1600);
  await page.locator('.notice-close').click().catch(() => undefined);
  await page.waitForTimeout(200);
}

const TABS = ['Jugadores', 'Tiempo', 'Progreso', 'Actividad', 'Cuentos', 'Familia', 'Ajustes'];
const slug = (label) => label.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-first-run', '--disable-gpu'],
});

try {
  await mkdir(OUT, { recursive: true });

  // Manifiesto y HTML del panel.
  const manifest = JSON.parse(await readFile('apps/game/public/manifest.webmanifest', 'utf8'));
  const parentHtml = await readFile('apps/game/parent.html', 'utf8');
  check('manifiesto-orientacion-any', manifest.orientation === 'any', manifest.orientation);
  check('panel-viewport-fit-cover', parentHtml.includes('viewport-fit=cover'), true);
  check('panel-enlaza-manifiesto', parentHtml.includes('rel="manifest"'), true);

  // Vertical de teléfono (390×844).
  const portrait = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: 'es-MX',
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const page = await portrait.newPage();
  await page.addInitScript(orientationStub);
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  await page.goto(new URL('parent.html', BASE_URL).toString(), { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const initialLocks = await page.evaluate(() => window.__orientationLocks);
  check('panel-pide-portrait', initialLocks.includes('portrait'), initialLocks);
  await page.screenshot({ path: `${OUT}/01-panel-vertical-pin.png` });

  await unlockWithBackup(page);
  for (const label of TABS) {
    const button = page.getByRole('button', { name: label, exact: true });
    if (await button.count()) {
      await button.first().scrollIntoViewIfNeeded();
      await button.first().click();
      await page.waitForTimeout(450);
    }
    const metrics = await page.evaluate(metricsScript);
    check(`vertical-${slug(label)}-sin-desborde`, !metrics.overflowX, { scrollWidth: metrics.scrollWidth, clientWidth: metrics.clientWidth });
    check(`vertical-${slug(label)}-texto-legible`, metrics.tinyCount === 0, metrics.tiny);
    check(`vertical-${slug(label)}-toque-40px`, metrics.smallTargets.length === 0, metrics.smallTargets);
    await page.screenshot({ path: `${OUT}/02-panel-vertical-${slug(label)}.png` });
  }

  // Pestañas fijas al hacer scroll.
  await page.evaluate(() => window.scrollTo(0, 700));
  await page.waitForTimeout(250);
  const sticky = await page.evaluate(() => {
    const rect = document.querySelector('.tabs').getBoundingClientRect();
    return { top: Math.round(rect.top), bottom: Math.round(rect.bottom), height: Math.round(rect.height), scrollY: Math.round(window.scrollY) };
  });
  check('pestanas-fijas-vertical', sticky.top >= -1 && sticky.top <= 2 && sticky.height >= 44, sticky);
  await page.screenshot({ path: `${OUT}/03-panel-vertical-pestanas-fijas.png` });
  await page.evaluate(() => window.scrollTo(0, 0));
  check('panel-vertical-sin-errores', problems.length === 0, problems);
  await portrait.close();

  // Teléfono pequeño (360×740).
  const small = await browser.newContext({
    viewport: { width: 360, height: 740 },
    locale: 'es-MX',
    isMobile: true,
    hasTouch: true,
  });
  const smallPage = await small.newPage();
  await smallPage.addInitScript(orientationStub);
  await smallPage.goto(new URL('parent.html', BASE_URL).toString(), { waitUntil: 'networkidle' });
  await smallPage.waitForTimeout(500);
  await unlockWithBackup(smallPage);
  const smallMetrics = await smallPage.evaluate(metricsScript);
  check('vertical-360-sin-desborde', !smallMetrics.overflowX, smallMetrics);
  check('vertical-360-texto-legible', smallMetrics.tinyCount === 0, smallMetrics.tiny);
  await small.close();

  // Horizontal corto (844×390), por si el dispositivo sigue en horizontal.
  const landscape = await browser.newContext({
    viewport: { width: 844, height: 390 },
    locale: 'es-MX',
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const landscapePage = await landscape.newPage();
  await landscapePage.addInitScript(orientationStub);
  await landscapePage.goto(new URL('parent.html', BASE_URL).toString(), { waitUntil: 'networkidle' });
  await landscapePage.waitForTimeout(500);
  await unlockWithBackup(landscapePage);
  const landscapeLocks = await landscapePage.evaluate(() => window.__orientationLocks);
  check('panel-pide-portrait-en-horizontal', landscapeLocks.includes('portrait'), landscapeLocks);
  for (const label of ['Jugadores', 'Ajustes']) {
    await landscapePage.getByRole('button', { name: label, exact: true }).click();
    await landscapePage.waitForTimeout(450);
    const metrics = await landscapePage.evaluate(metricsScript);
    check(`horizontal-${slug(label)}-sin-desborde`, !metrics.overflowX, { scrollWidth: metrics.scrollWidth, clientWidth: metrics.clientWidth });
    check(`horizontal-${slug(label)}-toque-40px`, metrics.smallTargets.length === 0, metrics.smallTargets);
    await landscapePage.screenshot({ path: `${OUT}/04-panel-horizontal-${slug(label)}.png` });
  }
  await landscape.close();

  // El juego conserva la preferencia horizontal y muestra el aviso en vertical.
  const gameContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: 'es-MX',
    isMobile: true,
    hasTouch: true,
  });
  const gamePage = await gameContext.newPage();
  await gamePage.addInitScript(orientationStub);
  await gamePage.goto(BASE_URL, { waitUntil: 'networkidle' });
  // El canvas y el aviso no dependen de globals de desarrollo, así que la sonda
  // también sirve contra el despliegue de producción.
  await gamePage.waitForFunction(
    () =>
      Boolean(document.querySelector('#game-root canvas')) &&
      getComputedStyle(document.querySelector('#rotate-hint')).display === 'flex',
    null,
    { timeout: 60000 },
  );
  await gamePage.waitForTimeout(500);
  const gameState = await gamePage.evaluate(() => ({
    locks: window.__orientationLocks,
    rotateHint: getComputedStyle(document.querySelector('#rotate-hint')).display,
  }));
  check('juego-pide-landscape', gameState.locks.includes('landscape'), gameState.locks);
  check('juego-muestra-aviso-vertical', gameState.rotateHint === 'flex', gameState.rotateHint);
  await gamePage.screenshot({ path: `${OUT}/05-juego-vertical-aviso.png` });
  await gameContext.close();
} finally {
  await browser.close();
}

const failures = checks.filter((entry) => !entry.ok);
await writeFile(`${OUT}/summary.json`, JSON.stringify({ checks, failures: failures.length }, null, 2));
console.log(`\nSonda del panel PWA: ${checks.length - failures.length}/${checks.length} comprobaciones correctas.`);
if (failures.length > 0) process.exit(1);
