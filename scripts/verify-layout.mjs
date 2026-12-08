// Auditoría de legibilidad del HUD y las pantallas del juego.
// Uso: node scripts/verify-layout.mjs   (requiere el dev server en 5173)
//
// Recorre las escenas y reporta:
// - textos que se salen del lienzo de 960×540,
// - textos tapados por un botón o panel interactivo,
// - textos que se enciman entre sí.
import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';

const BASE_URL = (process.env.GAME_URL ?? 'http://127.0.0.1:5173/').replace(/\/?$/, '/');
const ARTIFACTS = process.env.ARTIFACTS_DIR ?? '.verify-layout';
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
const WORLD = { width: 960, height: 540 };
const [VIEW_W, VIEW_H] = (process.env.LAYOUT_VIEWPORT ?? '1280x800').split('x').map(Number);

await fs.mkdir(ARTIFACTS, { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-first-run', '--disable-gpu', '--mute-audio'],
});
const context = await browser.newContext({
  viewport: { width: VIEW_W, height: VIEW_H },
  locale: 'es-MX',
});
const page = await context.newPage();
const consoleProblems = [];
page.on('console', (message) => {
  if (message.type() === 'error') consoleProblems.push(message.text());
});
page.on('pageerror', (error) => consoleProblems.push(error.message));

const cdp = await context.newCDPSession(page);

async function clickScene(x, y, wait = 900) {
  const box = await page.locator('canvas').boundingBox();
  if (!box) throw new Error('Canvas no encontrado');
  const px = box.x + (x * box.width) / WORLD.width;
  const py = box.y + (y * box.height) / WORLD.height;
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: px, y: py, button: 'none', buttons: 0 });
  await page.waitForTimeout(60);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: px, y: py, button: 'left', buttons: 1, clickCount: 1 });
  await page.waitForTimeout(90);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: px, y: py, button: 'left', buttons: 0, clickCount: 1 });
  await page.waitForTimeout(wait);
}

