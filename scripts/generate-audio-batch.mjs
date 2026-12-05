// Genera los audios faltantes con la Factory (Piper local + sintetizador local).
// Uso: node scripts/generate-audio-batch.mjs   (requiere pnpm dev:factory en 5174)
//
// Usa un perfil persistente de Chrome para que IndexedDB y los modelos de Piper
// sobrevivan entre ejecuciones: el proceso es reanudable y no vuelve a descargar
// la voz de 63 MB en cada tanda.
//
// Variables opcionales:
//   AUDIO_LIMIT=40          máximo de clips por tanda (0 = todos)
//   AUDIO_VOICES=nina,ceci  filtra por id del recurso
//   AUDIO_KINDS=dialogo,voz filtra por tipo
//   AUDIO_ALLOW_PIPER=1     permite sintetizar voces con Piper (por defecto solo
//                           se generan efectos/ambiente; las voces se dejan para
//                           ElevenLabs y no se reemplazan con TTS local).
import { chromium } from 'playwright-core';
import os from 'node:os';

const BASE_URL = (process.env.FACTORY_URL ?? 'http://127.0.0.1:5174/').replace(/\/?$/, '/');
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
const PROFILE = process.env.FACTORY_PROFILE ?? '.verify-factory/profile';
const LIMIT = Number(process.env.AUDIO_LIMIT ?? 0);
const VOICES = (process.env.AUDIO_VOICES ?? '').split(',').filter(Boolean);
const KINDS = (process.env.AUDIO_KINDS ?? '').split(',').filter(Boolean);
const ALLOW_PIPER = process.env.AUDIO_ALLOW_PIPER === '1';

const context = await chromium.launchPersistentContext(PROFILE, {
  executablePath: CHROME,
  headless: true,
  viewport: { width: 1360, height: 900 },
  locale: 'es-MX',
  args: ['--no-first-run', '--disable-gpu', '--mute-audio'],
});
const page = context.pages()[0] ?? (await context.newPage());
page.on('pageerror', (error) => console.error('pageerror:', error.message));

await page.goto(BASE_URL, { waitUntil: 'networkidle' });
await page.waitForSelector('.sidebar', { timeout: 30000 });
await page.waitForTimeout(800);

const summary = await page.evaluate(
  async ({ voices, kinds, limit, allowPiper }) => {
    const { PROVIDERS } = await import('/src/core/providers.ts');
    const request = indexedDB.open('aventura-asset-factory');
    const db = await new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const readAll = (store) =>
      new Promise((resolve, reject) => {
        const req = db.transaction(store, 'readonly').objectStore(store).getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    const write = (store, value) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).put(value);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });

    const assets = await readAll('assets');
    const audio = assets.filter((asset) => asset.media === 'audio');
    const pending = audio.filter((asset) => !asset.fileProcessed);
    const piper = PROVIDERS.find((provider) => provider.id === 'piper-local');
    const synth = PROVIDERS.find((provider) => provider.id === 'simulado-audio');

    let selected = pending;
    if (voices.length > 0) {
      selected = selected.filter((asset) => voices.some((voice) => asset.id.toLowerCase().includes(voice)));
    }
    if (kinds.length > 0) {
      selected = selected.filter((asset) => kinds.includes(asset.kind));
    }
    const queue = limit > 0 ? selected.slice(0, limit) : selected;
    const results = {
      generated: 0,
      failed: 0,
      skippedSpeech: 0,
      pending: pending.length,
      queued: queue.length,
      errors: [],
    };

    for (const asset of queue) {
      const isVoice = ['voz', 'dialogo', 'instruccion', 'reaccion'].includes(asset.kind);
      if (isVoice && !allowPiper) {
        results.skippedSpeech += 1;
        continue;
      }
      const provider = isVoice ? piper : synth;
      try {
        const output = await provider.generate(asset);
        await write('assets', {
          ...asset,
          state: 'generado',
          provider: provider.id,
          model: provider.model,
          fileOriginal: output.fileOriginal,
          fileProcessed: output.fileProcessed,
          generatedAt: new Date().toISOString(),
          notes: output.notes,
        });
        results.generated += 1;
      } catch (error) {
        results.failed += 1;
        if (results.errors.length < 8) results.errors.push(`${asset.id}: ${error.message}`);
      }
    }

    const after = await readAll('assets');
    results.withFile = after.filter((asset) => asset.fileProcessed).length;
    results.remaining = after.filter((asset) => asset.media === 'audio' && !asset.fileProcessed).length;
    return results;
  },
  { voices: VOICES, kinds: KINDS, limit: LIMIT, allowPiper: ALLOW_PIPER },
);

console.log(JSON.stringify(summary, null, 2));
await context.close();