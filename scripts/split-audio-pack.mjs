// Saca los audios del manifest y los deja como archivos sueltos.
// El JSON queda ligero (arranque rápido) y los WAV se cachean aparte para offline.
// Uso: node scripts/split-audio-pack.mjs
import fs from 'node:fs';
import path from 'node:path';

const MANIFEST = process.env.PACK ?? 'apps/game/public/assets/manifest.json';
const PUBLIC = path.resolve('apps/game/public');

function checksum(value) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
let moved = 0;
let bytes = 0;
const touched = [];

for (const entry of manifest.entries) {
  if (!entry.file?.startsWith('data:audio/')) continue;
  const target = entry.gameLocation;
  if (!target?.startsWith('assets/')) continue;
  const buffer = Buffer.from(entry.file.slice(entry.file.indexOf(',') + 1), 'base64');
  const destination = path.join(PUBLIC, target);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, buffer);
  bytes += buffer.length;
  moved += 1;
  entry.file = target;
  entry.checksum = checksum(target);
  touched.push(`${target} (${Math.round(buffer.length / 1024)} KB)`);
}

manifest.generatedAt = new Date().toISOString();
fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);

console.log(
  JSON.stringify(
    {
      audiosMovidos: moved,
      pesoAudioMB: Number((bytes / 1024 / 1024).toFixed(2)),
      manifestKB: Math.round(fs.statSync(MANIFEST).size / 1024),
      ejemplos: touched.slice(0, 5),
    },
    null,
    2,
  ),
);