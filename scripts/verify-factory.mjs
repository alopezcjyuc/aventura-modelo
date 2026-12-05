import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';

const BASE_URL = (process.env.FACTORY_URL ?? 'http://127.0.0.1:5174/').replace(/\/?$/, '/');
const ARTIFACTS = process.env.ARTIFACTS_DIR ?? '.verify-factory';
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32'
    ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
    : undefined);

await fs.mkdir(ARTIFACTS, { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-first-run', '--disable-gpu'],
});
const context = await browser.newContext({
  viewport: { width: 1360, height: 900 },
  locale: 'es-MX',
});
const page = await context.newPage();
const problems = [];

page.on('console', (message) => {
  if (message.type() === 'error') problems.push(`console: ${message.text()}`);
});
page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));

await page.goto(BASE_URL, { waitUntil: 'networkidle' });
await page.waitForSelector('.sidebar');
await page.screenshot({ path: `${ARTIFACTS}/01-overview.png` });

await page.locator('.card-head .link', { hasText: 'Configurar' }).click();
await page.waitForTimeout(500);
await page.screenshot({ path: `${ARTIFACTS}/02-providers-empty.png` });

const statusTag = (label) =>
  page
    .locator('.provider-list li')
    .filter({ has: page.locator('strong', { hasText: label }) })
    .locator('.tag')
    .innerText();

const elevenCard = page.locator('section.card', { hasText: 'ElevenLabs · voces reutilizables' });
const piperCard = page.locator('section.card', { hasText: 'Piper local · voces gratis' });
const geminiCard = page.locator('section.card', { hasText: 'Google Gemini · imágenes' });
const pixelLabCard = page.locator('section.card', { hasText: 'PixelLab · pixel art' });
const pollinationsCard = page.locator('section.card', { hasText: 'Pollinations · imágenes con clave' });
const scenarioCard = page.locator('section.card', { hasText: 'Scenario · modelos hospedados' });
const cloudflareCard = page.locator('section.card', { hasText: 'Cloudflare Workers AI · imágenes' });

const elevenLabsEmpty = await statusTag('ElevenLabs');
const geminiEmpty = await statusTag('Google Gemini');
const pixelLabEmpty = await statusTag('PixelLab');
const scenarioEmpty = await statusTag('Scenario');
const piperFree = await statusTag('Piper local');
const pollinationsEmpty = await statusTag('Pollinations');
const cloudflareEmpty = await statusTag('Cloudflare Workers AI');
const voiceSampleInitiallyDisabled = await elevenCard
  .getByRole('button', { name: 'Probar voz' })
  .isDisabled();
const piperSampleEnabled = await piperCard
  .getByRole('button', { name: 'Probar español' })
  .isEnabled();
const pollinationsSampleInitiallyDisabled = await pollinationsCard
  .getByRole('button', { name: 'Generar imagen de prueba' })
  .isDisabled();
const cloudflareSampleInitiallyDisabled = await cloudflareCard
  .getByRole('button', { name: 'Generar imagen de prueba' })
  .isDisabled();
const freeVoiceCount = await elevenCard.locator('table').first().locator('tbody tr').count();
const spanishVoiceCount = await elevenCard.locator('table').nth(1).locator('tbody tr').count();
const defaultVoice = await elevenCard.getByLabel('ElevenLabs voice ID').inputValue();

await elevenCard.getByLabel('ElevenLabs API key').fill('test-key-not-real');
await elevenCard.getByLabel('ElevenLabs voice ID').fill('test-voice-not-real');
await elevenCard.getByRole('button', { name: 'Guardar configuración' }).click();
await page.waitForTimeout(500);

await geminiCard.getByLabel('Gemini API key').fill('test-gemini-key');
await geminiCard.getByRole('button', { name: 'Guardar configuración' }).click();
await page.waitForTimeout(500);

await pixelLabCard.getByLabel('PixelLab token').fill('test-pixellab-token');
await pixelLabCard.getByRole('button', { name: 'Guardar configuración' }).click();
await page.waitForTimeout(500);

await scenarioCard.getByLabel('Scenario API key').fill('test-scenario-key');
await scenarioCard.getByLabel('Scenario secret').fill('test-scenario-secret');
await scenarioCard.getByRole('button', { name: 'Guardar configuración' }).click();
await page.waitForTimeout(500);

await pollinationsCard.getByLabel('Pollinations API key').fill('test-pollinations-key');
await pollinationsCard.getByRole('button', { name: 'Guardar configuración' }).click();
await page.waitForTimeout(700);

