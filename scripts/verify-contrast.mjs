// Auditoría de contraste y foco: tokens del juego + panel de adultos.
// Uso: node scripts/verify-contrast.mjs   (requiere pnpm dev en 5173)
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import os from 'node:os';

const BASE_URL = (process.env.GAME_URL ?? 'http://127.0.0.1:5173/').replace(/\/?$/, '/');
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);

const css = readFileSync('packages/design-tokens/src/tokens.css', 'utf8');
const tokens = new Map();
for (const match of css.matchAll(/(--am-[\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
  tokens.set(match[1], match[2].toLowerCase());
}
const T = (name) => {
  const value = tokens.get(`--am-${name}`);
  if (!value) throw new Error(`Falta el token --am-${name}`);
  return value;
};

function luminance(hex) {
  const channels = [1, 3, 5]
    .map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}
function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// textToken, surfaceToken, tamaño de letra, negrita, mínimo WCAG
const pairs = [
  ['ink', 'cream', 15, false, 4.5],
  ['ink', 'page', 15, false, 4.5],
  ['ink', 'white', 15, false, 4.5],
  ['ink-deep', 'cream', 30, true, 3],
  ['ink-soft', 'cream', 17, false, 4.5],
  ['ink-body', 'white', 20, false, 4.5],
  ['ink-modal', 'cream', 17, false, 4.5],
  ['muted', 'cream', 15, false, 4.5],
  ['muted', 'white', 15, false, 4.5],
  ['muted-soft', 'page', 15, false, 4.5],
  ['ink-muted', 'cream-deep', 15, false, 4.5],
  ['cream', 'navy', 16, true, 4.5],
  ['cream-light', 'navy', 16, true, 4.5],
  ['white', 'blue', 22, true, 3],
  ['white', 'blue-dark', 22, true, 3],
  ['white', 'green', 20, true, 3],
  ['white', 'red', 20, true, 3],
  ['yellow-deep', 'yellow', 15, false, 4.5],
  ['yellow-deep', 'white', 17, false, 4.5],
  ['ink', 'yellow', 34, true, 3],
  ['ink', 'white', 14, true, 4.5],
  ['green-dark', 'white', 17, true, 4.5],
  ['danger', 'white', 15, false, 4.5],
  ['ink-deep', 'sky-soft', 15, false, 4.5],
];

const failures = [];
const tokenResults = [];
for (const [text, surface, size, bold, min] of pairs) {
  const ratio = Number(contrast(T(text), T(surface)).toFixed(2));
  const required = size >= 24 || (bold && size >= 18.66) ? Math.min(min, 3) : 4.5;
  tokenResults.push({ pair: `${text}/${surface}`, ratio, required });
  if (ratio < required) {
    failures.push(`token ${text} sobre ${surface}: ${ratio}:1 (mínimo ${required}:1)`);
  }
}

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-first-run', '--disable-gpu'],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'es-MX' });
const page = await context.newPage();
await page.goto(new URL('parent.html', BASE_URL).toString(), { waitUntil: 'networkidle' });
await page.waitForTimeout(800);

async function auditDom() {
  return page.evaluate(() => {
    function parse(color) {
      const match = color.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
      if (match) {
        return { r: +match[1], g: +match[2], b: +match[3], a: match[4] === undefined ? 1 : +match[4] };
      }
      const hex = color.trim().match(/^#([0-9a-f]{6})$/i);
      if (hex) {
        const value = hex[1];
        return {
          r: Number.parseInt(value.slice(0, 2), 16),
          g: Number.parseInt(value.slice(2, 4), 16),
          b: Number.parseInt(value.slice(4, 6), 16),
          a: 1,
        };
      }
      return null;
    }
    function blend(fg, bg) {
      return {
        r: fg.r * fg.a + bg.r * (1 - fg.a),
        g: fg.g * fg.a + bg.g * (1 - fg.a),
        b: fg.b * fg.a + bg.b * (1 - fg.a),
        a: 1,
      };
    }
    function background(element) {
      let current = element;
      const layers = [];
      while (current) {
        const style = getComputedStyle(current);
        const parsed = parse(style.backgroundColor);
        if (parsed && parsed.a > 0) layers.push(parsed);
        if (style.backgroundImage && style.backgroundImage !== 'none') {
          const first = style.backgroundImage.match(/#[0-9a-f]{6}|rgba?\([^)]+\)/i);
          const gradient = first ? parse(first[0]) : null;
          if (gradient && gradient.a > 0) layers.push(gradient);
        }
        if (parsed && parsed.a === 1) break;
        current = current.parentElement;
      }
      let result = { r: 255, g: 255, b: 255, a: 1 };
      for (const layer of layers.reverse()) result = blend(layer, result);
      return result;
    }
    function lum({ r, g, b }) {
      const channel = (value) => {
        const c = value / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
    }
    function ratio(a, b) {
      const la = lum(a);
      const lb = lum(b);
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    }

    const issues = [];
    let checked = 0;
    for (const element of document.querySelectorAll('body *')) {
      if (!element.offsetParent && getComputedStyle(element).position !== 'fixed') continue;
      const text = [...element.childNodes]
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent.trim())
        .join(' ')
        .trim();
      if (!text) continue;
      const style = getComputedStyle(element);
      if (Number(style.opacity) < 0.6) continue;
      const fg = parse(style.color);
      if (!fg) continue;
      const bg = background(element);
      const size = Number.parseFloat(style.fontSize);
      const bold = Number.parseInt(style.fontWeight, 10) >= 700;
      const required = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
      const value = Number(ratio(fg, bg).toFixed(2));
      checked += 1;
      if (value < required) {
        issues.push({
          text: text.slice(0, 48),
          selector: element.tagName.toLowerCase() + (element.className ? `.${String(element.className).split(' ')[0]}` : ''),
          size,
          ratio: value,
          required,
        });
      }
    }
    return { checked, issues };
  });
}

const domReports = [{ label: 'bloqueado', ...(await auditDom()) }];

// Desbloquea el panel para revisar todas las pestañas.
await page.locator('.pin-form input').nth(0).fill('1234');
await page.locator('.pin-form input').nth(1).fill('1234');
await page.getByRole('button', { name: 'Crear PIN y entrar' }).click();
await page.waitForTimeout(600);

for (const tab of ['Jugadores', 'Tiempo', 'Progreso', 'Actividad', 'Familia', 'Ajustes']) {
  await page.getByRole('button', { name: tab, exact: true }).first().click().catch(() => {});
  await page.waitForTimeout(300);
  domReports.push({ label: tab, ...(await auditDom()) });
}

// Foco visible al recorrer los controles con Tab.
const focusIssues = [];
for (let index = 0; index < 30; index += 1) {
  await page.keyboard.press('Tab');
  const focused = await page.evaluate(() => {
    const element = document.activeElement;
    if (!element || element === document.body) return null;
    const style = getComputedStyle(element);
    const hasOutline = style.outlineStyle !== 'none' && Number.parseFloat(style.outlineWidth) > 0;
    const hasShadow = Boolean(style.boxShadow && style.boxShadow !== 'none');
    return {
      tag: element.tagName.toLowerCase(),
      visible: Boolean(element.offsetParent),
      indicator: hasOutline || hasShadow,
      outline: `${style.outlineStyle} ${style.outlineWidth}`,
    };
  });
  if (focused?.visible && !focused.indicator) {
    focusIssues.push(`${focused.tag} (${focused.outline})`);
  }
}

await browser.close();

for (const report of domReports) {
  for (const issue of report.issues) {
    failures.push(
      `panel ${report.label}: «${issue.text}» (${issue.selector}, ${issue.size}px) ${issue.ratio}:1 < ${issue.required}:1`,
    );
  }
}
if (focusIssues.length > 0) {
  failures.push(`controles sin indicador de foco: ${[...new Set(focusIssues)].join(', ')}`);
}

console.log(
  JSON.stringify(
    { tokenPairs: tokenResults, dom: domReports.map(({ label, checked, issues }) => ({ label, checked, issues })), focusIssues },
    null,
    2,
  ),
);
if (failures.length > 0) {
  console.error(`\nAuditoría de contraste con ${failures.length} problema(s):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log('\nAuditoría de contraste y foco correcta.');
