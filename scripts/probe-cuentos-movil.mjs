import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';

const BASE_URL = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
const ARTIFACTS = '.verify-cuentos-movil';
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);

await fs.mkdir(ARTIFACTS, { recursive: true });
const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-first-run', '--disable-gpu', '--mute-audio'],
});

async function run(label, viewport) {
  const context = await browser.newContext({ viewport, locale: 'es-MX' });
  const page = await context.newPage();
  const problems = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  const cdp = await context.newCDPSession(page);
  const result = { label, viewport, screenshots: [] };
  try {
    await page.goto(BASE_URL, { waitUntil: 'load' });
    await page.waitForTimeout(1800);
    const profileId = `mobile-${label}`;
    await page.evaluate(
      async ({ id }) => {
        const defaultLook = {
          hairStyle: 'dos-coletas',
          hairColor: 'castano',
          shirtColor: 'blanco',
          skinTone: 'media',
          accessory: 'ninguno',
          topStyle: 'blusa',
          bottomStyle: 'falda',
        };
        await new Promise((resolve, reject) => {
          const req = indexedDB.open('aventura-modelo');
          req.onsuccess = () => {
            const db = req.result;
            const now = Date.now();
            const tx = db.transaction('profiles', 'readwrite');
            tx.objectStore('profiles').put({
              id,
              nickname: 'Sofi',
              characterId: 'nina',
              customization: defaultLook,
              mascotImage: null,
              stars: 0,
              playSeconds: 0,
              createdAt: now,
              updatedAt: now,
              flags: { evaluationCompleted: true },
            });
            tx.oncomplete = () => {
              db.close();
              localStorage.setItem(
                `aventura-modelo-pos-${id}`,
                JSON.stringify({ zone: 'salon1', spawn: { x: 3.5, y: 5.1 } }),
              );
              resolve();
            };
            tx.onerror = () => reject(tx.error);
          };
          req.onerror = () => reject(req.error);
        });
      },
      { id: profileId },
    );
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(2200);
    result.story = await page.evaluate(async (id) => {
      const profile = await new Promise((resolve, reject) => {
        const req = indexedDB.open('aventura-modelo');
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('profiles', 'readonly');
          const get = tx.objectStore('profiles').get(id);
          tx.oncomplete = () => {
            db.close();
            resolve(get.result);
          };
          tx.onerror = () => reject(tx.error);
        };
      });
      const mod = await import('/src/story/create.ts');
      const story = mod.buildTemplateStory(
        profile,
        { theme: 'animales', lesson: 'letras', companionId: null, length: 'corta' },
        Date.now(),
        () => 0.15,
      );
      await new Promise((resolve, reject) => {
        const req = indexedDB.open('aventura-modelo');
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('stories', 'readwrite');
          tx.objectStore('stories').put(story);
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      });
      return { id: story.id, title: story.title, pages: story.pages.length };
    }, profileId);

    const box = await page.locator('canvas').boundingBox();
    const clickScene = async (x, y, wait = 300) => {
      const px = box.x + (x * box.width) / 960;
      const py = box.y + (y * box.height) / 540;
      await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: px, y: py, button: 'none', buttons: 0 });
      await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: px, y: py, button: 'left', buttons: 1, clickCount: 1 });
      await page.waitForTimeout(70);
      await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: px, y: py, button: 'left', buttons: 0, clickCount: 1 });
      await page.waitForTimeout(wait);
    };
    await page.waitForFunction(() => window.__aventuraGame?.scene.isActive('Title'), null, { timeout: 20000 });
    await clickScene(480, 380, 400);
    await page.waitForFunction(() => window.__aventuraGame?.scene.isActive('Profiles'), null, { timeout: 15000 });
    await page.waitForTimeout(300);
    await clickScene(480, 450, 400);
    await page.waitForFunction(() => window.__aventuraGame?.scene.isActive('World'), null, { timeout: 15000 });
    await page.waitForTimeout(1300);
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'e', code: 'KeyE', windowsVirtualKeyCode: 69, nativeVirtualKeyCode: 69 });
    await page.waitForTimeout(70);
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'e', code: 'KeyE', windowsVirtualKeyCode: 69, nativeVirtualKeyCode: 69 });
    await page.waitForSelector('.story-dom', { timeout: 15000 });
    await page.waitForSelector('.story-card-open, .story-workshop-title', { timeout: 30000 });
    await page.getByRole('button', { name: 'Mis cuentos' }).click();
    await page.waitForSelector('.story-card-open', { timeout: 10000 });
    await page.locator('.story-card-open').first().click();
    await page.waitForSelector('.story-cover', { timeout: 10000 });
    await page.waitForTimeout(450);
    result.cover = await page.evaluate(() => {
      const rect = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      };
      const img = document.querySelector('.story-cover-bg');
      return {
        img: rect('.story-cover-bg'),
        loaded: Boolean(img && img.complete && img.naturalWidth > 0),
        rotateHintDisplay: getComputedStyle(document.querySelector('#rotate-hint')).display,
        storyOpenClass: document.body.classList.contains('story-open'),
      };
    });
    await page.screenshot({ path: `${ARTIFACTS}/${label}-portada.png` });
    result.screenshots.push(`${label}-portada.png`);

    await page.locator('.story-primary-big').click();
    await page.waitForSelector('.story-reader', { timeout: 10000 });
    await page.waitForTimeout(500);
    result.reader = await page.evaluate(() => {
      const rect = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) };
      };
      const img = document.querySelector('.story-illustration > img:first-child');
      const character = document.querySelector('.story-character');
      return {
        viewport: { w: innerWidth, h: innerHeight },
        shell: rect('.story-shell'),
        illustration: rect('.story-illustration'),
        imageLoaded: Boolean(img && img.complete && img.naturalWidth > 0),
        image: rect('.story-illustration > img:first-child'),
        characterLoaded: Boolean(character && character.complete && character.naturalWidth > 0),
        character: rect('.story-character'),
        text: rect('.story-text'),
        nav: rect('.story-reader-nav'),
        nextButton: rect('.story-reader-nav .story-primary'),
        overflowX: document.documentElement.scrollWidth > innerWidth + 1,
        rotateHintDisplay: getComputedStyle(document.querySelector('#rotate-hint')).display,
        storyOpenClass: document.body.classList.contains('story-open'),
      };
    });
    await page.screenshot({ path: `${ARTIFACTS}/${label}-lector.png` });
    result.screenshots.push(`${label}-lector.png`);

    // Avanzar de página con toque real y comprobar que el botón responde.
    await page.locator('.story-reader-nav .story-primary').click();
    await page.waitForFunction(
      () => document.querySelector('.story-page-count')?.textContent?.trim().startsWith('2'),
      null,
      { timeout: 4000 },
    );
    result.pageAdvanced = await page.locator('.story-page-count').innerText();
    await page.screenshot({ path: `${ARTIFACTS}/${label}-pagina2.png` });
    result.screenshots.push(`${label}-pagina2.png`);

    for (let i = 0; i < 3; i += 1) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(180);
    }
    await page.waitForFunction(() => !document.querySelector('.story-dom'), null, { timeout: 4000 });
    result.afterClose = await page.evaluate(() => ({
      storyOpenClass: document.body.classList.contains('story-open'),
      rotateHintDisplay: getComputedStyle(document.querySelector('#rotate-hint')).display,
    }));
    result.problems = problems;
  } catch (error) {
    result.error = error.message;
    result.problems = problems;
    await page.screenshot({ path: `${ARTIFACTS}/${label}-error.png` }).catch(() => {});
  } finally {
    await context.close();
  }
  return result;
}

const results = [];
results.push(await run('horizontal-844x390', { width: 844, height: 390 }));
results.push(await run('horizontal-667x375', { width: 667, height: 375 }));
results.push(await run('vertical-390x844', { width: 390, height: 844 }));
await browser.close();
await fs.writeFile(`${ARTIFACTS}/summary.json`, JSON.stringify({ results }, null, 2));
console.log(JSON.stringify({ results }, null, 2));
