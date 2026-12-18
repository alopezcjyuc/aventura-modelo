// Verifica que los iconos de interfaz sean SVG propios y estén disponibles.
// Uso: node scripts/verify-icons.mjs   (requiere pnpm dev en 5173)
import { chromium } from 'playwright-core';
import os from 'node:os';

const BASE_URL = (process.env.GAME_URL ?? 'http://127.0.0.1:5173/').replace(/\/?$/, '/');
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);

const ICONS = [
  'letters', 'ear', 'book', 'image', 'toy', 'math', 'scale', 'palette', 'paw', 'chat',
  'compass', 'clock', 'hand', 'school', 'sign', 'sprout', 'globe', 'star', 'home', 'map', 'journal', 'bubble', 'run', 'ball', 'hopscotch', 'tower', 'search',
];

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-first-run', '--disable-gpu', '--mute-audio'],
});
const problems = [];

const gamePage = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await gamePage.goto(BASE_URL, { waitUntil: 'networkidle' });
await gamePage.waitForSelector('canvas');
await gamePage.waitForTimeout(1800);
const missing = await gamePage.evaluate((ids) => {
  const game = window.__aventuraGame;
  return ids.filter((id) => !game.textures.exists(`icon-${id}`));
}, ICONS);
if (missing.length > 0) problems.push(`texturas Phaser ausentes: ${missing.join(', ')}`);
await gamePage.close();

for (const id of ICONS) {
  try {
    const response = await fetch(new URL(`icons/ui/${id}.svg`, BASE_URL));
    if (!response.ok) problems.push(`SVG no disponible: ${id}.svg (${response.status})`);
  } catch (error) {
    problems.push(`SVG no disponible: ${id}.svg (${(error).message})`);
  }
}

const parentPage = await browser.newPage({ viewport: { width: 1280, height: 900 }, locale: 'es-MX' });
await parentPage.goto(new URL('parent.html', BASE_URL).toString(), { waitUntil: 'networkidle' });
await parentPage.locator('.pin-form input').nth(0).fill('1234');
await parentPage.locator('.pin-form input').nth(1).fill('1234');
await parentPage.getByRole('button', { name: 'Crear PIN y entrar' }).click();
await parentPage.waitForTimeout(500);

let revisados = 0;
for (const tab of ['Progreso', 'Actividad']) {
  await parentPage.getByRole('button', { name: tab, exact: true }).first().click().catch(() => {});
  await parentPage.waitForTimeout(300);
  const report = await parentPage.evaluate(() => {
    const nodes = [...document.querySelectorAll('.icon-svg')];
    return {
      total: nodes.length,
      loaded: nodes.filter((node) => node.complete && node.naturalWidth > 0).length,
      emoji: [...document.querySelectorAll('.skill-icon, .mission-icon, .badge-icon')]
        .map((node) => node.textContent.trim())
        .filter(Boolean),
    };
  });
  revisados += report.total;
  if (report.total !== report.loaded) {
    problems.push(`${tab}: ${report.total - report.loaded} iconos SVG no cargaron`);
  }
  if (report.emoji.length > 0) {
    problems.push(`${tab}: quedaron emoji en iconos: ${report.emoji.join(' ')}`);
  }
}

await browser.close();
console.log(JSON.stringify({ iconosPhaser: ICONS.length, iconosHtmlRevisados: revisados, problems }, null, 2));
if (problems.length > 0) {
  console.error('Verificación de iconos fallida.');
  process.exit(1);
}
console.log('Verificación de iconos correcta.');
