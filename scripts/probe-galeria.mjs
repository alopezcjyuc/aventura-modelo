import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';

const BASE_URL = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
const ARTIFACTS = '.verify-galeria';
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
const WORLD = { width: 960, height: 540 };

const GIRL_IDS = [
  'gal-coletas', 'gal-trenzas', 'gal-corona', 'gal-rizos',
  'gal-coletas-doradas', 'gal-coletas-negras', 'gal-coletas-azules',
  'gal-trenzas-claras', 'gal-trenzas-blancas', 'gal-princesa',
  'gal-corona-roja', 'gal-reina', 'gal-rizos-dorados',
  'gal-rizos-azules', 'gal-rizos-castanos',
  'gal-ondas', 'gal-mono', 'gal-cinta', 'gal-trenzas-altas', 'gal-bucles',
  'gal-coletas-rojas', 'gal-reina-azul', 'gal-melena', 'gal-chispas', 'gal-dorada',
];
const BOY_IDS = [
  'gal-fleco', 'gal-gorra', 'gal-oscuro', 'gal-crespo',
  'gal-fleco-rubio', 'gal-fleco-rojo', 'gal-fleco-oscuro',
  'gal-gorra-roja', 'gal-gorra-amarilla', 'gal-oscuro-claro',
  'gal-oscuro-moreno', 'gal-crespo-rubio', 'gal-crespo-oscuro',
  'gal-crespo-rojo', 'gal-crespo-azul',
  'gal-rizo-corto', 'gal-rubio', 'gal-rizos-cortos', 'gal-lentes-rojos', 'gal-gorra-azul',
  'gal-corto-azul', 'gal-ondulado', 'gal-rizos-oscuros', 'gal-rey', 'gal-flequillo-claro',
];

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

summary.steps.textures = await page.evaluate(({ girlIds, boyIds }) => {
  const game = window.__aventuraGame;
  return {
    girls: girlIds.filter((id) => game.textures.exists(`pixelab-${id}-down-0`)).length,
    boys: boyIds.filter((id) => game.textures.exists(`pixelab-${id}-down-0`)).length,
    newTextures: [
      'gal-coletas-negras', 'gal-reina', 'gal-fleco-rojo', 'gal-crespo-azul',
      'gal-ondas', 'gal-rizo-corto', 'gal-rey',
    ].every((id) => game.textures.exists(`pixelab-${id}-down-0`)),
  };
}, { girlIds: GIRL_IDS, boyIds: BOY_IDS });

// Pestaña Niñas, página 1 (5 diseños originales + oficial) y página 2 (variantes nuevas).
await clickScene(811, 46, 450);
summary.steps.galleryOpen = await page.evaluate(() => {
  const scene = window.__aventuraGame.scene.getScene('Customize');
  return {
    open: Boolean(scene.galleryContainer),
    tab: scene.galleryTab,
    page: scene.galleryPage,
    children: scene.galleryContainer?.list?.length ?? 0,
  };
});
await page.screenshot({ path: `${ARTIFACTS}/01-galeria-ninas.png` });
summary.screenshots.push('01-galeria-ninas.png');

await clickScene(610, 422, 450);
summary.steps.girlsPage2 = await page.evaluate(() => {
  const scene = window.__aventuraGame.scene.getScene('Customize');
  return { tab: scene.galleryTab, page: scene.galleryPage, open: Boolean(scene.galleryContainer) };
});
await page.screenshot({ path: `${ARTIFACTS}/02-galeria-ninas-pagina2.png` });
summary.screenshots.push('02-galeria-ninas-pagina2.png');

