// Convierte los clips WAV del paquete base a Opus dentro de WebM (mucho más ligero
// y con baja latencia de decodificación) y actualiza assets/manifest.json.
// Respalda los WAV originales en .art-source/audio-wav (ignorado por git).
//
// Uso: node scripts/convert-audio-to-opus.mjs [--remove-wav]
// Requiere ffmpeg con libopus (FFMPEG_PATH o `ffmpeg` en PATH).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const FFMPEG = process.env.FFMPEG_PATH ?? 'ffmpeg';
const AUDIO_DIR = path.resolve('apps/game/public/assets/audio');
const BACKUP_DIR = path.resolve('.art-source/audio-wav');
const MANIFEST_PATH = path.resolve('apps/game/public/assets/manifest.json');
const REMOVE_WAV = process.argv.includes('--remove-wav');

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (entry.isFile()) files.push(full);
  }
  return files;
}

function profileFor(file) {
  const rel = path.relative(AUDIO_DIR, file).split(path.sep).join('/');
  if (rel.startsWith('music/') || rel.startsWith('ambience/')) {
    return { bitrate: '64k', application: 'audio' };
  }
  if (rel.startsWith('sfx/')) {
    return { bitrate: '48k', application: 'audio' };
  }
  return { bitrate: '32k', application: 'voip' };
}

if (!fs.existsSync(AUDIO_DIR)) {
  console.error('No existe apps/game/public/assets/audio');
  process.exit(1);
}

const wavFiles = walk(AUDIO_DIR).filter((file) => file.toLowerCase().endsWith('.wav'));
let beforeBytes = 0;
let afterBytes = 0;
let converted = 0;

for (const file of wavFiles) {
  const rel = path.relative(AUDIO_DIR, file);
  const output = file.replace(/\.wav$/i, '.webm');
  const { bitrate, application } = profileFor(file);
  const before = fs.statSync(file).size;
  execFileSync(
    FFMPEG,
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-i',
      file,
      '-vn',
      '-ac',
      '1',
      '-c:a',
      'libopus',
      '-b:a',
      bitrate,
      '-vbr',
      'on',
      '-compression_level',
      '10',
      '-application',
      application,
      '-map_metadata',
      '-1',
      output,
    ],
    { stdio: 'inherit' },
  );
  if (!fs.existsSync(output) || fs.statSync(output).size < 100) {
    throw new Error(`Fallo al convertir ${rel}`);
  }
  afterBytes += fs.statSync(output).size;
  beforeBytes += before;
  converted += 1;
  if (REMOVE_WAV) {
    const backup = path.join(BACKUP_DIR, rel);
    fs.mkdirSync(path.dirname(backup), { recursive: true });
    if (!fs.existsSync(backup)) fs.copyFileSync(file, backup);
    fs.rmSync(file);
  }
}

if (fs.existsSync(MANIFEST_PATH)) {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  let updated = 0;
  for (const entry of manifest.entries ?? []) {
    if (typeof entry.file !== 'string') continue;
    if (/^assets\/audio\/.+\.wav$/i.test(entry.file)) {
      const candidate = path.join(
        AUDIO_DIR,
        entry.file.replace(/^assets\/audio\//, '').replace(/\.wav$/i, '.webm'),
      );
      if (fs.existsSync(candidate)) {
        entry.file = entry.file.replace(/\.wav$/i, '.webm');
        updated += 1;
      }
    }
  }
  manifest.generatedAt = new Date().toISOString();
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`manifest: ${updated} referencias actualizadas a .webm`);
}

console.log(
  JSON.stringify(
    {
      convertidos: converted,
      antesMB: Number((beforeBytes / 1024 / 1024).toFixed(2)),
      despuesMB: Number((afterBytes / 1024 / 1024).toFixed(2)),
      ahorroMB: Number(((beforeBytes - afterBytes) / 1024 / 1024).toFixed(2)),
      respaldoWav: REMOVE_WAV ? '.art-source/audio-wav' : null,
    },
    null,
    2,
  ),
);
