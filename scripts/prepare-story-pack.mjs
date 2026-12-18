// Prepara el pack descargable `cuentos`: re-codifica las 55 escenas WebP a
// 768 px de ancho y calidad 70 para que el pack quepa bajo 3.5 MiB, las copia a
// packs-src/cuentos/files/story y retira los originales del paquete base.
//
// Uso: node scripts/prepare-story-pack.mjs [--keep-base]
// Requiere ffmpeg con libwebp (FFMPEG_PATH o `ffmpeg` en PATH).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const FFMPEG = process.env.FFMPEG_PATH ?? 'ffmpeg';
const BASE_STORY = path.resolve('apps/game/public/assets/story');
const BACKUP = path.resolve('.art-source/story-originals');
const PACK_FILES = path.resolve('packs-src/cuentos/files/story');
const TARGET_BYTES = 3.3 * 1024 * 1024;
const KEEP_BASE = process.argv.includes('--keep-base');

const sourceDir = fs.existsSync(BASE_STORY)
  ? BASE_STORY
  : BACKUP;
if (!fs.existsSync(sourceDir)) {
  console.error('No hay escenas de cuentos en apps/game/public/assets/story ni en .art-source/story-originals.');
  process.exit(1);
}

const originals = fs
  .readdirSync(sourceDir)
  .filter((file) => file.toLowerCase().endsWith('.webp'))
  .sort();
if (originals.length === 0) {
  console.error('No se encontraron escenas .webp.');
  process.exit(1);
}

fs.mkdirSync(BACKUP, { recursive: true });
fs.mkdirSync(PACK_FILES, { recursive: true });
for (const file of originals) {
  const backupPath = path.join(BACKUP, file);
  if (sourceDir === BASE_STORY && !fs.existsSync(backupPath)) {
    fs.copyFileSync(path.join(sourceDir, file), backupPath);
  }
}

let total = 0;
for (const file of originals) {
  const input = path.join(BACKUP, file);
  const output = path.join(PACK_FILES, file);
  execFileSync(
    FFMPEG,
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-i',
      input,
      '-vf',
      'scale=768:-2',
      '-c:v',
      'libwebp',
      '-quality',
      '70',
      '-compression_level',
      '6',
      '-preset',
      'picture',
      output,
    ],
    { stdio: 'inherit' },
  );
  total += fs.statSync(output).size;
}

if (total > TARGET_BYTES) {
  console.error(
    `El pack de cuentos pesa ${(total / 1024 / 1024).toFixed(2)} MiB y supera el objetivo de 3.3 MiB.`,
  );
  process.exit(1);
}

if (!KEEP_BASE && sourceDir === BASE_STORY) {
  fs.rmSync(BASE_STORY, { recursive: true, force: true });
}

console.log(
  JSON.stringify(
    {
      escenas: originals.length,
      packMB: Number((total / 1024 / 1024).toFixed(2)),
      packKB: Number((total / 1024).toFixed(0)),
      destino: 'packs-src/cuentos/files/story',
      originales: '.art-source/story-originals',
      baseLimpiada: !KEEP_BASE && sourceDir === BASE_STORY,
    },
    null,
    2,
  ),
);