await cloudflareCard
  .getByLabel('Cloudflare Worker URL')
  .fill('https://example.workers.dev');
await cloudflareCard.getByRole('button', { name: 'Guardar configuración' }).click();
await page.waitForTimeout(500);

const elevenLabsStatus = await statusTag('ElevenLabs');
const geminiStatus = await statusTag('Google Gemini');
const pixelLabStatus = await statusTag('PixelLab');
const scenarioStatus = await statusTag('Scenario');
const pollinationsStatus = await statusTag('Pollinations');
const cloudflareStatus = await statusTag('Cloudflare Workers AI');

const testButtons = {
  voice: await elevenCard.getByRole('button', { name: 'Probar voz' }).isEnabled(),
  piper: await piperCard.getByRole('button', { name: 'Probar español' }).isEnabled(),
  gemini: await geminiCard.getByRole('button', { name: 'Generar imagen de prueba' }).isEnabled(),
  pixelLab: await pixelLabCard.getByRole('button', { name: 'Generar sprite de prueba' }).isEnabled(),
  pollinations: await pollinationsCard
    .getByRole('button', { name: 'Generar imagen de prueba' })
    .isEnabled(),
  scenario: await scenarioCard.getByRole('button', { name: 'Generar imagen de prueba' }).isEnabled(),
  cloudflare: await cloudflareCard
    .getByRole('button', { name: 'Generar imagen de prueba' })
    .isEnabled(),
};
await page.screenshot({ path: `${ARTIFACTS}/03-providers-saved.png` });

const stored = await page.evaluate(() => {
  const raw = localStorage.getItem('aventura.asset-factory.providers.v1');
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return {
      elevenlabs: parsed?.elevenlabs?.apiKey?.length > 0,
      gemini: parsed?.gemini?.apiKey?.length > 0,
      pixellab: parsed?.pixellab?.apiToken?.length > 0,
      scenario:
        parsed?.scenario?.apiKey?.length > 0 && parsed?.scenario?.apiSecret?.length > 0,
      pollinations: parsed?.pollinations?.apiKey?.length > 0,
      cloudflare: parsed?.cloudflare?.proxyUrl?.length > 0,
    };
  } catch {
    return null;
  }
});

await page.locator('.nav-item', { hasText: 'Catálogo' }).click();
await page.waitForTimeout(500);
const ceciCardCount = await page.locator('.asset-card', { hasText: 'Directora Ceci · saludo' }).count();
const ceciEvaluationCardCount = await page
  .locator('.asset-card', { hasText: 'Directora Ceci · prueba divertida' })
  .count();
const questionCardCount = await page.locator('.asset-card', { hasText: 'Pregunta · letra A' }).count();
await page.locator('.asset-card', { hasText: 'Pregunta · letra A' }).first().click();
await page.waitForTimeout(400);
const letterACardText = await page.locator('.drawer').innerText().catch(() => '');
await page.keyboard.press('Escape');
await page.waitForTimeout(300);
await page.locator('.asset-card', { hasText: 'Maestra Vale · saludo' }).first().click();
await page.waitForTimeout(500);
const selectedProvider = await page
  .locator('.drawer label:has-text("Proveedor") select')
  .inputValue();
const voiceProviderOptions = await page
  .locator('.drawer label:has-text("Proveedor") select option')
  .allTextContents();
await page.screenshot({ path: `${ARTIFACTS}/04-catalog-voice.png` });

await page
  .locator('.drawer')
  .getByRole('button', { name: /Revisar y generar|Regenerar nueva versión/ })
  .first()
  .click();
await page.waitForTimeout(400);
const confirmVisible = await page.locator('.confirm-box').isVisible();
const confirmText = await page.locator('.confirm-box').innerText().catch(() => '');
await page.screenshot({ path: `${ARTIFACTS}/05-confirm.png` });
await page.getByRole('button', { name: 'Cancelar' }).click();
await page.keyboard.press('Escape');

await page.locator('.asset-card', { hasText: 'Interior del salón' }).first().click();
await page.waitForTimeout(500);
const imageProviderOptions = await page
  .locator('.drawer label:has-text("Proveedor") select option')
  .allTextContents();
await page.keyboard.press('Escape');

