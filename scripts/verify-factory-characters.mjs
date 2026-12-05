import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';

const BASE_URL = (process.env.FACTORY_URL ?? 'http://127.0.0.1:5174/').replace(/\/?$/, '/');
const ARTIFACTS = '.verify-factory';
const CHROME = process.env.CHROME_PATH ?? (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);

await fs.mkdir(ARTIFACTS, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-first-run', '--disable-gpu'] });
const context = await browser.newContext({ viewport: { width: 1360, height: 900 }, locale: 'es-MX' });
const page = await context.newPage();
const problems = [];
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
page.on('pageerror', (e) => problems.push(e.message));

await page.goto(BASE_URL, { waitUntil: 'networkidle' });
await page.waitForSelector('.sidebar');
await page.locator('.nav-item', { hasText: 'Catálogo' }).click();
await page.waitForTimeout(600);

async function generate(name, file) {
  await page.locator('.asset-card', { hasText: name }).first().click();
  await page.waitForTimeout(500);
  await page.locator('.drawer label:has-text("Proveedor") select').selectOption('simulado-visual');
  await page.waitForTimeout(200);
  await page.locator('.drawer').getByRole('button', { name: /Revisar y generar|Regenerar nueva versión/ }).first().click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Confirmar generación' }).click();
  await page.waitForTimeout(2500);
  const dataUrl = await page.evaluate(() => {
    const img = document.querySelector('.drawer img');
    return img && img.src.startsWith('data:image/png') ? img.src : null;
  });
  if (dataUrl) await fs.writeFile(`${ARTIFACTS}/${file}`, Buffer.from(dataUrl.split(',')[1], 'base64'));
  await page.screenshot({ path: `${ARTIFACTS}/${file.replace('.png', '-drawer.png')}` });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  return dataUrl;
}

const helper = await browser.newPage({ viewport: { width: 400, height: 400 } });
async function analyze(dataUrl) {
  if (!dataUrl) return null;
  return helper.evaluate(async (src) => {
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = src; });
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    const sx = c.width / 256, sy = c.height / 256;
    let yellow = 0, green = 0, blue = 0, white = 0, total = 0;
    for (let y = Math.floor(120 * sy); y < Math.floor(215 * sy); y++) for (let x = Math.floor(80 * sx); x < Math.floor(176 * sx); x++) {
      const i = (y * c.width + x) * 4;
      const r = d[i], g = d[i + 1], b = d[i + 2], a = d[i + 3];
      if (a < 16) continue;
      total++;
      if (r > 190 && g > 130 && b < 120 && r > g + 30 && g > b + 40) yellow++;
      else if (g > r + 25 && g > b + 20 && g > 90) green++;
      else if (b > r + 40 && b > 130) blue++;
      else if (r > 235 && g > 232 && b > 220) white++;
    }
    return { total, yellow, green, blue, white };
  }, dataUrl);
}

const nina = await generate('Niña · sprite base', 'nina-factory.png');
const nino = await generate('Niño · sprite base', 'nino-factory.png');
const walk = await generate('Niña · caminar', 'nina-walk-factory.png');
console.log('nina', JSON.stringify(await analyze(nina)));
console.log('nino', JSON.stringify(await analyze(nino)));
console.log('walk', JSON.stringify(await analyze(walk)));
console.log('problems', JSON.stringify(problems));
await browser.close();
