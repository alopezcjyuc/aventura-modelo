// Reduce a la mitad el peso de los WAV del paquete sin perder inteligibilidad:
// remuestrea de 22 050 Hz a 11 025 Hz (promedio de pares) y reconstruye el WAV.
// Uso: node scripts/optimize-audio-pack.mjs
import fs from 'node:fs';

const SOURCE = process.env.PACK_IN ?? '.verify-factory/manifest.json';
const TARGET = process.env.PACK_OUT ?? 'apps/game/public/assets/manifest.json';

function checksum(value) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

function parseWav(buffer) {
  if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WAVE') {
    return null;
  }
  let offset = 12;
  let format = null;
  let data = null;
  while (offset + 8 <= buffer.length) {
    const id = buffer.toString('ascii', offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const body = buffer.subarray(offset + 8, offset + 8 + size);
    if (id === 'fmt ') {
      format = {
        audioFormat: body.readUInt16LE(0),
        channels: body.readUInt16LE(2),
        sampleRate: body.readUInt32LE(4),
        bitsPerSample: body.readUInt16LE(14),
      };
    } else if (id === 'data') {
      data = body;
    }
    offset += 8 + size + (size % 2);
  }
  if (!format || !data) return null;
  return { ...format, data };
}

function downsample(buffer) {
  const wav = parseWav(buffer);
  if (!wav) return null;
  if (wav.audioFormat !== 1 || wav.bitsPerSample !== 16 || wav.channels !== 1) return null;
  if (wav.sampleRate < 22050) return null;

  const samples = wav.data.length / 2;
  const target = Math.floor(samples / 2);
  const out = Buffer.alloc(target * 2);
  for (let index = 0; index < target; index += 1) {
    const a = wav.data.readInt16LE(index * 4);
    const b = wav.data.readInt16LE(index * 4 + 2);
    out.writeInt16LE(Math.round((a + b) / 2), index * 2);
  }

  const header = Buffer.alloc(44);
  const sampleRate = Math.floor(wav.sampleRate / 2);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + out.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(out.length, 40);
  return Buffer.concat([header, out]);
}

const manifest = JSON.parse(fs.readFileSync(SOURCE, 'utf8'));
let before = 0;
let after = 0;
let converted = 0;
let skipped = 0;

for (const entry of manifest.entries) {
  if (!entry.file?.startsWith('data:audio/wav')) continue;
  const payload = entry.file.slice(entry.file.indexOf(',') + 1);
  const buffer = Buffer.from(payload, 'base64');
  before += buffer.length;
  const next = downsample(buffer);
  if (!next) {
    after += buffer.length;
    skipped += 1;
    continue;
  }
  const dataUrl = `data:audio/wav;base64,${next.toString('base64')}`;
  entry.file = dataUrl;
  entry.checksum = checksum(dataUrl);
  after += next.length;
  converted += 1;
}

manifest.generatedAt = new Date().toISOString();
fs.writeFileSync(TARGET, `${JSON.stringify(manifest, null, 2)}\n`);

console.log(
  JSON.stringify(
    {
      convertidos: converted,
      sinCambios: skipped,
      antesMB: Number((before / 1024 / 1024).toFixed(2)),
      despuesMB: Number((after / 1024 / 1024).toFixed(2)),
      ahorro: `${Math.round((1 - after / before) * 100)}%`,
      entradas: manifest.entries.length,
      archivo: TARGET,
    },
    null,
    2,
  ),
);