await page.locator('.nav-item', { hasText: 'Proveedores' }).click();
await page.waitForTimeout(400);
await elevenCard.getByRole('button', { name: 'Borrar clave' }).click();
await geminiCard.getByRole('button', { name: 'Borrar clave' }).click();
await pixelLabCard.getByRole('button', { name: 'Borrar token' }).click();
await scenarioCard.getByRole('button', { name: 'Borrar credenciales' }).click();
await pollinationsCard.getByRole('button', { name: 'Borrar clave' }).click();
await cloudflareCard.getByRole('button', { name: 'Borrar configuración' }).click();
await page.waitForTimeout(700);
const clearedStored = await page.evaluate(() => {
  const raw = localStorage.getItem('aventura.asset-factory.providers.v1');
  if (!raw) return true;
  try {
    const parsed = JSON.parse(raw);
    return (
      !parsed?.elevenlabs?.apiKey &&
      !parsed?.gemini?.apiKey &&
      !parsed?.pixellab?.apiToken &&
      !parsed?.scenario?.apiKey &&
      !parsed?.scenario?.apiSecret &&
      !parsed?.pollinations?.apiKey &&
      !parsed?.cloudflare?.proxyUrl
    );
  } catch {
    return true;
  }
});
const elevenLabsAfterClear = await statusTag('ElevenLabs');
const geminiAfterClear = await statusTag('Google Gemini');
const pollinationsAfterClear = await statusTag('Pollinations');
const cloudflareAfterClear = await statusTag('Cloudflare Workers AI');
await page.screenshot({ path: `${ARTIFACTS}/06-providers-cleared.png` });

await page.locator('.nav-item', { hasText: 'Catálogo' }).click();
await page.waitForTimeout(400);
const seedBeforeDelete = await page
  .locator('.asset-card', { hasText: 'Pregunta · letra A' })
  .count();
await page.locator('.asset-card', { hasText: 'Pregunta · letra A' }).first().click();
await page.waitForTimeout(300);
page.once('dialog', (dialog) => void dialog.accept());
await page.locator('.drawer').getByRole('button', { name: 'Eliminar del catálogo' }).click();
await page.waitForTimeout(700);
const seedAfterDelete = await page
  .locator('.asset-card', { hasText: 'Pregunta · letra A' })
  .count();

await page.reload({ waitUntil: 'networkidle' });
await page.waitForSelector('.sidebar');
await page.locator('.nav-item', { hasText: 'Catálogo' }).click();
await page.waitForTimeout(400);
const seedAfterReload = await page
  .locator('.asset-card', { hasText: 'Pregunta · letra A' })
  .count();

await page.locator('.nav-item', { hasText: 'Resumen' }).click();
await page.waitForTimeout(300);
page.once('dialog', (dialog) => void dialog.accept());
await page.getByRole('button', { name: 'Restaurar catálogo' }).click();
await page.waitForTimeout(900);
await page.locator('.nav-item', { hasText: 'Catálogo' }).click();
await page.waitForTimeout(400);
const seedRestored = await page
  .locator('.asset-card', { hasText: 'Pregunta · letra A' })
  .count();
await page.screenshot({ path: `${ARTIFACTS}/07-catalog-after-delete.png` });

await page.evaluate(
  () =>
    new Promise((resolve, reject) => {
      const req = indexedDB.open('aventura-asset-factory');
      req.onsuccess = () => {
        const database = req.result;
        const tx = database.transaction('assets', 'readwrite');
        const store = tx.objectStore('assets');
        const get = store.get('voz-vale-saludo');
        get.onsuccess = () => {
          store.put({ ...get.result, state: 'publicado', updatedAt: new Date().toISOString() });
        };
        tx.oncomplete = () => {
          database.close();
          resolve(true);
        };
        tx.onerror = () => reject(tx.error);
      };
      req.onerror = () => reject(req.error);
    }),
);
await page.reload({ waitUntil: 'networkidle' });
await page.waitForSelector('.sidebar');
await page.locator('.nav-item', { hasText: 'Catálogo' }).click();
await page.waitForTimeout(400);
await page.locator('.asset-card', { hasText: 'Maestra Vale · saludo' }).first().click();
await page.waitForTimeout(300);
const publishedBadge = await page.locator('.drawer .badge-row').innerText();
const valeCard = page.locator('.drawer');
await valeCard
  .locator('label:has-text("Proveedor") select')
  .selectOption({ label: 'Sintetizador local (sin costo)' });
await valeCard
  .getByRole('button', { name: /Revisar y generar|Regenerar nueva versión/ })
  .first()
  .click();
