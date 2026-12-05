// Une los recursos de imagen del paquete anterior con los audios recién generados.
// Uso: node scripts/merge-pack.mjs
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const TARGET = 'apps/game/public/assets/manifest.json';
const previous = JSON.parse(
  execFileSync('git', ['show', `HEAD:${TARGET}`], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  }),
);
const audioOnly = JSON.parse(fs.readFileSync(TARGET, 'utf8'));

const audioEntries = audioOnly.entries.filter((entry) => entry.media === 'audio');
const imageEntries = previous.entries.filter((entry) => entry.media !== 'audio');

const entries = [...imageEntries, ...audioEntries];
const manifest = {
  ...audioOnly,
  generatedAt: new Date().toISOString(),
  totals: { assets: entries.length },
  entries,
};
fs.writeFileSync(TARGET, `${JSON.stringify(manifest, null, 2)}\n`);

console.log(
  JSON.stringify(
    {
      imagenes: imageEntries.length,
      audios: audioEntries.length,
      total: entries.length,
      idsImagenes: imageEntries.map((entry) => entry.id),
    },
    null,
    2,
  ),
);