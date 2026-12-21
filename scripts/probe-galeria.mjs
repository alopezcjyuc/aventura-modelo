import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';

const BASE_URL = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
const ARTIFACTS = '.verify-galeria';
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
const WORLD = { width: 960, height: 540 };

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
async function clickScene(x, y, wait = 300) {
  if (!canvasBox) canvasBox = await page.locator('canvas').boundingBox();
  const px = canvasBox.x + (x * canvasBox.width) / WORLD.width;
  const py = canvasBox.y + (y * canvasBox.height) / WORLD.height;
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: px, y: py, button: 'none', buttons: 0 });
  await page.waitForTimeout(40);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: px, y: py, button: 'left', buttons: 1, clickCount: 1 });
  await page.waitForTimeout(70);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: px, y: py, button: 'left', buttons: 0, clickCount: 1 });
  await page.waitForTimeout(wait);
}

const summary = { screenshots: [], steps: {}, problems };
await page.goto(BASE_URL, { waitUntil: 'load' });
await page.waitForTimeout(2600);
canvasBox = await page.locator('canvas').boundingBox();
await page.waitForFunction(() => window.__aventuraGame?.scene.isActive('Title'), null, { timeout: 15000 });
await clickScene(480, 380, 350);
await page.waitForFunction(() => window.__aventuraGame?.scene.isActive('Profiles'), null, { timeout: 15000 });
await page.waitForTimeout(350);
await clickScene(480, 450, 400);
await page.waitForFunction(() => window.__aventuraGame?.scene.isActive('Customize'), null, { timeout: 15000 });
await page.waitForTimeout(900);

summary.steps.textures = await page.evaluate(() => {
  const game = window.__aventuraGame;
  return {
    galRizos: game.textures.exists('pixelab-gal-rizos-down-0'),
    galCrespo: game.textures.exists('pixelab-gal-crespo-down-0'),
    girls: ['gal-coletas', 'gal-trenzas', 'gal-lentes', 'gal-corona', 'gal-rizos'].filter((id) =>
      game.textures.exists(`pixelab-${id}-down-0`),
    ).length,
    boys: ['gal-fleco', 'gal-gorra', 'gal-coleta', 'gal-oscuro', 'gal-crespo'].filter((id) =>
      game.textures.exists(`pixelab-${id}-down-0`),
    ).length,
  };
});

await clickScene(811, 46, 450);
summary.steps.galleryOpen = await page.evaluate(() => {
  const scene = window.__aventuraGame.scene.getScene('Customize');
  return {
    open: Boolean(scene.galleryContainer),
    tab: scene.galleryTab,
    page: scene.galleryPage,
    tiles: scene.galleryContainer?.list?.length ?? 0,
  };
});
await page.screenshot({ path: `${ARTIFACTS}/01-galeria-ninas.png` });
summary.screenshots.push('01-galeria-ninas.png');

// Selecciona el quinto look de niña (gal-rizos): índice 5 de las fichas.
await clickScene(114 + 5 * 124 + 56, 172 + 109, 500);
summary.steps.afterSelectGirl = await page.evaluate(() => {
  const scene = window.__aventuraGame.scene.getScene('Customize');
  return {
    characterId: scene.characterId,
    hairStyle: scene.customization.hairStyle,
    hairColor: scene.customization.hairColor,
    skinTone: scene.customization.skinTone,
    accessory: scene.customization.accessory,
    galleryClosed: !scene.galleryContainer,
    previewTexture: scene.preview?.texture?.key ?? null,
  };
});
await page.screenshot({ path: `${ARTIFACTS}/02-gal-rizos-seleccionado.png` });
summary.screenshots.push('02-gal-rizos-seleccionado.png');

// Reabre la galería y cambia a la pestaña de niños.
await clickScene(811, 46, 450);
await clickScene(540, 144, 450);
summary.steps.galleryBoysTab = await page.evaluate(() => {
  const scene = window.__aventuraGame.scene.getScene('Customize');
  return {
    open: Boolean(scene.galleryContainer),
    tab: scene.galleryTab,
    page: scene.galleryPage,
  };
});
await page.screenshot({ path: `${ARTIFACTS}/03-galeria-ninos.png` });
summary.screenshots.push('03-galeria-ninos.png');

// Selecciona el primer look de niño (gal-fleco): índice 1 de las fichas.
await clickScene(114 + 1 * 124 + 56, 172 + 109, 500);
summary.steps.afterSelectBoy = await page.evaluate(() => {
  const scene = window.__aventuraGame.scene.getScene('Customize');
  return {
    characterId: scene.characterId,
    hairStyle: scene.customization.hairStyle,
    hairColor: scene.customization.hairColor,
    skinTone: scene.customization.skinTone,
    galleryClosed: !scene.galleryContainer,
    previewTexture: scene.preview?.texture?.key ?? null,
  };
});
await page.screenshot({ path: `${ARTIFACTS}/04-gal-fleco-seleccionado.png` });
summary.screenshots.push('04-gal-fleco-seleccionado.png');
summary.problems = problems;

await fs.writeFile(`${ARTIFACTS}/summary.json`, JSON.stringify(summary, null, 2));
await browser.close();
console.log(JSON.stringify(summary, null, 2));

const failures = [];
if (summary.problems.length > 0) failures.push(`console: ${summary.problems.join('; ')}`);
if (!summary.steps.galleryOpen.open || summary.steps.galleryOpen.tab !== 'nina') {
  failures.push('la galería no abrió en la pestaña de niñas');
}
if (summary.steps.afterSelectGirl.previewTexture !== 'pixelab-gal-rizos-down-0') {
  failures.push('gal-rizos no se aplicó');
}
if (summary.steps.galleryBoysTab.tab !== 'nino') failures.push('la pestaña de niños no cambió');
if (
  summary.steps.afterSelectBoy.characterId !== 'nino' ||
  summary.steps.afterSelectBoy.previewTexture !== 'pixelab-gal-fleco-down-0'
) {
  failures.push('el diseño de niño no cambió el personaje');
}
if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exit(1);
}
