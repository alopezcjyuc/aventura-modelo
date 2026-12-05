// Verifica la voz temporal del navegador cuando no existe audio grabado.
// Uso: node scripts/verify-audio-fallback.mjs   (requiere pnpm dev en 5173)
import { chromium } from 'playwright-core';
import os from 'node:os';

const BASE_URL = (process.env.GAME_URL ?? 'http://127.0.0.1:5173/').replace(/\/?$/, '/');
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-first-run', '--disable-gpu', '--mute-audio'],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'es-MX' });
const page = await context.newPage();
await page.addInitScript(() => {
  window.__audioProbe = { spoken: [], clips: 0 };
  if (window.speechSynthesis) {
    const original = window.speechSynthesis.speak.bind(window.speechSynthesis);
    window.speechSynthesis.speak = (utterance) => {
      window.__audioProbe.spoken.push({ text: utterance.text, lang: utterance.lang });
      original(utterance);
    };
  }
  const NativeAudio = window.Audio;
  function TrackedAudio(src) {
    window.__audioProbe.clips += 1;
    return new NativeAudio(src);
  }
  TrackedAudio.prototype = NativeAudio.prototype;
  window.Audio = TrackedAudio;
});

const problems = [];
page.on('console', (message) => {
  if (message.type() === 'error') problems.push(`console: ${message.text()}`);
});
page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));

await page.goto(BASE_URL, { waitUntil: 'networkidle' });
await page.waitForSelector('canvas');
await page.waitForTimeout(1600);

// Espera a que el paquete de assets esté cargado antes de probar un clip real.
const clipAvailable = await page.evaluate(async () => {
  const module = await import('/src/game/assetPack.ts');
  await module.loadAssetPack();
  return Boolean(await module.findPackAudio('voz-ceci-saludo'));
});
if (!clipAvailable) {
  problems.push('el paquete no contiene el clip voz-ceci-saludo');
}

async function configure(overrides) {
  await page.evaluate((patch) => {
    window.__aventuraAudioService.configure({
      id: 'global',
      volume: 0.8,
      musicVolume: 0,
      muted: false,
      speechEnabled: true,
      browserVoiceFallback: true,
      ...patch,
    });
  }, overrides);
}

async function speak(method, ...args) {
  await page.evaluate(
    ({ method, args }) => window.__aventuraAudioService[method](...args),
    { method, args },
  );
  await page.waitForTimeout(900);
  return page.evaluate(() => ({ ...window.__audioProbe }));
}

const unique = `Prueba de voz sin grabación ${Date.now()}`;

await configure({});
let state = await speak('speak', unique, 'es-MX');
if (state.spoken.length !== 1 || state.spoken[0].text !== unique || state.spoken[0].lang !== 'es-MX') {
  problems.push(`speak() no usó la voz del navegador: ${JSON.stringify(state.spoken)}`);
}

const uniqueFallback = `Respaldo sin clip ${Date.now()}`;
state = await speak('speakWithFallback', uniqueFallback, [], 'es-MX');
if (state.spoken.length !== 2 || state.spoken[1].text !== uniqueFallback) {
  problems.push(`speakWithFallback() no usó la voz del navegador: ${JSON.stringify(state.spoken)}`);
}

await configure({ browserVoiceFallback: false });
const uniqueDisabled = `Voz desactivada ${Date.now()}`;
state = await speak('speak', uniqueDisabled, 'es-MX');
if (state.spoken.length !== 2) {
  problems.push('la voz del navegador se usó aunque estaba desactivada');
}

await configure({ muted: true });
const uniqueMuted = `Voz silenciada ${Date.now()}`;
state = await speak('speak', uniqueMuted, 'es-MX');
if (state.spoken.length !== 2) {
  problems.push('la voz del navegador se usó aunque estaba silenciada');
}

await configure({});
const clipsBefore = state.clips;
state = await speak('speakAsset', 'voz-ceci-saludo', '¡Hola! Soy la directora Ceci.', 'es-MX');
if (state.spoken.length !== 2) {
  problems.push('un clip grabado se sustituyó por la voz del navegador');
}
if (state.clips <= clipsBefore) {
  problems.push('no se intentó reproducir el clip grabado');
}

await browser.close();

console.log(JSON.stringify({ spoken: state.spoken, clips: state.clips, problems }, null, 2));
if (problems.length > 0) {
  console.error('Fallo en la verificación de audio de respaldo.');
  process.exit(1);
}
console.log('Verificación de audio de respaldo correcta.');
