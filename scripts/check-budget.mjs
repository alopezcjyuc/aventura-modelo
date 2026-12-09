// Guardián del presupuesto: el paquete base no pasa de 24 MiB y cada pack de 3.5 MiB.
// Uso: pnpm build && pnpm verify:budget
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const DIST = path.join(ROOT, 'apps', 'game', 'dist');
const BASE_BUDGET = 24 * 1024 * 1024;
const PACK_BUDGET = 3.5 * 1024 * 1024;
const MIB = 1024 * 1024;

const CATEGORIES = [
  ['audio', 'assets/audio'],
  ['cuentos', 'assets/story'],
  ['fondos', 'assets/backgrounds'],
  ['personajes', 'assets/characters'],
  ['avatares', 'assets/avatars'],
];

function walk(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else if (entry.isFile()) files.push(full);
  }
  return files;
}

function categoryOf(relative) {
  const normalized = relative.split(path.sep).join('/');
  for (const [name, prefix] of CATEGORIES) {
    if (normalized.startsWith(`${prefix}/`)) return name;
  }
  return 'resto';
}

if (!fs.existsSync(DIST)) {
  console.error('No existe apps/game/dist. Ejecuta `pnpm build` antes de verificar el presupuesto.');
  process.exit(1);
}

const failures = [];
const categories = { resto: 0 };
for (const [name] of CATEGORIES) categories[name] = 0;
let baseBytes = 0;

const packsDir = path.join(DIST, 'packs');
const packs = [];
for (const file of walk(DIST)) {
  const relative = path.relative(DIST, file);
  const first = relative.split(path.sep)[0];
  const size = fs.statSync(file).size;
  if (first === 'packs') continue;
  baseBytes += size;
  categories[categoryOf(relative)] += size;
}

if (fs.existsSync(packsDir)) {
  for (const entry of fs.readdirSync(packsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = path.join(packsDir, entry.name);
    const bytes = walk(full).reduce((sum, file) => sum + fs.statSync(file).size, 0);
    packs.push({ id: entry.name, bytes, kb: Number((bytes / 1024).toFixed(1)) });
  }
}
packs.sort((a, b) => a.id.localeCompare(b.id));

// Regresión: los packs se descargan bajo demanda y nunca entran al precache.
const offlineManifest = path.join(DIST, 'offline-manifest.json');
if (!fs.existsSync(offlineManifest)) {
  failures.push('Falta offline-manifest.json en dist (¿se saltó el build de la app?).');
} else {
  const files = JSON.parse(fs.readFileSync(offlineManifest, 'utf8'));
  const leaked = files.filter((file) => file === 'packs' || file.startsWith('packs/'));
  if (leaked.length > 0) {
    failures.push(`offline-manifest.json precarga packs: ${leaked.slice(0, 5).join(', ')}`);
  }
}

if (baseBytes > BASE_BUDGET) {
  failures.push(
    `El paquete base pesa ${(baseBytes / MIB).toFixed(2)} MiB y supera el tope de ${BASE_BUDGET / MIB} MiB.`,
  );
}
for (const pack of packs) {
  if (pack.bytes > PACK_BUDGET) {
    failures.push(
      `El pack ${pack.id} pesa ${pack.kb} KB y supera el tope de ${PACK_BUDGET / 1024} KB.`,
    );
  }
}

const summary = {
  base: {
    bytes: baseBytes,
    mib: Number((baseBytes / MIB).toFixed(2)),
    budgetMiB: BASE_BUDGET / MIB,
    headroomMiB: Number(((BASE_BUDGET - baseBytes) / MIB).toFixed(2)),
    categories: Object.fromEntries(
      Object.entries(categories).map(([name, bytes]) => [name, Number((bytes / MIB).toFixed(2))]),
    ),
  },
  packs: packs.map(({ id, kb }) => ({ id, kb })),
  packBudgetKB: PACK_BUDGET / 1024,
  failures,
};

console.log(JSON.stringify(summary, null, 2));

if (failures.length > 0) {
  console.error('\nPresupuesto excedido:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log(`\nPresupuesto correcto: base ${summary.base.mib} MiB de ${summary.base.budgetMiB} MiB.`);
