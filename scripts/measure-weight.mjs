// Mide el peso real transferido al cargar el juego y el panel de adultos.
// Uso: node scripts/measure-weight.mjs   (requiere pnpm preview en 4173)
import { chromium } from 'playwright-core';
import os from 'node:os';

const BASE = (process.env.PREVIEW_URL ?? 'http://127.0.0.1:4173/').replace(/\/?$/, '/');
const CHROME = process.env.CHROME_PATH ?? (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);

async function measure(browser, url, label, waitSelector) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'es-MX' });
  const page = await context.newPage();
  const requests = [];
  page.on('response', (response) => requests.push({ url: response.url(), status: response.status() }));
  const start = Date.now();
  await page.goto(url, { waitUntil: 'networkidle' });
  if (waitSelector) await page.waitForSelector(waitSelector);
  await page.waitForTimeout(2500);
  const timing = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const resources = performance.getEntriesByType('resource');
    const bytes = resources.reduce((sum, entry) => sum + (entry.transferSize || 0), 0);
    return {
      domContentLoaded: Math.round(nav.domContentLoadedEventEnd),
      loadEvent: Math.round(nav.loadEventEnd),
      resources: resources.length,
      transferKB: Math.round(bytes / 1024),
      slowest: resources
        .map((entry) => ({ name: entry.name.split('/').pop(), ms: Math.round(entry.duration), kb: Math.round((entry.transferSize || 0) / 1024) }))
        .sort((a, b) => b.ms - a.ms)
        .slice(0, 5),
    };
  });
  await context.close();
  return { label, url, ...timing, responses: requests.length };
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-first-run', '--disable-gpu', '--mute-audio'] });
const game = await measure(browser, BASE, 'juego (primera carga)', 'canvas');
const parent = await measure(browser, new URL('parent.html', BASE).toString(), 'panel de adultos', '#parent-root');
await browser.close();
console.log(JSON.stringify({ game, parent }, null, 2));