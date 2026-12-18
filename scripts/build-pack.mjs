// Construye (o audita con --check) los packs descargables.
// Fuente:  packs-src/<id>/pack.json (+ files/ opcional)
// Destino: apps/game/public/packs/<id>/pack.json
// Uso: node scripts/build-pack.mjs [--check]
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const SOURCE_DIR = path.resolve('packs-src');
const PUBLIC_DIR = path.resolve('apps/game/public/packs');
const BUDGET_BYTES = 3.5 * 1024 * 1024;
const CHECK = process.argv.includes('--check');
const AUDIO_EXTENSIONS = new Set(['.mp3', '.wav', '.ogg', '.m4a', '.webm']);
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function walk(dir, prefix = '') {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(absolute, relative);
    return [relative];
  });
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function buildManifest(id, source) {
  if (!ID_PATTERN.test(id)) throw new Error(`Id de pack inválido: ${id}`);
  if (source.id !== id) {
    throw new Error(`El id de ${id}/pack.json (${source.id}) no coincide con su carpeta.`);
  }

  const filesDir = path.join(SOURCE_DIR, id, 'files');
  const files = fs.existsSync(filesDir) ? walk(filesDir).sort() : [];
  const fileEntries = files.map((relative) => {
    const bytes = fs.readFileSync(path.join(filesDir, relative));
    return { relative, bytes, size: bytes.length };
  });

  const content = source.content ?? {};
  const contentBytes = Buffer.from(JSON.stringify(content));
  const payloadBytes = fileEntries.reduce((sum, entry) => sum + entry.size, 0) + contentBytes.length;
  if (payloadBytes > BUDGET_BYTES) {
    throw new Error(
      `${id} pesa ${(payloadBytes / 1024).toFixed(1)} KB y supera el tope de ${BUDGET_BYTES / 1024} KB.`,
    );
  }

  const fingerprint = sha256(
    Buffer.from(
      JSON.stringify({
        version: source.version,
        content,
        files: fileEntries.map((entry) => [entry.relative, sha256(entry.bytes)]),
      }),
    ),
  );

  const assets = fileEntries
    .map((entry) => entry.relative)
    .filter((relative) => !AUDIO_EXTENSIONS.has(path.extname(relative).toLowerCase()));
  const audio = fileEntries
    .map((entry) => entry.relative)
    .filter((relative) => AUDIO_EXTENSIONS.has(path.extname(relative).toLowerCase()));

  const manifest = {
    id,
    name: String(source.name),
    version: String(source.version),
    bytes: payloadBytes,
    hash: fingerprint,
    games: Array.isArray(source.games) ? source.games.map(String) : [],
    assets,
    audio,
    licenses: Array.isArray(source.licenses) ? source.licenses.map(String) : [],
    ...(Object.keys(content).length > 0 ? { content } : {}),
  };

  return { manifest, fileEntries, filesDir };
}

function render(manifest) {
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

if (!fs.existsSync(SOURCE_DIR)) {
  console.error('No existe packs-src/.');
  process.exit(1);
}

const ids = fs
  .readdirSync(SOURCE_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

if (ids.length === 0) console.error('packs-src/ no tiene packs.');

let stale = 0;
const summary = [];

for (const id of ids) {
  const source = JSON.parse(fs.readFileSync(path.join(SOURCE_DIR, id, 'pack.json'), 'utf8'));
  const { manifest, fileEntries, filesDir } = buildManifest(id, source);
  const manifestText = render(manifest);
  const targetDir = path.join(PUBLIC_DIR, id);
  const targetManifest = path.join(targetDir, 'pack.json');

  if (CHECK) {
    const current = fs.existsSync(targetManifest)
      ? fs.readFileSync(targetManifest, 'utf8').replace(/\r\n/g, '\n')
      : null;
    if (current !== manifestText) {
      stale += 1;
      console.error(`Desactualizado: apps/game/public/packs/${id}/pack.json`);
    } else {
      summary.push({ id, version: manifest.version, kb: Number((manifest.bytes / 1024).toFixed(1)) });
    }
    continue;
  }

  fs.rmSync(targetDir, { recursive: true, force: true });
  fs.mkdirSync(targetDir, { recursive: true });
  for (const entry of fileEntries) {
    const destination = path.join(targetDir, entry.relative);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(path.join(filesDir, entry.relative), destination);
  }
  fs.writeFileSync(targetManifest, manifestText);
  summary.push({ id, version: manifest.version, kb: Number((manifest.bytes / 1024).toFixed(1)) });
}

if (CHECK) {
  if (stale > 0) {
    console.error('Ejecuta "pnpm packs:build" y vuelve a intentar.');
    process.exit(1);
  }
  console.log(JSON.stringify({ packs: summary, budgetKB: BUDGET_BYTES / 1024 }));
} else {
  console.log(JSON.stringify({ built: summary, budgetKB: BUDGET_BYTES / 1024 }));
}