await page.waitForTimeout(300);
await valeCard.getByRole('button', { name: 'Confirmar generación' }).click();
const regeneratedBadge = await page
  .locator('.drawer .badge-row')
  .filter({ hasText: 'Generado' })
  .innerText({ timeout: 20000 })
  .catch(() => 'no actualizó');
const regeneratedNotice = await page.locator('.notice').innerText().catch(() => '');
await page.screenshot({ path: `${ARTIFACTS}/08-published-regenerated.png` });

page.once('dialog', (dialog) => void dialog.accept());
await page.locator('.drawer').getByRole('button', { name: 'Eliminar del catálogo' }).click();
await page.waitForTimeout(700);
const valeAfterDelete = await page
  .locator('.asset-card', { hasText: 'Maestra Vale · saludo' })
  .count();
await page.reload({ waitUntil: 'networkidle' });
await page.waitForSelector('.sidebar');
await page.locator('.nav-item', { hasText: 'Catálogo' }).click();
await page.waitForTimeout(400);
const valeAfterDeleteReload = await page
  .locator('.asset-card', { hasText: 'Maestra Vale · saludo' })
  .count();

const summary = {
  title: await page.title(),
  elevenLabsEmpty,
  geminiEmpty,
  pixelLabEmpty,
  scenarioEmpty,
  piperFree,
  pollinationsEmpty,
  cloudflareEmpty,
  voiceSampleInitiallyDisabled,
  piperSampleEnabled,
  pollinationsSampleInitiallyDisabled,
  cloudflareSampleInitiallyDisabled,
  freeVoiceCount,
  spanishVoiceCount,
  defaultVoice,
  elevenLabsStatus,
  geminiStatus,
  pixelLabStatus,
  scenarioStatus,
  pollinationsStatus,
  cloudflareStatus,
  testButtons,
  stored,
  ceciCardCount,
  ceciEvaluationCardCount,
  questionCardCount,
  letterACardText,
  seedBeforeDelete,
  seedAfterDelete,
  seedAfterReload,
  seedRestored,
  publishedBadge,
  regeneratedBadge,
  regeneratedNotice,
  valeAfterDelete,
  valeAfterDeleteReload,
  selectedProvider,
  voiceProviderOptions,
  imageProviderOptions,
  confirmVisible,
  confirmMentionsVoice: confirmText.includes('ElevenLabs'),
  clearedStored,
  elevenLabsAfterClear,
  geminiAfterClear,
  pollinationsAfterClear,
  cloudflareAfterClear,
  problems,
};

console.log(JSON.stringify(summary, null, 2));
await browser.close();

