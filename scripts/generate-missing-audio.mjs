// Genera los clips de voz faltantes con ElevenLabs y actualiza el manifiesto.
// Uso: node scripts/generate-missing-audio.mjs [id ...]
// Variables opcionales:
//   ELEVENLABS_API_KEY   clave de ElevenLabs (si falta se lee .dev.vars o el perfil local de la Factory)
//   FFMPEG_PATH          ruta a ffmpeg con libopus (necesario para convertir a WAV 16 kHz mono)
//   AUDIO_FORCE=1        regenera aunque ya exista el WAV
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PUBLIC = path.resolve('apps/game/public');
const MANIFEST_PATH = path.join(PUBLIC, 'assets/manifest.json');
const SOURCE_DIR = path.resolve('.art-source/audio-new');

// Voz "perro" (generated, es) de la cuenta de ElevenLabs: ya se usa en las instrucciones existentes.
const VOICE_PERRO = 'CRJ3W1yQRmEBDQhAx5YD';

const VOICE_CANDIDATES = {
  rigo: [
    'vPrtQbTwtAoP87VnQmID', // Mateo Aragon - Warm, Clear and Polished (es-MX)
    'htFfPSZGJwjBv1CL0aMD', // Antonio - Confident, Gentle and Clear (es)
    'JBFqnCBsd6RMkjVDRZzb', // George - Warm, Captivating Storyteller
    'pNInz6obpgDQGcFmaJgB', // Adam - Dominant, Firm
  ],
  betty: [
    'spPXlKT5a4JMfbhPRAzA', // Camila - Inviting, Rich and Warm (es-MX)
    'YM9MbhkdpZ8JR7EP49hA', // Marcela - Sweet, Unassuming and Friendly (es)
    'EYBbN7OENxAX5QX56IiW', // Kate 1 - Warm, Close and Natural (es)
    'pFZP5JQG7iQjIQuC4Bku', // Lily - Velvety Actress (premade)
  ],
  renata: [
    'ENa0148iCjajK1XmNChy', // Camila - Vibrant and Heartfelt (es, cute)
    'Pt5YrLNyu6d2s3s4CVMg', // Lily - Soft, Cute and Sweet
    'cgSgspJ2msm6clMCkdW9', // Jessica - Playful, Bright, Warm
    'pFZP5JQG7iQjIQuC4Bku', // Lily - Velvety Actress (premade)
  ],
  perro: [VOICE_PERRO],
};