// Selecciona la primera variante nueva de la página 2 (gal-coletas-negras).
await clickScene(176 + 56, 172 + 109, 500);
summary.steps.afterSelectGirl = await page.evaluate(() => {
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
await page.screenshot({ path: `${ARTIFACTS}/03-gal-coletas-negras.png` });
summary.screenshots.push('03-gal-coletas-negras.png');

// Reabre, cambia a Niños y pasa a la página 2 para elegir una variante nueva.
await clickScene(811, 46, 450);
await clickScene(540, 144, 450);
summary.steps.galleryBoysTab = await page.evaluate(() => {
  const scene = window.__aventuraGame.scene.getScene('Customize');
  return { open: Boolean(scene.galleryContainer), tab: scene.galleryTab, page: scene.galleryPage };
});
await page.screenshot({ path: `${ARTIFACTS}/04-galeria-ninos.png` });
summary.screenshots.push('04-galeria-ninos.png');

await clickScene(610, 422, 450);
summary.steps.boysPage2 = await page.evaluate(() => {
  const scene = window.__aventuraGame.scene.getScene('Customize');
  return { tab: scene.galleryTab, page: scene.galleryPage, open: Boolean(scene.galleryContainer) };
});
await page.screenshot({ path: `${ARTIFACTS}/05-galeria-ninos-pagina2.png` });
summary.screenshots.push('05-galeria-ninos-pagina2.png');

// Selecciona el primer niño nuevo de la página 2 (gal-fleco-rojo) en la página 2.
await clickScene(176 + 56, 172 + 109, 500);
summary.steps.afterSelectBoy = await page.evaluate(() => {
  const scene = window.__aventuraGame.scene.getScene('Customize');
  return {
    characterId: scene.characterId,
    hairStyle: scene.customization.hairStyle,
    hairColor: scene.customization.hairColor,
    skinTone: scene.customization.skinTone,
    shirtColor: scene.customization.shirtColor,
    bottomStyle: scene.customization.bottomStyle,
    galleryClosed: !scene.galleryContainer,
    previewTexture: scene.preview?.texture?.key ?? null,
  };
});
await page.screenshot({ path: `${ARTIFACTS}/06-gal-fleco-rojo.png` });
summary.screenshots.push('06-gal-fleco-rojo.png');

// Reglas de uniforme en el personalizador (filas: 0 peinado, 3 color de ropa, 4 parte de abajo).
const clickOptionNext = async (row) => clickScene(930, 108 + row * 54 + 23, 220);
const readCustomization = () =>
  page.evaluate(() => {
    const scene = window.__aventuraGame.scene.getScene('Customize');
    return { ...scene.customization };
  });
await clickOptionNext(3);
const lockedColor = await readCustomization();
await clickOptionNext(4);
await clickOptionNext(3);
const shortBlue = await readCustomization();
await clickOptionNext(4);
const pantsNormalized = await readCustomization();
const hairSeen = [];
for (let i = 0; i < 6; i += 1) {
  await clickOptionNext(0);
  hairSeen.push((await readCustomization()).hairStyle);
}
summary.steps.customizerRules = {
  pantsColorLocked: lockedColor.shirtColor,
  shortWithBlueShirt: { bottom: shortBlue.bottomStyle, shirt: shortBlue.shirtColor },
  pantsForcesWhite: { bottom: pantsNormalized.bottomStyle, shirt: pantsNormalized.shirtColor },
  hairSeen,
};

// Última página de Niños (página 5): variantes nuevas de Pollinations.
await clickScene(811, 46, 450);
for (let i = 0; i < 4; i += 1) await clickScene(610, 422, 300);
summary.steps.boysLastPage = await page.evaluate(() => {
  const scene = window.__aventuraGame.scene.getScene('Customize');
  return { tab: scene.galleryTab, page: scene.galleryPage, open: Boolean(scene.galleryContainer) };
});
await page.screenshot({ path: `${ARTIFACTS}/07-galeria-ninos-pagina5.png` });
summary.screenshots.push('07-galeria-ninos-pagina5.png');
await clickScene(176 + 56, 172 + 109, 500);
summary.steps.afterSelectBoyNew = await page.evaluate(() => {
  const scene = window.__aventuraGame.scene.getScene('Customize');
  return {
    characterId: scene.characterId,
    shirtColor: scene.customization.shirtColor,
    bottomStyle: scene.customization.bottomStyle,
    galleryClosed: !scene.galleryContainer,
    previewTexture: scene.preview?.texture?.key ?? null,
  };
});
await page.screenshot({ path: `${ARTIFACTS}/08-gal-corto-azul.png` });
summary.screenshots.push('08-gal-corto-azul.png');

// Última página de Niñas (página 5): variantes nuevas de Pollinations.
await clickScene(811, 46, 450);
await clickScene(420, 144, 450);
for (let i = 0; i < 4; i += 1) await clickScene(610, 422, 300);
summary.steps.girlsLastPage = await page.evaluate(() => {
  const scene = window.__aventuraGame.scene.getScene('Customize');
  return { tab: scene.galleryTab, page: scene.galleryPage, open: Boolean(scene.galleryContainer) };
});
await page.screenshot({ path: `${ARTIFACTS}/09-galeria-ninas-pagina5.png` });
summary.screenshots.push('09-galeria-ninas-pagina5.png');
await clickScene(176 + 56, 172 + 109, 500);
summary.steps.afterSelectGirlNew = await page.evaluate(() => {
  const scene = window.__aventuraGame.scene.getScene('Customize');
  return {
    characterId: scene.characterId,
    shirtColor: scene.customization.shirtColor,
    bottomStyle: scene.customization.bottomStyle,
    galleryClosed: !scene.galleryContainer,
    previewTexture: scene.preview?.texture?.key ?? null,
  };
});
await page.screenshot({ path: `${ARTIFACTS}/10-gal-coletas-rojas.png` });
summary.screenshots.push('10-gal-coletas-rojas.png');

summary.problems = problems;

await fs.writeFile(`${ARTIFACTS}/summary.json`, JSON.stringify(summary, null, 2));
await browser.close();
console.log(JSON.stringify(summary, null, 2));

const failures = [];
if (summary.problems.length > 0) failures.push(`console: ${summary.problems.join('; ')}`);
if (summary.steps.textures.girls !== 25 || summary.steps.textures.boys !== 25) {
  failures.push(`texturas de galería incompletas: ${JSON.stringify(summary.steps.textures)}`);
}
if (!summary.steps.textures.newTextures) failures.push('faltan texturas de variantes nuevas');
if (!summary.steps.galleryOpen.open || summary.steps.galleryOpen.tab !== 'nina') {
  failures.push('la galería no abrió en la pestaña de niñas');
}
if (summary.steps.girlsPage2.page !== 1) failures.push('no avanzó la página de niñas');
if (summary.steps.afterSelectGirl.previewTexture !== 'pixelab-gal-coletas-negras-down-0') {
  failures.push('gal-coletas-negras no se aplicó');
}
if (summary.steps.galleryBoysTab.tab !== 'nino') failures.push('la pestaña de niños no cambió');
if (summary.steps.boysPage2.page !== 1) failures.push('no avanzó la página de niños');
if (
  summary.steps.afterSelectBoy.characterId !== 'nino' ||
  summary.steps.afterSelectBoy.previewTexture !== 'pixelab-gal-fleco-rojo-down-0' ||
  summary.steps.afterSelectBoy.shirtColor !== 'blanco' ||
  summary.steps.afterSelectBoy.bottomStyle !== 'pantalon'
) {
  failures.push('el diseño de niño no cambió el personaje con uniforme válido');
}
const rules = summary.steps.customizerRules;
if (rules.pantsColorLocked !== 'blanco') failures.push('pantalón permitió cambiar a playera azul');
if (rules.shortWithBlueShirt.bottom !== 'short' || rules.shortWithBlueShirt.shirt !== 'azul') {
  failures.push('short azul no permitió playera azul');
}
if (rules.pantsForcesWhite.bottom !== 'pantalon' || rules.pantsForcesWhite.shirt !== 'blanco') {
  failures.push('al volver a pantalón no se forzó playera blanca');
}
if (rules.hairSeen.some((style) => style === 'coleta' || style === 'dos-coletas' || style === 'trenzas')) {
  failures.push(`peinado no permitido para niño: ${rules.hairSeen.join(', ')}`);
}
if (summary.steps.boysLastPage.page !== 4 || summary.steps.boysLastPage.tab !== 'nino') {
  failures.push(`no llegó a la página 5 de niños: ${JSON.stringify(summary.steps.boysLastPage)}`);
}
if (
  summary.steps.afterSelectBoyNew.previewTexture !== 'pixelab-gal-corto-azul-down-0' ||
  summary.steps.afterSelectBoyNew.shirtColor !== 'azul' ||
  summary.steps.afterSelectBoyNew.bottomStyle !== 'short'
) {
  failures.push(`gal-corto-azul no se aplicó: ${JSON.stringify(summary.steps.afterSelectBoyNew)}`);
}
if (summary.steps.girlsLastPage.page !== 4 || summary.steps.girlsLastPage.tab !== 'nina') {
  failures.push(`no llegó a la página 5 de niñas: ${JSON.stringify(summary.steps.girlsLastPage)}`);
}
if (
  summary.steps.afterSelectGirlNew.previewTexture !== 'pixelab-gal-coletas-rojas-down-0' ||
  summary.steps.afterSelectGirlNew.shirtColor !== 'blanco' ||
  summary.steps.afterSelectGirlNew.bottomStyle !== 'short'
) {
  failures.push(`gal-coletas-rojas no se aplicó: ${JSON.stringify(summary.steps.afterSelectGirlNew)}`);
}
if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exit(1);
}