const failures = [...problems];
if (summary.title !== 'Asset Factory · Aventura Modelo') failures.push(`unexpected title: ${summary.title}`);
if (summary.elevenLabsEmpty !== 'Sin configurar') failures.push('ElevenLabs started configured');
if (summary.geminiEmpty !== 'Sin configurar') failures.push('Gemini started configured');
if (summary.pixelLabEmpty !== 'Sin configurar') failures.push('PixelLab started configured');
if (summary.scenarioEmpty !== 'Sin configurar') failures.push('Scenario started configured');
if (summary.piperFree !== 'Disponible') failures.push('Piper local was not available for free');
if (summary.pollinationsEmpty !== 'Sin configurar') failures.push('Pollinations started configured');
if (!summary.voiceSampleInitiallyDisabled) failures.push('voice sample was enabled without a key');
if (!summary.piperSampleEnabled) failures.push('Piper sample was disabled without credentials');
if (!summary.pollinationsSampleInitiallyDisabled) {
  failures.push('Pollinations sample was enabled without a key');
}
if (summary.cloudflareEmpty !== 'Sin configurar') failures.push('Cloudflare started configured');
if (!summary.cloudflareSampleInitiallyDisabled) {
  failures.push('Cloudflare sample was enabled without a Worker URL');
}
if (summary.freeVoiceCount !== 10) failures.push(`expected 10 free voices, got ${summary.freeVoiceCount}`);
if (summary.spanishVoiceCount !== 13) {
  failures.push(`expected 13 Spanish voices, got ${summary.spanishVoiceCount}`);
}
if (summary.defaultVoice !== 'EXAVITQu4vr4xnSDxMaL') failures.push(`unexpected default voice ${summary.defaultVoice}`);
if (summary.elevenLabsStatus !== 'Disponible') failures.push('ElevenLabs did not become available');
if (summary.geminiStatus !== 'Disponible') failures.push('Gemini did not become available');
if (summary.pixelLabStatus !== 'Disponible') failures.push('PixelLab did not become available');
if (summary.scenarioStatus !== 'Disponible') failures.push('Scenario did not become available');
if (summary.pollinationsStatus !== 'Disponible') failures.push('Pollinations did not become available');
if (summary.cloudflareStatus !== 'Disponible') failures.push('Cloudflare did not become available');
if (!Object.values(summary.testButtons).every(Boolean)) failures.push('a provider test button stayed disabled');
if (!summary.stored?.elevenlabs) failures.push('ElevenLabs key was not stored locally');
if (!summary.stored?.gemini) failures.push('Gemini key was not stored locally');
if (!summary.stored?.pixellab) failures.push('PixelLab token was not stored locally');
if (!summary.stored?.scenario) failures.push('Scenario credentials were not stored locally');
if (!summary.stored?.pollinations) failures.push('Pollinations key was not stored locally');
if (!summary.stored?.cloudflare) failures.push('Cloudflare Worker URL was not stored locally');
if (summary.ceciCardCount < 1) failures.push('factory has no Directora Ceci greeting seed');
if (summary.ceciEvaluationCardCount < 1) failures.push('factory has no Ceci evaluation seed');
if (summary.questionCardCount < 1) failures.push('factory has no question speech seeds');
if (!summary.letterACardText.includes('Encuentra la letra A')) {
  failures.push('letter A question seed does not carry its spoken text');
}
if (summary.seedBeforeDelete < 1) failures.push('question seed was missing before deletion');
if (summary.seedAfterDelete !== 0) failures.push('question seed was not deleted');
if (summary.seedAfterReload !== 0) failures.push('deleted seed returned after reload');
if (summary.seedRestored < 1) failures.push('restored seed did not reappear');
if (!summary.publishedBadge.includes('Publicado')) {
  failures.push(`published seed badge was ${JSON.stringify(summary.publishedBadge)}`);
}
if (!summary.regeneratedBadge.includes('Generado')) {
  failures.push(`regenerated asset badge did not update without reload: ${summary.regeneratedBadge}`);
}
if (!summary.regeneratedNotice.includes('generación y validación completadas')) {
  failures.push(`regeneration notice missing: ${JSON.stringify(summary.regeneratedNotice)}`);
}
if (summary.valeAfterDelete !== 0) {
  failures.push('previously published asset was not deleted');
}
if (summary.valeAfterDeleteReload !== 0) {
  failures.push('deleted published asset returned after reload');
}
if (summary.selectedProvider !== 'elevenlabs') failures.push(`voice asset provider was ${summary.selectedProvider}`);
if (!summary.voiceProviderOptions.some((text) => text.includes('ElevenLabs'))) {
  failures.push('voice provider list does not include ElevenLabs');
}
if (!summary.voiceProviderOptions.some((text) => text.includes('Piper local'))) {
  failures.push('voice provider list does not include Piper local');
}
if (!summary.imageProviderOptions.some((text) => text.includes('Gemini'))) {
  failures.push('image provider list does not include Gemini');
}
if (!summary.imageProviderOptions.some((text) => text.includes('Pollinations'))) {
  failures.push('image provider list does not include Pollinations');
}
if (!summary.imageProviderOptions.some((text) => text.includes('PixelLab'))) {
  failures.push('image provider list does not include PixelLab');
}
if (!summary.imageProviderOptions.some((text) => text.includes('Scenario'))) {
  failures.push('image provider list does not include Scenario');
}
if (!summary.imageProviderOptions.some((text) => text.includes('Cloudflare'))) {
  failures.push('image provider list does not include Cloudflare');
}
if (!summary.confirmVisible) failures.push('generation confirm box did not appear');
if (!summary.confirmMentionsVoice) failures.push('confirm box did not mention ElevenLabs');
if (!summary.clearedStored) failures.push('credentials were not removed from localStorage');
if (summary.elevenLabsAfterClear !== 'Sin configurar') failures.push('ElevenLabs stayed available after clearing');
if (summary.geminiAfterClear !== 'Sin configurar') failures.push('Gemini stayed available after clearing');
if (summary.pollinationsAfterClear !== 'Sin configurar') {
  failures.push('Pollinations stayed available after clearing');
}
if (summary.cloudflareAfterClear !== 'Sin configurar') {
  failures.push('Cloudflare stayed available after clearing');
}

if (failures.length > 0) {
  console.error('\nFactory verification failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('\nFactory verification passed.');
}