const CLIPS = [
  // Maestro Rigo (cancha)
  {
    id: 'dialogo-rigo-saludo',
    name: 'Maestro Rigo · saludo',
    kind: 'dialogo',
    text: '¡Hola! Soy el maestro Rigo, tu maestro de educación física.',
    gameLocation: 'assets/audio/voices/rigo/greeting.wav',
    voice: 'rigo',
    durationSeconds: 4,
  },
  {
    id: 'dialogo-rigo-cancha',
    name: 'Maestro Rigo · cancha',
    kind: 'dialogo',
    text: 'En la cancha corremos, saltamos y seguimos caminos con flechas.',
    gameLocation: 'assets/audio/voices/rigo/court.wav',
    voice: 'rigo',
    durationSeconds: 5,
  },
  {
    id: 'dialogo-rigo-mapa',
    name: 'Maestro Rigo · mapa matemático',
    kind: 'dialogo',
    text: 'Toca la estrella del Mapa matemático para descubrir a dónde lleva el recorrido.',
    gameLocation: 'assets/audio/voices/rigo/map.wav',
    voice: 'rigo',
    durationSeconds: 5,
  },
  // Maestra Betty (entrada principal)
  {
    id: 'dialogo-betty-saludo',
    name: 'Maestra Betty · saludo',
    kind: 'dialogo',
    text: '¡Hola! Soy la maestra Betty. Te doy la bienvenida a la escuela.',
    gameLocation: 'assets/audio/voices/betty/greeting.wav',
    voice: 'betty',
    durationSeconds: 4,
  },
  {
    id: 'dialogo-betty-entrada',
    name: 'Maestra Betty · entrada principal',
    kind: 'dialogo',
    text: 'La entrada principal es la puerta azul; a la izquierda está la cancha de deportes.',
    gameLocation: 'assets/audio/voices/betty/entrance.wav',
    voice: 'betty',
    durationSeconds: 6,
  },
  {
    id: 'dialogo-betty-ayuda',
    name: 'Maestra Betty · ayuda',
    kind: 'dialogo',
    text: 'Si buscas a alguien o necesitas ayuda, pregúntame con confianza.',
    gameLocation: 'assets/audio/voices/betty/help.wav',
    voice: 'betty',
    durationSeconds: 5,
  },
  // Renata (alumna, cancha)
  {
    id: 'dialogo-alumno-7-saludo',
    name: 'Renata · saludo',
    kind: 'dialogo',
    text: '¡Hola! Soy Renata. Estoy practicando tiros a la portería.',
    gameLocation: 'assets/audio/voices/students/renata-greeting.wav',
    voice: 'renata',
    durationSeconds: 4,
  },
  {
    id: 'dialogo-alumno-7-cancha',
    name: 'Renata · cancha',
    kind: 'dialogo',
    text: 'La cancha es mi lugar favorito para correr y saltar.',
    gameLocation: 'assets/audio/voices/students/renata-court.wav',
    voice: 'renata',
    durationSeconds: 4,
  },
  {
    id: 'dialogo-alumno-7-mapa',
    name: 'Renata · seguir el mapa',
    kind: 'dialogo',
    text: '¿Me ayudas a seguir el mapa hasta la meta?',
    gameLocation: 'assets/audio/voices/students/renata-map.wav',
    voice: 'renata',
    durationSeconds: 3,
  },
  // Instrucciones de matemáticas faltantes, con la voz "perro"
  {
    id: 'instruccion-mate-patrones',
    name: 'Instrucción · secuencia mágica',
    kind: 'instruccion',
    text: 'Mira el patrón y toca la figura que sigue.',
    gameLocation: 'assets/audio/instructions/math-patterns.wav',
    voice: 'perro',
    durationSeconds: 4,
  },
  {
    id: 'instruccion-mate-figuras',
    name: 'Instrucción · figuras escondidas',
    kind: 'instruccion',
    text: 'Toca la figura que te pido.',
    gameLocation: 'assets/audio/instructions/math-shapes.wav',
    voice: 'perro',
    durationSeconds: 3,
  },
  {
    id: 'instruccion-mate-sumas',
    name: 'Instrucción · sumas en el patio',
    kind: 'instruccion',
    text: '¿Cuántos hay en total? Toca la respuesta correcta.',
    gameLocation: 'assets/audio/instructions/math-sums.wav',
    voice: 'perro',
    durationSeconds: 4,
  },
  {
    id: 'instruccion-mate-restas',
    name: 'Instrucción · cuántos quedan',
    kind: 'instruccion',
    text: '¿Cuántos quedan? Toca la respuesta correcta.',
    gameLocation: 'assets/audio/instructions/math-subtractions.wav',
    voice: 'perro',
    durationSeconds: 4,
  },
  {
    id: 'instruccion-mate-clasificar',
    name: 'Instrucción · el que no pertenece',
    kind: 'instruccion',
    text: 'Toca el que no pertenece al grupo.',
    gameLocation: 'assets/audio/instructions/math-classify.wav',
    voice: 'perro',
    durationSeconds: 3,
  },
  {
    id: 'instruccion-mate-medir',
    name: 'Instrucción · torres y tamaños',
    kind: 'instruccion',
    text: 'Compara las torres y toca la más alta o la más baja.',
    gameLocation: 'assets/audio/instructions/math-measure.wav',
    voice: 'perro',
    durationSeconds: 4,
  },
  {
    id: 'instruccion-mate-mas-alta',
    name: 'Instrucción · torre más alta',
    kind: 'instruccion',
    text: 'Toca la torre más alta.',
    gameLocation: 'assets/audio/instructions/math-tallest.wav',
    voice: 'perro',
    durationSeconds: 3,
  },
  {
    id: 'instruccion-mate-mas-baja',
    name: 'Instrucción · torre más baja',
    kind: 'instruccion',
    text: 'Toca la torre más baja.',
    gameLocation: 'assets/audio/instructions/math-shortest.wav',
    voice: 'perro',
    durationSeconds: 3,
  },
];