async function audit(label, expectedKey) {
  const result = await page.evaluate((expectedKey) => {
    const game = window.__aventuraGame;
    if (!game) return { error: 'sin juego' };
    const active = game.scene.getScenes(true);
    const scene = (expectedKey && active.find((item) => item.scene.key === expectedKey)) || active[active.length - 1];
    const W = 960;
    const H = 540;
    const camera = scene.cameras.main;
    // Solo el mundo tiene cámara desplazable; el resto son pantallas fijas.
    const scrolling = scene.scene.key === 'World';

    const items = [];
    const walk = (object, topOrder, ancestorsVisible, fixed, ancestors) => {
      const visible = ancestorsVisible && object.visible !== false;
      const isFixed = fixed || object.scrollFactorX === 0 || object.scrollFactorY === 0;
      if (visible && typeof object.getBounds === 'function') {
        const bounds = object.getBounds();
        // Los objetos del mundo se desplazan con la cámara; el HUD no.
        const sx = isFixed ? bounds.x : bounds.x - camera.scrollX;
        const sy = isFixed ? bounds.y : bounds.y - camera.scrollY;
        items.push({
          object,
          name: object.name || '',
          type: object.type,
          topOrder,
          bounds: { x: sx, y: sy, w: bounds.width, h: bounds.height },
          text: typeof object.text === 'string' ? object.text : '',
          isText: object.type === 'Text' && typeof object.text === 'string' && object.text.trim().length > 0,
          isInteractive: Boolean(object.input && object.input.enabled) && object.type !== 'Zone',
          alpha: object.alpha,
          fixed: !scrolling || isFixed,
          chain: ancestors,
        });
      }
      if (Array.isArray(object.list)) {
        object.list.forEach((child) => walk(child, topOrder, visible, isFixed, [...ancestors, object]));
      }
    };
    scene.children.list.forEach((child, index) => walk(child, index, true, false, []));

    // Solo se auditan los elementos fijos de la interfaz: los objetos del mundo
    // pueden quedar fuera de cámara mientras se desplaza el jugador.
    const visibleTexts = items.filter(
      (item) => item.fixed && item.isText && item.alpha > 0.05 && item.text.trim(),
    );
    const solidInteractive = items.filter(
      (item) => item.fixed && item.isInteractive && item.alpha > 0.4,
    );

    // El campo de nombre es HTML y siempre queda encima del lienzo.
    const canvasElement = document.querySelector('canvas');
    const nicknamePanel = document.querySelector('.nickname-panel');
    if (canvasElement && nicknamePanel) {
      const canvasRect = canvasElement.getBoundingClientRect();
      const panelRect = nicknamePanel.getBoundingClientRect();
      const scaleX = W / canvasRect.width;
      const scaleY = H / canvasRect.height;
      solidInteractive.push({
        name: 'campo de nombre',
        type: 'Html',
        topOrder: 9999,
        bounds: {
          x: (panelRect.left - canvasRect.left) * scaleX,
          y: (panelRect.top - canvasRect.top) * scaleY,
          w: panelRect.width * scaleX,
          h: panelRect.height * scaleY,
        },
        alpha: 1,
        chain: [],
        fixed: true,
      });
    }

    const outOfCanvas = [];
    const covered = [];
    const textOverlaps = [];
    const smallTargets = [];
    const emojiTexts = [];
    const formatText = (item) => item.text.replace(/\s+/g, ' ').slice(0, 60);

    for (const interactive of solidInteractive) {
      const area = interactive.object?.input?.hitArea;
      const width = area?.width ?? (area?.radius ? area.radius * 2 : 0);
      const height = area?.height ?? (area?.radius ? area.radius * 2 : 0);
      if (width > 0 && height > 0 && (width < 44 || height < 44)) {
        smallTargets.push({ target: interactive.name || interactive.type, size: [Math.round(width), Math.round(height)] });
      }
    }

    for (const text of visibleTexts) {
      const b = text.bounds;
      // Las preguntas usan emoji como contenido didáctico; el resto de la
      // interfaz debe usar los SVG de `icons/ui`.
      if (scene.scene.key !== 'Activity' && /[\p{Extended_Pictographic}]/u.test(text.text)) {
        emojiTexts.push(formatText(text));
      }
      if (b.x < -1 || b.y < -1 || b.x + b.w > W + 1 || b.y + b.h > H + 1) {
        outOfCanvas.push({
          text: formatText(text),
          bounds: [Math.round(b.x), Math.round(b.y), Math.round(b.w), Math.round(b.h)],
        });
      }
      for (const button of solidInteractive) {
        if (button.chain.includes(text.object)) continue;
        if (text.topOrder >= button.topOrder) continue;
        const bb = button.bounds;
        // Ignora cortinas modales que cubren casi toda la pantalla.
        if (bb.w * bb.h > W * H * 0.5) continue;
        const cx = b.x + b.w / 2;
        const cy = b.y + b.h / 2;
        const inside = cx >= bb.x && cx <= bb.x + bb.w && cy >= bb.y && cy <= bb.y + bb.h;
        if (inside) {
          covered.push({
            text: formatText(text),
            by: button.name || `${button.type}#${button.topOrder}`,
          });
        }
      }
    }

    for (let i = 0; i < visibleTexts.length; i += 1) {
      for (let j = i + 1; j < visibleTexts.length; j += 1) {
        const a = visibleTexts[i].bounds;
        const b = visibleTexts[j].bounds;
        const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        if (ox > 1.5 && oy > 1.5) {
          textOverlaps.push({
            a: formatText(visibleTexts[i]),
            b: formatText(visibleTexts[j]),
            overlap: [Math.round(ox), Math.round(oy)],
          });
        }
      }
    }

    return {
      scene: scene.scene.key,
      texts: visibleTexts.length,
      interactives: solidInteractive.length,
      outOfCanvas,
      covered,
      textOverlaps,
      smallTargets,
      emojiTexts,
    };
  }, expectedKey);
  await page.screenshot({ path: `${ARTIFACTS}/${label}.png` });
  return result;
}

const states = [];
async function capture(label, expectedKey) {
  const report = await audit(label, expectedKey);
  states.push({ label, ...report });
  const problems = report.error
    ? 1
    : report.outOfCanvas.length + report.covered.length + report.textOverlaps.length;
  console.log(
    `${label} · ${report.scene ?? '?'} · textos ${report.texts ?? 0} · problemas ${problems} · objetivos pequeños ${report.smallTargets?.length ?? 0}`,
  );
  return report;
}

async function waitForSceneText(text, timeout = 15000) {
  const start = Date.now();
  const needle = JSON.stringify(text);
  while (Date.now() - start < timeout) {
    const { result } = await cdp.send('Runtime.evaluate', {
      expression: `(() => {
        const g = window.__aventuraGame;
        if (!g) return false;
        return g.scene.getScenes(true).some((s) => {
          const scan = (list) => list.some((o) => (typeof o.text === 'string' && o.text.includes(${needle})) || (Array.isArray(o.list) && scan(o.list)));
          return s.children && scan(s.children.list);
        });
      })()`,
      returnByValue: true,
    });
    if (result.value === true) return true;
    await page.waitForTimeout(200);
  }
  return false;
}

