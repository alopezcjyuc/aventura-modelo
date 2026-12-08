import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import os from 'node:os';

const BASE_URL = (process.env.GAME_URL ?? 'http://127.0.0.1:5173/').replace(/\/?$/, '/');
const ARTIFACTS = process.env.ARTIFACTS_DIR ?? '.verify';
const GAME_URL = BASE_URL;
const PARENT_URL = new URL('parent.html', BASE_URL).toString();
const CHROME =
  process.env.CHROME_PATH ??
  (os.platform() === 'win32'
    ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
    : undefined);

await fs.mkdir(ARTIFACTS, { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-first-run', '--disable-gpu', '--mute-audio'],
});
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  locale: 'es-MX',
  acceptDownloads: true,
});
const problems = [];

function watch(page, label) {
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`${label} console: ${message.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`${label} pageerror: ${error.message}`));
}

const game = await context.newPage();
watch(game, 'game');
await game.addInitScript(() => {
  window.__aventuraAudio = { clips: [], speaks: 0 };
  const NativeAudio = window.Audio;
  function TrackedAudio(src) {
    const element = new NativeAudio(src);
    window.__aventuraAudio.clips.push(typeof src === 'string' ? src : '');
    return element;
  }
  TrackedAudio.prototype = NativeAudio.prototype;
  window.Audio = TrackedAudio;
  if (window.speechSynthesis) {
    const originalSpeak = window.speechSynthesis.speak.bind(window.speechSynthesis);
    window.speechSynthesis.speak = (utterance) => {
      window.__aventuraAudio.speaks += 1;
      return originalSpeak(utterance);
    };
  }
});
const gameCdp = await context.newCDPSession(game);

async function gameShot(name) {
  await game.screenshot({ path: `${ARTIFACTS}/${name}.png` });
}

async function clickScene(x, y, wait = 900) {
  const box = await game.locator('canvas').boundingBox();
  if (!box) throw new Error('Canvas not found');
  const px = box.x + (x * box.width) / 960;
  const py = box.y + (y * box.height) / 540;
  await gameCdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: px, y: py, button: 'none', buttons: 0 });
  await game.waitForTimeout(80);
  await gameCdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: px, y: py, button: 'left', buttons: 1, clickCount: 1 });
  await game.waitForTimeout(120);
  await gameCdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: px, y: py, button: 'left', buttons: 0, clickCount: 1 });
  await game.waitForTimeout(wait);
}

async function activeScenes() {
  const { result } = await gameCdp.send('Runtime.evaluate', {
    expression: `window.__aventuraGame ? window.__aventuraGame.scene.getScenes(true).map((s) => s.scene.key) : []`,
    returnByValue: true,
  });
  return result.value;
}

async function waitForScene(key, timeout = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if ((await activeScenes()).includes(key)) return true;
    await game.waitForTimeout(250);
  }
  return false;
}

async function waitForSceneText(text, timeout = 12000) {
  const start = Date.now();
  const needle = JSON.stringify(text);
  while (Date.now() - start < timeout) {
    const { result } = await gameCdp.send('Runtime.evaluate', {
      expression: `(() => {
        const g = window.__aventuraGame;
        const s = g && g.scene.getScene('Activity');
        if (!s || !s.children) return false;
        const scan = (list) => list.some((o) => (typeof o.text === 'string' && o.text.includes(${needle})) || (Array.isArray(o.list) && scan(o.list)));
        return scan(s.children.list);
      })()`,
      returnByValue: true,
    });
    if (result.value === true) return true;
    await game.waitForTimeout(250);
  }
  return false;
}

async function worldModal() {
  const { result } = await gameCdp.send('Runtime.evaluate', {
    expression: `(() => {
      const s = window.__aventuraGame && window.__aventuraGame.scene.getScene('World');
      if (!s || !s.modal) return null;
      return {
        open: !!s.modal.isOpen,
        title: s.modal.titleText ? s.modal.titleText.text : '',
        muted: s.settings ? !!s.settings.muted : null,
      };
    })()`,
    returnByValue: true,
  });
  return result.value;
}

await game.goto(GAME_URL, { waitUntil: 'networkidle' });
await game.waitForSelector('canvas');
await waitForScene('Title', 60000);
await gameShot('01-title');
console.log('after load:', await activeScenes());

await clickScene(480, 380, 300);
await waitForScene('Profiles');
await gameShot('02-profiles');
console.log('after play:', await activeScenes());

await clickScene(480, 450, 300);
await waitForScene('Customize');
await gameShot('03-customize');
console.log('after create:', await activeScenes());

await game.locator('#nickname-input').fill('Niña');
await clickScene(480, 505, 300);
await waitForScene('Activity');
await gameShot('04-evaluation');
console.log('after confirm:', await activeScenes());

// La evaluación mezcla preguntas con confirmación y de un solo toque. Se avanza
// según el estado real de la escena en lugar de suponer un ritmo fijo.
async function activityState() {
  const { result } = await gameCdp.send('Runtime.evaluate', {
    expression: `(() => {
      const s = window.__aventuraGame && window.__aventuraGame.scene.getScene('Activity');
      if (!s || !s.scene.isActive()) return null;
      return {
        index: s.index,
        total: s.questions ? s.questions.length : 0,
        answered: !!s.answered,
        selected: s.selectedOptionId ?? null,
        finished: !!s.sessionFinished,
      };
    })()`,
    returnByValue: true,
  });
  return result.value;
}

async function waitForActivity(predicate, timeout = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const current = await activityState();
    if (!current) return null;
    if (predicate(current)) return current;
    await game.waitForTimeout(200);
  }
  return activityState();
}

for (let step = 0; step < 40; step += 1) {
  const before = await activityState();
  if (!before || before.finished) break;
  if (!before.answered && !before.selected) {
    await clickScene(320, 372, 300);
    const picked = await activityState();
    if (picked && !picked.answered && !picked.selected) {
      await game.waitForTimeout(400);
      continue;
    }
  }
  const current = await activityState();
  if (!current || current.finished) break;
  if (current.selected) {
    await clickScene(480, 484, 300);
  }
  await waitForActivity((state) => state.finished || state.index > current.index, 9000);
}
await waitForSceneText('¡Ya te conozco un poco mejor!');
await gameShot('05-evaluation-results');
console.log('after answers:', await activeScenes());

await clickScene(480, 446, 2000);
await gameShot('06-world');
console.log('after results:', await activeScenes());

await game.keyboard.down('ArrowUp');
await game.waitForTimeout(700);
await game.keyboard.up('ArrowUp');
await game.keyboard.down('ArrowRight');
await game.waitForTimeout(700);
await game.keyboard.up('ArrowRight');
await gameShot('07-world-moved');

await clickScene(924, 48, 900);
const soundModal = await worldModal();
await gameShot('07b-world-sound');
await clickScene(924, 48, 900);

await clickScene(858, 48, 700);
const mapModal = await worldModal();
await gameShot('08-world-map');
await clickScene(480, 440, 600);

await clickScene(792, 48, 1100);
const journalModal = await worldModal();
await gameShot('09-world-journal');
await clickScene(480, 440, 600);

await clickScene(726, 48, 600);
const menuModal = await worldModal();
await gameShot('10-world-menu');
await clickScene(480, 432, 1600);
const editScenes = await activeScenes();
await gameShot('10b-customize-edit');
await clickScene(96, 46, 1600);
const afterEditScenes = await activeScenes();
console.log('after edit:', editScenes, '->', afterEditScenes);

await clickScene(726, 48, 600);
await clickScene(770, 432, 1800);
const afterMenuScenes = await activeScenes();
await gameShot('11-title-after-menu');
console.log('after menu:', afterMenuScenes);

await clickScene(480, 380, 1600);
await clickScene(572, 190, 1600);
const profileEditScenes = await activeScenes();
await gameShot('14-profile-edit');
await clickScene(96, 46, 1600);
const afterProfileEditScenes = await activeScenes();
console.log('profile edit:', profileEditScenes, '->', afterProfileEditScenes);

const parent = await context.newPage();
watch(parent, 'parent');
await parent.goto(PARENT_URL, { waitUntil: 'networkidle' });
await parent.waitForTimeout(500);
await parent.screenshot({ path: `${ARTIFACTS}/08-parent-setup.png` });

const setupInputs = parent.locator('.pin-form input');
await setupInputs.nth(0).fill('1234');
await setupInputs.nth(1).fill('1234');
await parent.getByRole('button', { name: 'Crear PIN y entrar' }).click();
await parent.waitForTimeout(1500);
await parent.screenshot({ path: `${ARTIFACTS}/09-parent-players.png` });

await parent.getByRole('button', { name: 'Progreso', exact: true }).click();
await parent.waitForTimeout(700);
const parentIcons = await parent.evaluate(() => {
  const nodes = [...document.querySelectorAll('.icon-svg')];
  return { total: nodes.length, loaded: nodes.filter((node) => node.complete && node.naturalWidth > 0).length };
});
await parent.screenshot({ path: `${ARTIFACTS}/10-parent-progress.png` });

await parent.getByRole('button', { name: 'Actividad', exact: true }).click();
await parent.waitForTimeout(700);
await parent.screenshot({ path: `${ARTIFACTS}/11-parent-activity.png` });

await parent.getByRole('button', { name: 'Ajustes', exact: true }).click();
await parent.waitForTimeout(500);
await parent.screenshot({ path: `${ARTIFACTS}/12-parent-settings.png` });

const downloadPromise = parent.waitForEvent('download', { timeout: 10000 });
await parent.getByRole('button', { name: 'Exportar respaldo' }).click();
const download = await downloadPromise;
await download.saveAs(`${ARTIFACTS}/backup.json`);

await parent.locator('input[type=file]').setInputFiles(`${ARTIFACTS}/backup.json`);
await parent.waitForTimeout(500);
await parent.getByRole('button', { name: 'Restaurar respaldo', exact: true }).last().click();
await parent.waitForTimeout(1500);
const restoreNotice = await parent.locator('.notice').innerText().catch(() => '');

const pinInputs = parent.locator('.pin-change-form input');
await pinInputs.nth(0).fill('1234');
await pinInputs.nth(1).fill('5678');
await pinInputs.nth(2).fill('5678');
await parent.getByRole('button', { name: 'Cambiar PIN' }).click();
await parent.waitForTimeout(1200);
const pinNotice = await parent.locator('.form-note').innerText().catch(() => '');

await parent.getByRole('button', { name: 'Bloquear' }).click();
await parent.waitForTimeout(400);
await parent.locator('.pin-form input').fill('5678');
await parent.getByRole('button', { name: 'Entrar al panel' }).click();
await parent.waitForTimeout(1200);
const unlockedHeading = await parent.locator('.panel-intro h2').innerText().catch(() => '');
await parent.screenshot({ path: `${ARTIFACTS}/13-parent-relocked.png` });

// Regresión: doble toque no confirma y la pista elimina una opción incorrecta.
await game.evaluate(() => {
  window.__aventuraGame.scene.start('Activity', {
    mode: 'practice',
    activityIds: ['mate-conteo'],
  });
});
await game.waitForTimeout(1200);
await clickScene(480, 314, 1600);
const firstOption = await game.evaluate(() => {
  const scene = window.__aventuraGame.scene.getScene('Activity');
  const card = scene.optionCards[0];
  return { x: card.container.x, y: card.container.y };
});
await clickScene(firstOption.x, firstOption.y, 60);
await clickScene(firstOption.x, firstOption.y, 900);
const activityDoubleTap = await game.evaluate(() => {
  const scene = window.__aventuraGame.scene.getScene('Activity');
  return { answered: scene.answered, selected: scene.selectedOptionId };
});
await clickScene(764, 40, 900);
const activityHint = await game.evaluate(() => {
  const scene = window.__aventuraGame.scene.getScene('Activity');
  const question = scene.questions[scene.index];
  const eliminated = scene.eliminatedOptionId;
  return {
    answered: scene.answered,
    eliminated,
    isCorrectOption: question ? eliminated === question.correctOptionId : null,
    dimmed: scene.optionCards.filter((card) => card.container.alpha < 1).length,
  };
});
await gameShot('15-activity-hint');

const audioEvents = await game.evaluate(() => window.__aventuraAudio ?? null);

const summary = {
  title: await game.title(),
  audioEvents,
  parentTitle: await parent.title(),
  canvas: await game.locator('canvas').count(),
  soundModal,
  mapModal,
  journalModal,
  menuModal,
  editScenes,
  afterEditScenes,
  afterMenuScenes,
  profileEditScenes,
  afterProfileEditScenes,
  activityDoubleTap,
  activityHint,
  restoreNotice,
  pinNotice,
  unlockedHeading,
  backupBytes: (await fs.stat(`${ARTIFACTS}/backup.json`)).size,
  parentIcons,
  problems,
};

console.log(JSON.stringify(summary, null, 2));
await browser.close();

const failures = [...problems];
if (summary.title !== 'Aventura Modelo') failures.push(`unexpected game title: ${summary.title}`);
if (!summary.parentTitle.startsWith('Panel de adultos')) failures.push(`unexpected parent title: ${summary.parentTitle}`);
if (summary.canvas !== 1) failures.push(`expected 1 canvas, found ${summary.canvas}`);
if (
  !summary.audioEvents?.clips?.some(
    (src) => src.startsWith('data:audio/') || src.includes('assets/audio/'),
  )
) {
  failures.push('game did not attempt to play manifest audio');
}
// La voz del navegador está permitida como respaldo temporal cuando no hay
// clip grabado; se comprueba por separado en verify-audio-fallback.mjs.
console.log(`voces del navegador usadas en el recorrido: ${summary.audioEvents?.speaks ?? 0}`);
if (!summary.restoreNotice.includes('Respaldo restaurado')) failures.push('backup restore did not report success');
if (!summary.pinNotice.includes('PIN actualizado')) failures.push('PIN change did not report success');
if (summary.unlockedHeading !== 'Hola, familia') failures.push('panel did not unlock with the new PIN');
if (summary.backupBytes < 1000) failures.push('backup file looks empty');
if (summary.parentIcons.total === 0 || summary.parentIcons.loaded !== summary.parentIcons.total) {
  failures.push(`parent SVG icons not loaded: ${JSON.stringify(summary.parentIcons)}`);
}
if (!summary.soundModal?.muted) failures.push('sound button did not toggle mute');
if (!summary.mapModal?.open || summary.mapModal.title !== 'Mapa de la escuela') failures.push('map button did not open the map');
if (!summary.journalModal?.open || summary.journalModal.title !== 'Mi diario de aventuras') failures.push('journal button did not open the journal');
if (!summary.menuModal?.open || summary.menuModal.title !== 'Menú') failures.push('home button did not open the menu');
if (!summary.editScenes?.includes('Customize')) failures.push('menu edit action did not open the customizer');
if (!summary.afterEditScenes?.includes('World')) failures.push('customizer back did not return to the world');
if (!summary.afterMenuScenes?.includes('Title')) failures.push('menu did not return to the title scene');
if (!summary.profileEditScenes?.includes('Customize')) failures.push('profile card edit did not open the customizer');
if (!summary.afterProfileEditScenes?.includes('Profiles')) failures.push('profile edit back did not return to profile list');
if (summary.activityDoubleTap?.answered !== false) failures.push('double tap confirmed the answer');
if (!summary.activityHint?.eliminated) failures.push('hint did not eliminate an option');
if (summary.activityHint?.isCorrectOption !== false) failures.push('hint eliminated the correct option');
if (summary.activityHint?.dimmed !== 1) failures.push(`hint dimmed ${summary.activityHint?.dimmed} options instead of 1`);

if (failures.length > 0) {
  console.error('\nVerification failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('\nVerification passed.');
}