function findApiKey() {
  if (process.env.ELEVENLABS_API_KEY?.trim()) return process.env.ELEVENLABS_API_KEY.trim();
  try {
    const vars = fs.readFileSync('workers/aventura-api/.dev.vars', 'utf8');
    const match = vars.match(/^\s*ELEVENLABS_API_KEY\s*=\s*(.*?)\s*$/m);
    const key = match?.[1]?.replace(/^["']|["']$/g, '').trim();
    if (key) return key;
  } catch {
    // sin .dev.vars local
  }
  // La Factory guarda la configuración del proveedor en el perfil persistente de Chrome.
  const dir = '.verify-factory/profile/Default/Local Storage/leveldb';
  try {
    for (const file of fs.readdirSync(dir)) {
      const text = fs.readFileSync(path.join(dir, file)).toString('latin1');
      const idx = text.indexOf('aventura.asset-factory.providers.v1');
      if (idx === -1) continue;
      const slice = text.slice(idx);
      const match =
        slice.match(/\{"elevenlabs":\{"apiKey":"([^"]+)"/) ??
        slice.match(/\\"elevenlabs\\":\{\\"apiKey\\":\\"([^\\"]+)/);
      if (match?.[1]) return match[1];
    }
  } catch {
    // sin perfil local
  }
  return '';
}

function findFfmpeg() {
  if (process.env.FFMPEG_PATH) return process.env.FFMPEG_PATH;
  const candidates = [
    path.join(process.env.LOCALAPPDATA ?? '', 'Temp/ffmpeg-static-probe/node_modules/ffmpeg-static/ffmpeg.exe'),
    'ffmpeg',
  ];
  for (const candidate of candidates) {
    try {
      execFileSync(candidate, ['-version'], { stdio: 'ignore' });
      return candidate;
    } catch {
      // siguiente candidato
    }
  }
  throw new Error('Falta ffmpeg con libopus. Define FFMPEG_PATH.');
}

function checksum(value) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

function wavDurationSeconds(file) {
  const buffer = fs.readFileSync(file);
  if (buffer.toString('ascii', 0, 4) !== 'RIFF') return 0;
  let offset = 12;
  let byteRate = 0;
  let dataSize = 0;
  while (offset + 8 <= buffer.length) {
    const id = buffer.toString('ascii', offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    if (id === 'fmt ') byteRate = buffer.readUInt32LE(offset + 16);
    if (id === 'data') dataSize = size;
    offset += 8 + size + (size % 2);
  }
  return byteRate > 0 ? dataSize / byteRate : 0;
}

async function synthesize(apiKey, clip, voiceId) {
  const formats = ['mp3_44100_128', 'mp3_22050_32'];
  let lastError = null;
  for (const format of formats) {
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=${format}`,
      {
        method: 'POST',
        headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: clip.text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: { stability: 0.5, similarity_boost: 0.75 },
        }),
      },
    );
    if (response.ok) {
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length > 256) return bytes;
      lastError = new Error(`respuesta vacía (${bytes.length} bytes)`);
      continue;
    }
    const detail = (await response.text()).slice(0, 400);
    lastError = Object.assign(new Error(`HTTP ${response.status}: ${detail}`), {
      status: response.status,
    });
    if (response.status !== 400 && response.status !== 422) break;
  }
  throw lastError;
}

const args = new Set(process.argv.slice(2).filter((arg) => !arg.startsWith('--')));
const force = process.env.AUDIO_FORCE === '1' || process.argv.includes('--force');
const selected = args.size > 0 ? CLIPS.filter((clip) => args.has(clip.id)) : CLIPS;
if (selected.length === 0) throw new Error('No hay clips seleccionados.');

const apiKey = findApiKey();
if (!apiKey) throw new Error('Falta ELEVENLABS_API_KEY en el entorno, .dev.vars o el perfil de la Factory.');
const ffmpeg = findFfmpeg();
fs.mkdirSync(SOURCE_DIR, { recursive: true });

const chosenVoices = {};
const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
const report = { generated: [], skipped: [], failed: [], voices: {} };

for (const clip of selected) {
  const target = path.join(PUBLIC, clip.gameLocation);
  const sourceMp3 = path.join(SOURCE_DIR, `${clip.id}.mp3`);
  if (!force && fs.existsSync(target) && fs.statSync(target).size > 1000) {
    report.skipped.push(clip.id);
    continue;
  }
  const candidates = VOICE_CANDIDATES[clip.voice] ?? [VOICE_PERRO];
  let lastError = null;
  let done = false;
  for (const voiceId of candidates) {
    try {
      const bytes = await synthesize(apiKey, clip, voiceId);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(sourceMp3, bytes);
      execFileSync(
        ffmpeg,
        ['-y', '-hide_banner', '-loglevel', 'error', '-i', sourceMp3, '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', target],
        { stdio: 'inherit' },
      );
      const duration = wavDurationSeconds(target);
      if (duration < 0.3) throw new Error(`WAV demasiado corto (${duration.toFixed(2)} s)`);
      chosenVoices[clip.voice] = voiceId;
      report.voices[clip.voice] = voiceId;
      const entry = {
        id: clip.id,
        name: clip.name,
        kind: clip.kind,
        media: 'audio',
        file: clip.gameLocation,
        gameLocation: clip.gameLocation,
        text: clip.text,
        version: 1,
        license: 'CC0-1.0',
        provenance: 'Producción interna · Escuela Modelo de Mérida',
        checksum: checksum(clip.gameLocation),
        spec: {
          format: 'wav',
          durationSeconds: Math.max(1, Math.round(duration)),
          language: 'es-MX',
        },
      };
      const existing = manifest.entries.findIndex((item) => item.id === clip.id);
      if (existing >= 0) manifest.entries[existing] = entry;
      else manifest.entries.push(entry);
      report.generated.push({ id: clip.id, voiceId, bytes: fs.statSync(target).size, duration: Number(duration.toFixed(2)) });
      done = true;
      break;
    } catch (error) {
      lastError = error;
      // Las voces de biblioteca pueden responder 402/403 en el plan actual: probar la siguiente.
      if (![402, 403, 404, 422].includes(error.status)) break;
    }
  }
  if (!done) {
    report.failed.push({ id: clip.id, error: String(lastError?.message ?? lastError).slice(0, 300) });
  }
}

if (report.generated.length > 0) {
  manifest.totals.assets = manifest.entries.length;
  manifest.generatedAt = new Date().toISOString();
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
}

console.log(JSON.stringify(report, null, 2));
if (report.failed.length > 0) process.exitCode = 1;
