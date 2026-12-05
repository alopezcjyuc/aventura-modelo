// Exporta el paquete de la Factory al manifest del juego.
// Uso: node scripts/export-audio-pack.mjs   (requiere pnpm dev:factory en 5174)
//
// Reutiliza el perfil persistente que llenó generate-audio-batch.mjs.
import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';

const BASE_URL = (process.env.FACTORY_URL ?? 'http://127.0.0.1:5174/').replace(/\/?$/, '/');
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
const PROFILE = process.env.FACTORY_PROFILE ?? '.verify-factory/profile';
const OUT = process.env.MANIFEST_OUT ?? '.verify-factory/manifest.json';

const context = await chromium.launchPersistentContext(PROFILE, {
  executablePath: CHROME,
  headless: true,
  viewport: { width: 1360, height: 900 },
  locale: 'es-MX',
  args: ['--no-first-run', '--disable-gpu', '--mute-audio'],
});
const page = context.pages()[0] ?? (await context.newPage());
await page.goto(BASE_URL, { waitUntil: 'networkidle' });
await page.waitForSelector('.sidebar', { timeout: 30000 });
await page.waitForTimeout(800);

const result = await page.evaluate(async () => {
  const { buildManifest } = await import(
    '/@fs/C:/Users/arman/Documents/Qoder/2026-12-02/9f7917b8/packages/asset-contracts/src/index.ts'
  );
  const request = indexedDB.open('aventura-asset-factory');
  const db = await new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const rows = await new Promise((resolve, reject) => {
    const req = db.transaction('assets', 'readonly').objectStore('assets').getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const approved = rows.map((asset) => ({ ...asset, state: 'aprobado' }));
  return {
    manifest: buildManifest(approved),
    total: rows.length,
    withFile: rows.filter((row) => row.fileProcessed).length,
    missingAudio: rows.filter((row) => row.media === 'audio' && !row.fileProcessed).map((row) => row.id),
  };
});

await fs.mkdir('.verify-factory', { recursive: true });
await fs.writeFile(OUT, `${JSON.stringify(result.manifest, null, 2)}\n`);
await context.close();

const kinds = {};
let bytes = 0;
for (const entry of result.manifest.entries) {
  kinds[entry.kind] ??= { count: 0, bytes: 0 };
  kinds[entry.kind].count += 1;
  const size = Math.round(((entry.file?.length ?? 0) * 3) / 4);
  kinds[entry.kind].bytes += size;
  bytes += size;
}
console.log(
  JSON.stringify(
    {
      recursos: result.total,
      conArchivo: result.withFile,
      entradasManifest: result.manifest.entries.length,
      sinAudio: result.missingAudio.length,
      pesoMB: Number((bytes / 1024 / 1024).toFixed(2)),
      porTipo: Object.fromEntries(
        Object.entries(kinds).map(([kind, value]) => [kind, `${value.count} · ${(value.bytes / 1024 / 1024).toFixed(2)} MB`]),
      ),
      primerosSinAudio: result.missingAudio.slice(0, 8),
    },
    null,
    2,
  ),
);