async function waitForScene(key, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const { result } = await cdp.send('Runtime.evaluate', {
      expression: `window.__aventuraGame ? window.__aventuraGame.scene.getScenes(true).map((s) => s.scene.key) : []`,
      returnByValue: true,
    });
    if (Array.isArray(result.value) && result.value.includes(key)) return true;
    await page.waitForTimeout(200);
  }
  return false;
}

await page.goto(BASE_URL, { waitUntil: 'networkidle' });
await page.waitForSelector('canvas');
for (let index = 0; index < 60; index += 1) {
  const active = await page.evaluate(() => window.__aventuraGame?.scene?.isActive?.('Title') ?? false);
  if (active) break;
  await page.waitForTimeout(300);
}
await capture('01-title', 'Title');

await clickScene(480, 380, 1800);
await capture('02-profiles', 'Profiles');

await clickScene(480, 450, 1600);
await capture('03-customize', 'Customize');

// Revisa que el campo de nombre (HTML) no tape controles ni se salga de pantalla.
const nickname = await page.evaluate(() => {
  const panel = document.querySelector('.nickname-panel');
  const canvas = document.querySelector('canvas');
  if (!panel || !canvas) return null;
  const p = panel.getBoundingClientRect();
  const c = canvas.getBoundingClientRect();
  return {
    panel: { x: Math.round(p.x), y: Math.round(p.y), w: Math.round(p.width), h: Math.round(p.height) },
    canvas: { x: Math.round(c.x), y: Math.round(c.y), w: Math.round(c.width), h: Math.round(c.height) },
    overflowX: p.right > window.innerWidth || p.left < 0,
    overflowY: p.bottom > window.innerHeight || p.top < 0,
  };
});

await page.locator('#nickname-input').fill('Niña');
await clickScene(480, 505, 2400);
await capture('04-evaluation', 'Activity');

for (let index = 0; index < 12; index += 1) {
  if (await waitForSceneText('¡Ya te conozco un poco mejor!', 300)) break;
  await clickScene(320, 372, 500);
  await clickScene(480, 484, 2200);
}
const reachedResults = await waitForSceneText('¡Ya te conozco un poco mejor!');
if (!reachedResults) console.warn('Aviso: no se detectó la pantalla de resultados.');
await page.waitForTimeout(600);
await capture('05-results', 'Activity');

await clickScene(480, 446, 2200);
await waitForScene('World');
await capture('06-world', 'World');

await clickScene(858, 48, 800);
await capture('07-map', 'World');
await clickScene(480, 440, 600);

await clickScene(792, 48, 1000);
await capture('08-journal', 'World');
await clickScene(480, 440, 600);

await clickScene(726, 48, 700);
await capture('09-menu', 'World');
await clickScene(480, 432, 1800);
await waitForScene('Customize');
await capture('10-customize-edit', 'Customize');
await clickScene(96, 46, 1800);
await waitForScene('World');
await capture('11-back-to-world', 'World');

const failures = [];
for (const state of states) {
  if (state.error) {
    failures.push(`${state.label}: ${state.error}`);
    continue;
  }
  for (const item of state.outOfCanvas) {
    failures.push(`${state.label} (${state.scene}): texto fuera del lienzo «${item.text}» ${item.bounds}`);
  }
  for (const item of state.covered) {
    failures.push(`${state.label} (${state.scene}): botón tapa el texto «${item.text}» (${item.by})`);
  }
  for (const item of state.textOverlaps) {
    failures.push(`${state.label} (${state.scene}): textos encimados «${item.a}» / «${item.b}» ${item.overlap}`);
  }
  for (const item of state.smallTargets ?? []) {
    failures.push(`${state.label} (${state.scene}): objetivo táctil de ${item.target} menor de 44 px (${item.size})`);
  }
  for (const text of state.emojiTexts ?? []) {
    failures.push(`${state.label} (${state.scene}): texto con emoji en la interfaz «${text}»`);
  }
}
if (nickname?.overflowX || nickname?.overflowY) {
  failures.push(`campo de nombre fuera de pantalla: ${JSON.stringify(nickname)}`);
}
for (const problem of consoleProblems) failures.push(`console: ${problem}`);

await fs.writeFile(
  `${ARTIFACTS}/report.json`,
  `${JSON.stringify({ states, nickname, failures }, null, 2)}\n`,
);
await browser.close();

if (failures.length > 0) {
  console.error(`\nAuditoría de layout con ${failures.length} problema(s):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log('\nAuditoría de layout correcta: sin textos fuera de pantalla ni tapados.');
