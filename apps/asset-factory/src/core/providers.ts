import type { AssetKind, AssetRecord, MediaType } from '@aventura/asset-contracts';
import { ART_DIRECTION_EN, promptForAsset } from '@aventura/asset-contracts';
import type { VoiceId } from '@diffusionstudio/vits-web';
import { getProviderSettings } from './providerSettings';

export interface ProviderEstimate {
  credits: number;
  estimatedCostMxn: number;
}

export interface GenerationOutput {
  fileOriginal: string;
  fileProcessed: string;
  format: 'png' | 'wav';
  notes: string;
}

export interface ProviderAdapter {
  id: string;
  label: string;
  media: MediaType;
  model: string;
  available: boolean;
  notes: string;
  estimate(asset: AssetRecord): ProviderEstimate;
  generate(asset: AssetRecord): Promise<GenerationOutput>;
}

export const TTS_KINDS: readonly AssetKind[] = ['voz', 'dialogo', 'instruccion', 'reaccion'];

const PALETTES = [
  { main: '#3f7edb', dark: '#2b5ba3', light: '#cfe0fb', accent: '#f2c14e' },
  { main: '#43a565', dark: '#2f7d4b', light: '#d7f0e0', accent: '#f2994a' },
  { main: '#9b6ad6', dark: '#7e51b0', light: '#e8ddf8', accent: '#f2c94c' },
  { main: '#e04b4b', dark: '#b73636', light: '#f8d9d9', accent: '#3f7edb' },
  { main: '#f2994a', dark: '#cc7630', light: '#fbe4cf', accent: '#43a565' },
];

function hash(value: string): number {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 16777619) >>> 0;
  }
  return result;
}

function paletteFor(asset: AssetRecord) {
  return PALETTES[hash(asset.id) % PALETTES.length];
}

function numberFor(asset: AssetRecord, min: number, max: number): number {
  return min + (hash(`${asset.id}:${asset.name}`) % Math.max(1, max - min + 1));
}

function characterContent(asset: AssetRecord): string {
  const palette = paletteFor(asset);
  // El uniforme solo admite azul o blanco: Lúa viste blusa blanca y Teo playera azul.
  const isTeo = asset.id.includes('teo');
  const hair = isTeo ? '#2b2323' : '#6b4226';
  const shirt = isTeo ? '#1d6fd1' : '#ffffff';
  const collar = isTeo ? '#ffffff' : '#1d6fd1';
  const bottom = isTeo
    ? `
      <rect x="98" y="182" width="30" height="34" rx="10" fill="#1d6fd1"/>
      <rect x="132" y="182" width="30" height="34" rx="10" fill="#1d6fd1"/>
      <rect x="98" y="204" width="30" height="12" rx="6" fill="#15579f"/>
      <rect x="132" y="204" width="30" height="12" rx="6" fill="#15579f"/>`
    : `
      <path d="M94 180h68l12 30q-46 10-92 0Z" fill="#1d6fd1"/>
      <path d="M94 180h68l3 8q-37 6-74 0Z" fill="#15579f"/>`;
  const bow = isTeo
    ? ''
    : `
      <path d="M128 154q-12-8-14 0 2 8 14 0Z" fill="${collar}"/>
      <path d="M128 154q12-8 14 0-2 8-14 0Z" fill="${collar}"/>
      <circle cx="128" cy="154" r="3" fill="#15579f"/>`;
  return `
    <ellipse cx="128" cy="226" rx="70" ry="16" fill="rgba(13,36,64,0.12)"/>
    <rect x="104" y="196" width="20" height="34" rx="9" fill="#f8c99b"/>
    <rect x="132" y="196" width="20" height="34" rx="9" fill="#f8c99b"/>
    <rect x="103" y="218" width="22" height="14" rx="6" fill="#fffdf6"/>
    <rect x="131" y="218" width="22" height="14" rx="6" fill="#fffdf6"/>
    <rect x="98" y="228" width="30" height="12" rx="6" fill="#e05b5b"/>
    <rect x="128" y="228" width="30" height="12" rx="6" fill="#e05b5b"/>
    ${bottom}
    <rect x="82" y="132" width="92" height="64" rx="30" fill="${shirt}"/>
    <rect x="82" y="132" width="92" height="64" rx="30" fill="none" stroke="${isTeo ? '#15579f' : '#dbeafc'}" stroke-width="4"/>
    <circle cx="86" cy="158" r="16" fill="${shirt}"/>
    <circle cx="170" cy="158" r="16" fill="${shirt}"/>
    <path d="M108 134q20-8 40 0l2 8q-12 2-18 10l-4 4-4-4q-6-8-18-10Z" fill="${collar}"/>
    ${bow}
    <circle cx="128" cy="92" r="50" fill="#e8b48a"/>
    <path d="M78 88a50 50 0 0 1 100 0c-14-18-34-26-50-26S92 70 78 88Z" fill="${hair}"/>
    <circle cx="111" cy="94" r="6" fill="#24364b"/>
    <circle cx="145" cy="94" r="6" fill="#24364b"/>
    <path d="M112 116q16 12 32 0" stroke="#8b5736" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="92" cy="108" r="7" fill="#f5a3a3" opacity="0.55"/>
    <circle cx="164" cy="108" r="7" fill="#f5a3a3" opacity="0.55"/>
    ${isTeo ? '' : `<circle cx="170" cy="62" r="12" fill="${palette.accent}"/>`}
  `;
}

function buildingContent(asset: AssetRecord): string {
  const palette = paletteFor(asset);
  return `
    <rect x="96" y="180" width="576" height="470" rx="22" fill="${palette.light}"/>
    <rect x="96" y="180" width="576" height="90" rx="22" fill="${palette.main}"/>
    <rect x="170" y="310" width="120" height="120" rx="12" fill="${palette.dark}"/>
    <rect x="324" y="310" width="120" height="120" rx="12" fill="${palette.dark}"/>
    <rect x="478" y="310" width="120" height="120" rx="12" fill="${palette.dark}"/>
    <rect x="300" y="480" width="168" height="170" rx="14" fill="${palette.accent}"/>
    <circle cx="440" cy="565" r="9" fill="${palette.dark}"/>
    <rect x="140" y="610" width="488" height="26" rx="12" fill="${palette.main}" opacity="0.65"/>
  `;
}

function tilesetContent(asset: AssetRecord): string {
  const palette = paletteFor(asset);
  const tiles: string[] = [];
  const size = 104;
  const gap = 18;
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const x = 28 + col * (size + gap);
      const y = 28 + row * (size + gap);
      const fill = (row + col) % 3 === 0 ? palette.main : (row + col) % 3 === 1 ? palette.light : palette.accent;
      tiles.push(`<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="16" fill="${fill}" opacity="0.92"/>`);
      if ((row + col) % 2 === 0) {
        tiles.push(
          `<path d="M${x + 24} ${y + 70}q14-26 28 0M${x + 54} ${y + 70}q14-26 28 0" stroke="${palette.dark}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
        );
      }
    }
  }
  return tiles.join('');
}

function furnitureContent(asset: AssetRecord): string {
  const palette = paletteFor(asset);
  return `
    <rect x="40" y="96" width="190" height="64" rx="18" fill="${palette.main}"/>
    <rect x="66" y="152" width="20" height="56" rx="8" fill="${palette.dark}"/>
    <rect x="184" y="152" width="20" height="56" rx="8" fill="${palette.dark}"/>
    <rect x="276" y="88" width="196" height="76" rx="20" fill="${palette.light}" stroke="${palette.main}" stroke-width="8"/>
    <rect x="302" y="156" width="24" height="58" rx="8" fill="${palette.dark}"/>
    <rect x="422" y="156" width="24" height="58" rx="8" fill="${palette.dark}"/>
    <rect x="240" y="34" width="70" height="120" rx="12" fill="${palette.accent}"/>
    <rect x="252" y="52" width="46" height="10" rx="5" fill="#ffffff" opacity="0.75"/>
  `;
}

function vegetationContent(asset: AssetRecord): string {
  const palette = paletteFor(asset);
  return `
    <path d="M124 246v-76h-16v76Z" fill="#8b5736"/>
    <circle cx="116" cy="118" r="66" fill="${palette.main}"/>
    <circle cx="72" cy="146" r="42" fill="${palette.dark}" opacity="0.85"/>
    <circle cx="164" cy="146" r="42" fill="${palette.light}" opacity="0.9"/>
    <circle cx="118" cy="80" r="38" fill="${palette.accent}" opacity="0.55"/>
    <ellipse cx="116" cy="252" rx="72" ry="14" fill="rgba(13,36,64,0.12)"/>
  `;
}

function decorationContent(asset: AssetRecord): string {
  const palette = paletteFor(asset);
  return `
    <path d="M24 52h208" stroke="${palette.dark}" stroke-width="6" stroke-linecap="round"/>
    <path d="M44 52l22 34 22-34Z" fill="${palette.main}"/>
    <path d="M98 52l22 38 22-38Z" fill="${palette.accent}"/>
    <path d="M152 52l22 34 22-34Z" fill="${palette.light}"/>
    <path d="M206 52l22 38 22-38Z" fill="${palette.dark}"/>
    <circle cx="64" cy="168" r="34" fill="${palette.main}"/>
    <circle cx="164" cy="168" r="34" fill="${palette.accent}"/>
    <path d="M64 202v28M164 202v28" stroke="${palette.dark}" stroke-width="4"/>
  `;
}

function iconContent(asset: AssetRecord): string {
  const palette = paletteFor(asset);
  return `
    <path d="M64 18l13 28 31 4-23 21 6 31-27-16-27 16 6-31-23-21 31-4Z" fill="${palette.accent}" stroke="${palette.dark}" stroke-width="5" stroke-linejoin="round"/>
    <circle cx="98" cy="34" r="9" fill="#ffffff" opacity="0.65"/>
  `;
}

function hudContent(asset: AssetRecord): string {
  const palette = paletteFor(asset);
  return `
    <rect x="40" y="40" width="300" height="92" rx="28" fill="${palette.light}" stroke="${palette.main}" stroke-width="6"/>
    <rect x="70" y="66" width="72" height="42" rx="14" fill="${palette.main}"/>
    <rect x="160" y="70" width="140" height="14" rx="7" fill="${palette.dark}" opacity="0.55"/>
    <rect x="160" y="94" width="104" height="12" rx="6" fill="${palette.dark}" opacity="0.35"/>
    <circle cx="812" cy="92" r="42" fill="${palette.light}" stroke="${palette.accent}" stroke-width="5"/>
    <circle cx="700" cy="92" r="34" fill="${palette.main}" opacity="0.9"/>
    <rect x="40" y="430" width="380" height="70" rx="24" fill="${palette.light}" stroke="${palette.main}" stroke-width="5"/>
    <rect x="740" y="430" width="180" height="70" rx="24" fill="${palette.accent}" opacity="0.9"/>
    <circle cx="120" cy="330" r="58" fill="${palette.main}" opacity="0.22"/>
  `;
}

function backgroundContent(asset: AssetRecord): string {
  const palette = paletteFor(asset);
  return `
    <rect width="960" height="540" fill="#bfe4ff"/>
    <circle cx="820" cy="96" r="54" fill="#ffd15c"/>
    <ellipse cx="220" cy="120" rx="86" ry="30" fill="#ffffff" opacity="0.85"/>
    <ellipse cx="300" cy="140" rx="70" ry="24" fill="#ffffff" opacity="0.7"/>
    <rect y="300" width="960" height="240" fill="${palette.main}" opacity="0.35"/>
    <rect y="340" width="960" height="200" fill="${palette.main}" opacity="0.55"/>
    <rect x="120" y="220" width="300" height="160" rx="18" fill="${palette.light}"/>
    <rect x="120" y="220" width="300" height="42" rx="18" fill="${palette.dark}"/>
    <rect x="190" y="286" width="48" height="48" rx="8" fill="${palette.dark}"/>
    <rect x="270" y="286" width="48" height="48" rx="8" fill="${palette.dark}"/>
    <circle cx="720" cy="360" r="66" fill="#2f7d4b"/>
    <circle cx="668" cy="394" r="44" fill="#43a565"/>
    <rect x="708" y="410" width="24" height="70" fill="#8b5736"/>
  `;
}

function objectContent(asset: AssetRecord): string {
  const palette = paletteFor(asset);
  return `
    <rect x="34" y="58" width="188" height="130" rx="24" fill="${palette.main}"/>
    <rect x="108" y="58" width="40" height="130" fill="${palette.light}" opacity="0.85"/>
    <rect x="34" y="106" width="188" height="30" fill="${palette.light}" opacity="0.85"/>
    <path d="M128 58c-24-26-52-18-44 6 6 18 30 20 44 4 14 16 38 14 44-4 8-24-20-32-44-6Z" fill="${palette.accent}"/>
    <circle cx="58" cy="176" r="10" fill="${palette.dark}"/>
    <circle cx="198" cy="176" r="10" fill="${palette.dark}"/>
  `;
}

function animationContent(): string {
  const hair = '#6b4226';
  const frames = [0, 1, 2].map((index) => {
    const x = 24 + index * 76;
    const lift = index === 1 ? -10 : 0;
    return `
      <rect x="${x + 10}" y="${180 + lift}" width="14" height="30" rx="6" fill="#f8c99b"/>
      <rect x="${x + 34}" y="${180 + lift}" width="14" height="30" rx="6" fill="#f8c99b"/>
      <rect x="${x + 8}" y="${196 + lift}" width="18" height="10" rx="4" fill="#fffdf6"/>
      <rect x="${x + 32}" y="${196 + lift}" width="18" height="10" rx="4" fill="#fffdf6"/>
      <rect x="${x + 6}" y="${204 + lift}" width="24" height="8" rx="4" fill="#e05b5b"/>
      <rect x="${x + 30}" y="${204 + lift}" width="24" height="8" rx="4" fill="#e05b5b"/>
      <path d="M${x + 8} ${166 + lift}h44l6 22q-28 6-56 0Z" fill="#1d6fd1"/>
      <rect x="${x + 8}" y="${94 + lift}" width="60" height="76" rx="24" fill="#ffffff"/>
      <path d="M${x + 20} ${100 + lift}q14-6 28 0l1 6q-8 2-12 7l-3 3-3-3q-4-5-12-7Z" fill="#1d6fd1"/>
      <circle cx="${x + 30}" cy="${72 + lift}" r="28" fill="#e8b48a"/>
      <path d="M${x + 4} ${68 + lift}a28 28 0 0 1 52 0c-8-10-18-14-26-14s-18 4-26 14Z" fill="${hair}"/>
      <circle cx="${x + 22}" cy="${74 + lift}" r="4" fill="#24364b"/>
      <circle cx="${x + 38}" cy="${74 + lift}" r="4" fill="#24364b"/>
    `;
  });
  return frames.join('') + `<path d="M236 60h28M236 76h20M236 92h24" stroke="#1d6fd1" stroke-width="5" stroke-linecap="round" opacity="0.6"/>`;
}

function interiorContent(asset: AssetRecord): string {
  const palette = paletteFor(asset);
  return `
    <rect x="26" y="26" width="460" height="460" rx="18" fill="${palette.light}"/>
    <rect x="64" y="64" width="180" height="118" rx="14" fill="#26445e"/>
    <rect x="76" y="76" width="156" height="94" rx="10" fill="#3a5f7d"/>
    <rect x="290" y="64" width="160" height="160" rx="14" fill="${palette.main}" opacity="0.4"/>
    <rect x="64" y="248" width="180" height="92" rx="14" fill="${palette.main}"/>
    <rect x="64" y="370" width="386" height="92" rx="16" fill="${palette.accent}" opacity="0.55"/>
  `;
}

function svgForAsset(asset: AssetRecord): { svg: string; width: number; height: number } {
  const width = asset.spec.width ?? 512;
  const height = asset.spec.height ?? 512;
  const palette = paletteFor(asset);
  const viewBoxes: Partial<Record<AssetKind, [number, number]>> = {
    edificio: [768, 768],
    tileset: [526, 526],
    interior: [512, 512],
    mobiliario: [512, 256],
    icono: [128, 128],
    interfaz: [960, 540],
    fondo: [960, 540],
  };
  const [viewBoxWidth, viewBoxHeight] = viewBoxes[asset.kind] ?? [256, 256];
  let content: string;
  switch (asset.kind) {
    case 'personaje':
    case 'animacion':
      content = asset.kind === 'animacion' ? animationContent() : characterContent(asset);
      break;
    case 'edificio':
      content = buildingContent(asset);
      break;
    case 'tileset':
      content = tilesetContent(asset);
      break;
    case 'interior':
      content = interiorContent(asset);
      break;
    case 'mobiliario':
      content = furnitureContent(asset);
      break;
    case 'vegetacion':
      content = vegetationContent(asset);
      break;
    case 'decoracion':
      content = decorationContent(asset);
      break;
    case 'icono':
      content = iconContent(asset);
      break;
    case 'interfaz':
      content = hudContent(asset);
      break;
    case 'fondo':
      content = backgroundContent(asset);
      break;
    default:
      content = objectContent(asset);
  }
  const background =
    asset.spec.transparent === false
      ? `<rect width="${viewBoxWidth}" height="${viewBoxHeight}" fill="${palette.light}"/>`
      : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${viewBoxWidth} ${viewBoxHeight}">${background}${content}</svg>`;
  return { svg, width, height };
}

async function svgToPng(svg: string, width: number, height: number): Promise<string> {
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.decoding = 'sync';
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('No se pudo rasterizar el recurso visual.'));
      image.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No se pudo crear el lienzo de procesamiento.');
    context.drawImage(image, 0, 0, width, height);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

const SCALE: Record<AssetKind, number> = {
  personaje: 0.22,
  animacion: 0.2,
  edificio: 0.18,
  interior: 0.16,
  tileset: 0.16,
  objeto: 0.2,
  vegetacion: 0.2,
  mobiliario: 0.18,
  icono: 0.22,
  interfaz: 0.14,
  fondo: 0.14,
  decoracion: 0.2,
  voz: 0.24,
  dialogo: 0.22,
  instruccion: 0.24,
  reaccion: 0.26,
  efecto: 0.3,
  ambiente: 0.1,
  musica: 0.12,
};

function sampleAt(asset: AssetRecord, index: number, sampleRate: number, seconds: number): number {
  const time = index / sampleRate;
  const fadeIn = Math.min(1, time / 0.06);
  const fadeOut = Math.min(1, Math.max(0, seconds - time) / 0.08);
  const envelope = fadeIn * fadeOut;
  const volume = SCALE[asset.kind];
  const hashSeed = hash(asset.id) % 1000;
  switch (asset.kind) {
    case 'voz':
    case 'dialogo':
    case 'instruccion': {
      const syllable = 0.55 + 0.45 * Math.sin(2 * Math.PI * 3.6 * time + hashSeed);
      const carrier =
        Math.sin(2 * Math.PI * 196 * time) * 0.55 +
        Math.sin(2 * Math.PI * 392 * time) * 0.3 +
        Math.sin(2 * Math.PI * 588 * time) * 0.15;
      return envelope * volume * syllable * carrier;
    }
    case 'reaccion': {
      const chirp = Math.sin(2 * Math.PI * (420 + 160 * time) * time);
      return envelope * volume * (chirp * 0.8 + Math.sin(2 * Math.PI * 840 * time) * 0.2);
    }
    case 'efecto': {
      const decay = Math.exp(-4.2 * time);
      return decay * volume * (Math.sin(2 * Math.PI * 880 * time) * 0.7 + Math.sin(2 * Math.PI * 1320 * time) * 0.3);
    }
    case 'ambiente': {
      const breeze = Math.sin(2 * Math.PI * 0.18 * time + hashSeed) * 0.4;
      const birds = Math.max(0, Math.sin(2 * Math.PI * 0.8 * time + hashSeed)) * Math.sin(2 * Math.PI * 1180 * time) * 0.18;
      const noise = ((Math.sin(index * 12.9898) * 43758.5453) % 1) * 0.06;
      return envelope * volume * (breeze + birds + noise);
    }
    case 'musica': {
      const notes = [261.63, 329.63, 392, 523.25, 659.25, 523.25, 392, 329.63];
      const step = Math.floor(time * 2) % notes.length;
      const stepTime = (time * 2) % 1;
      const noteEnvelope = Math.sin(Math.PI * Math.min(1, stepTime * 1.4)) * Math.exp(-2.2 * stepTime);
      const note = Math.sin(2 * Math.PI * notes[step] * time) * 0.58;
      const bass = Math.sin(2 * Math.PI * 130.81 * time) * 0.2;
      return envelope * volume * (note * noteEnvelope + bass);
    }
    default:
      return 0;
  }
}

function audioForAsset(asset: AssetRecord): { dataUrl: string; seconds: number } {
  const seconds = asset.spec.durationSeconds ?? 3;
  const sampleRate = 16000;
  const channels = 1;
  const bitsPerSample = 16;
  const totalSamples = Math.round(seconds * sampleRate);
  const dataSize = totalSamples * channels * (bitsPerSample / 8);
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeAscii = (offset: number, text: string) => {
    for (let index = 0; index < text.length; index += 1) {
      view.setUint8(offset + index, text.charCodeAt(index));
    }
  };
  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * channels * (bitsPerSample / 8), true);
  view.setUint16(32, channels * (bitsPerSample / 8), true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);
  for (let index = 0; index < totalSamples; index += 1) {
    const sample = Math.max(-1, Math.min(1, sampleAt(asset, index, sampleRate, seconds)));
    view.setInt16(44 + index * 2, Math.round(sample * 32767), true);
  }
  return {
    dataUrl: `data:audio/wav;base64,${toBase64(new Uint8Array(buffer))}`,
    seconds,
  };
}

const simulatedVisual: ProviderAdapter = {
  id: 'simulado-visual',
  label: 'Simulador local (sin costo)',
  media: 'imagen',
  model: 'local-svg-png-v1',
  available: true,
  notes:
    'Genera un marcador PNG determinista con las dimensiones y transparencia solicitadas. Sirve para probar el flujo completo sin consumir créditos ni GPU local.',
  estimate: () => ({ credits: 0, estimatedCostMxn: 0 }),
  async generate(asset) {
    const { svg, width, height } = svgForAsset(asset);
    const dataUrl = await svgToPng(svg, width, height);
    return {
      fileOriginal: dataUrl,
      fileProcessed: dataUrl,
      format: 'png',
      notes: `Marcador visual ${width}×${height} generado en el navegador.`,
    };
  },
};

const simulatedAudio: ProviderAdapter = {
  id: 'simulado-audio',
  label: 'Sintetizador local (sin costo)',
  media: 'audio',
  model: 'local-wav-v1',
  available: true,
  notes:
    'Sintetiza un WAV de duración controlada para validar el flujo de audio sin consumir créditos. No sustituye una voz final.',
  estimate: () => ({ credits: 0, estimatedCostMxn: 0 }),
  async generate(asset) {
    const { dataUrl, seconds } = audioForAsset(asset);
    return {
      fileOriginal: dataUrl,
      fileProcessed: dataUrl,
      format: 'wav',
      notes: `Audio de ${seconds} s sintetizado en el navegador.`,
    };
  },
};

function spokenTextFor(asset: AssetRecord): string {
  return asset.description.trim() || asset.name.trim();
}

function wavFromPcm(pcm: Uint8Array, sampleRate: number): Uint8Array {
  const channels = 1;
  const bitsPerSample = 16;
  const blockAlign = channels * (bitsPerSample / 8);
  const buffer = new ArrayBuffer(44 + pcm.length);
  const view = new DataView(buffer);
  const writeAscii = (offset: number, text: string) => {
    for (let index = 0; index < text.length; index += 1) {
      view.setUint8(offset + index, text.charCodeAt(index));
    }
  };
  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + pcm.length, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(36, 'data');
  view.setUint32(40, pcm.length, true);
  new Uint8Array(buffer).set(pcm, 44);
  return new Uint8Array(buffer);
}

async function readErrorDetail(response: Response): Promise<string> {
  try {
    const text = await response.text();
    if (!text) return '';
    try {
      const payload = JSON.parse(text) as {
        detail?: string | { message?: string };
        error?: string | { message?: string };
        message?: string;
      };
      const detail = payload.detail;
      if (typeof detail === 'string') return detail;
      if (detail && typeof detail === 'object' && typeof detail.message === 'string') {
        return detail.message;
      }
      if (payload.error && typeof payload.error === 'object' && typeof payload.error.message === 'string') {
        return payload.error.message;
      }
      if (typeof payload.error === 'string') return payload.error;
      if (typeof payload.message === 'string') return payload.message;
    } catch {
      return text.slice(0, 240);
    }
    return text.slice(0, 240);
  } catch {
    return '';
  }
}

const HTTP_HINTS: Record<number, string> = {
  400: 'La solicitud no cumple el formato esperado por el proveedor.',
  401: 'La credencial no es válida o fue revocada.',
  402: 'La cuenta no tiene créditos suficientes.',
  403: 'La credencial no tiene permiso para este modelo o esta función.',
  404: 'El modelo, la voz o el recurso solicitado no existe.',
  422: 'La solicitud no cumple el formato esperado por el proveedor.',
  429: 'Se alcanzó el límite de solicitudes; espera unos minutos.',
};

async function ensureOk(response: Response, label: string): Promise<void> {
  if (response.ok) return;
  const detail = await readErrorDetail(response);
  const hint = HTTP_HINTS[response.status] ?? '';
  throw new Error(
    `${label} respondió HTTP ${response.status}. ${hint}${detail ? ` Detalle: ${detail}` : ''}`.trim(),
  );
}

function pcmFromSamples(samples: Float32Array): Uint8Array {
  const pcm = new Uint8Array(samples.length * 2);
  const view = new DataView(pcm.buffer);
  for (let index = 0; index < samples.length; index += 1) {
    const sample = Math.max(-1, Math.min(1, samples[index]));
    view.setInt16(index * 2, Math.round(sample * 32767), true);
  }
  return pcm;
}

async function renderMonoPcm(
  audio: AudioBuffer,
  sampleRate: number,
): Promise<{ pcm: Uint8Array; sampleRate: number }> {
  try {
    const frames = Math.max(1, Math.ceil(audio.duration * sampleRate));
    const offline = new OfflineAudioContext(1, frames, sampleRate);
    const source = offline.createBufferSource();
    source.buffer = audio;
    source.connect(offline.destination);
    source.start(0);
    const rendered = await offline.startRendering();
    return { pcm: pcmFromSamples(rendered.getChannelData(0)), sampleRate };
  } catch {
    const length = audio.length;
    const channels = Math.max(1, audio.numberOfChannels);
    const mono = new Float32Array(length);
    for (let channel = 0; channel < channels; channel += 1) {
      const data = audio.getChannelData(channel);
      for (let index = 0; index < length; index += 1) {
        mono[index] += data[index] / channels;
      }
    }
    return { pcm: pcmFromSamples(mono), sampleRate: audio.sampleRate };
  }
}

async function decodeAudioToWav(bytes: ArrayBuffer): Promise<Uint8Array> {
  const AudioContextCtor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextCtor) {
    throw new Error('Este navegador no puede decodificar el audio del proveedor para convertirlo a WAV.');
  }
  const context = new AudioContextCtor();
  try {
    const audio = await context.decodeAudioData(bytes.slice(0));
    const rendered = await renderMonoPcm(audio, 16000);
    return wavFromPcm(rendered.pcm, rendered.sampleRate);
  } catch {
    throw new Error('No se pudo decodificar el audio de ElevenLabs. Revisa el plan y el formato solicitado.');
  } finally {
    void context.close();
  }
}

function loadImageElement(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('La imagen generada no se pudo decodificar.'));
    image.src = source;
  });
}

const ASPECT_RATIOS: ReadonlyArray<[number, string]> = [
  [1, '1:1'],
  [2 / 3, '2:3'],
  [3 / 2, '3:2'],
  [3 / 4, '3:4'],
  [4 / 3, '4:3'],
  [4 / 5, '4:5'],
  [5 / 4, '5:4'],
  [9 / 16, '9:16'],
  [16 / 9, '16:9'],
  [21 / 9, '21:9'],
];

function aspectRatioFor(width?: number, height?: number): string {
  if (!width || !height) return '1:1';
  const ratio = width / height;
  let best = '1:1';
  let bestDelta = Infinity;
  for (const [value, label] of ASPECT_RATIOS) {
    const delta = Math.abs(ratio - value);
    if (delta < bestDelta) {
      bestDelta = delta;
      best = label;
    }
  }
  return best;
}

function removeFlatBackground(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  let imageData: ImageData;
  try {
    imageData = context.getImageData(0, 0, width, height);
  } catch {
    return;
  }
  const data = imageData.data;
  const toleranceSq = 42 * 42;
  const corners: Array<[number, number]> = [
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1],
  ];
  for (const [cornerX, cornerY] of corners) {
    const start = cornerY * width + cornerX;
    const seed = start * 4;
    if (data[seed + 3] === 0) continue;
    const seedR = data[seed];
    const seedG = data[seed + 1];
    const seedB = data[seed + 2];
    const visited = new Uint8Array(width * height);
    const pending: number[] = [start];
    visited[start] = 1;
    while (pending.length > 0) {
      const pixel = pending.pop()!;
      const offset = pixel * 4;
      if (data[offset + 3] === 0) continue;
      const dr = data[offset] - seedR;
      const dg = data[offset + 1] - seedG;
      const db = data[offset + 2] - seedB;
      if (dr * dr + dg * dg + db * db > toleranceSq) continue;
      data[offset + 3] = 0;
      const x = pixel % width;
      const y = (pixel - x) / width;
      if (x > 0) {
        const neighbour = pixel - 1;
        if (!visited[neighbour]) {
          visited[neighbour] = 1;
          pending.push(neighbour);
        }
      }
      if (x < width - 1) {
        const neighbour = pixel + 1;
        if (!visited[neighbour]) {
          visited[neighbour] = 1;
          pending.push(neighbour);
        }
      }
      if (y > 0) {
        const neighbour = pixel - width;
        if (!visited[neighbour]) {
          visited[neighbour] = 1;
          pending.push(neighbour);
        }
      }
      if (y < height - 1) {
        const neighbour = pixel + width;
        if (!visited[neighbour]) {
          visited[neighbour] = 1;
          pending.push(neighbour);
        }
      }
    }
  }
  context.putImageData(imageData, 0, 0);
}

async function normalizeImage(
  dataUrl: string,
  asset: AssetRecord,
  options: { pixelArt?: boolean } = {},
): Promise<string> {
  const width = asset.spec.width;
  const height = asset.spec.height;
  if (!width || !height) return dataUrl;
  const image = await loadImageElement(dataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('No se pudo preparar el lienzo para ajustar la imagen.');
  context.imageSmoothingEnabled = !options.pixelArt;
  context.clearRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  if (asset.spec.transparent) removeFlatBackground(context, width, height);
  return canvas.toDataURL('image/png');
}

function imagePromptFor(asset: AssetRecord): string {
  const base = (asset.prompt.trim() || promptForAsset(asset)).trim();
  const framing = asset.spec.transparent
    ? 'Subject centered with a small margin on a completely flat, uniform single-color background for easy cutout. No shadow, no gradient, no floor.'
    : 'Full-frame scene composition with clear areas for the game interface. No text.';
  return `${ART_DIRECTION_EN} ${base} ${framing} No text, no watermark, no photorealism.`;
}

function pixelLabSize(asset: AssetRecord): { width: number; height: number } {
  const targetWidth = asset.spec.width ?? 128;
  const targetHeight = asset.spec.height ?? 128;
  const scale = Math.max(1, Math.ceil(Math.max(targetWidth, targetHeight) / 192));
  const quantize = (value: number) => Math.min(400, Math.max(32, Math.round(value / 16) * 16));
  return { width: quantize(targetWidth / scale), height: quantize(targetHeight / scale) };
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo convertir el archivo generado a un formato local.'));
    reader.readAsDataURL(blob);
  });
}

async function urlToDataUrl(url: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error('La imagen se generó pero el navegador no pudo descargarla (posible bloqueo CORS del CDN).');
  }
  if (!response.ok) {
    throw new Error(`No se pudo descargar la imagen generada (HTTP ${response.status}).`);
  }
  return blobToDataUrl(await response.blob());
}

export interface ElevenLabsVoice {
  id: string;
  name: string;
  category: string;
  labels: Record<string, string>;
  previewUrl: string | null;
}

export async function listElevenLabsVoices(apiKey?: string): Promise<ElevenLabsVoice[]> {
  const key = (apiKey ?? getProviderSettings().elevenlabs.apiKey).trim();
  if (!key) {
    throw new Error('Falta la API key de ElevenLabs. Configúrala en la sección Proveedores y guarda.');
  }
  let response: Response;
  try {
    response = await fetch('https://api.elevenlabs.io/v1/voices', {
      headers: { 'xi-api-key': key },
    });
  } catch {
    throw new Error('No se pudo contactar a ElevenLabs. Revisa la conexión o si el navegador bloqueó la solicitud.');
  }
  if (!response.ok) {
    await ensureOk(response, 'ElevenLabs');
  }
  const payload = (await response.json()) as {
    voices?: Array<{
      voice_id?: string;
      name?: string;
      category?: string;
      labels?: Record<string, string>;
      preview_url?: string;
    }>;
  };
  return (payload.voices ?? [])
    .filter((voice) => typeof voice.voice_id === 'string')
    .map((voice) => ({
      id: voice.voice_id as string,
      name: voice.name ?? (voice.voice_id as string),
      category: voice.category ?? 'unknown',
      labels: voice.labels ?? {},
      previewUrl: voice.preview_url ?? null,
    }));
}

const ELEVENLABS_OUTPUT_FORMATS = ['mp3_44100_128', 'mp3_22050_32'];

export interface ElevenLabsOverrides {
  apiKey?: string;
  voiceId?: string;
  modelId?: string;
  languageCode?: string;
}

function supportsLanguageCode(modelId: string): boolean {
  return modelId === 'eleven_turbo_v2_5' || modelId === 'eleven_flash_v2_5';
}

function languageCodeForAsset(asset: AssetRecord): string {
  return (asset.spec.language ?? 'es-MX').toLowerCase().startsWith('en') ? 'en' : 'es';
}

async function synthesizeElevenLabs(
  text: string,
  overrides: ElevenLabsOverrides = {},
): Promise<string> {
  const settings = getProviderSettings().elevenlabs;
  const apiKey = (overrides.apiKey ?? settings.apiKey).trim();
  if (!apiKey) {
    throw new Error('Falta la API key de ElevenLabs. Configúrala en la sección Proveedores y guarda.');
  }
  const voiceId = (overrides.voiceId ?? settings.voiceId).trim();
  if (!voiceId) {
    throw new Error(
      'Falta el ID de la voz de ElevenLabs. Carga tus voces en Proveedores, elige una y guarda la configuración.',
    );
  }
  const modelId = (overrides.modelId ?? settings.modelId).trim() || 'eleven_multilingual_v2';
  const payload: Record<string, unknown> = {
    text,
    model_id: modelId,
    voice_settings: { stability: 0.5, similarity_boost: 0.75 },
  };
  const languageCode = (overrides.languageCode ?? '').trim();
  if (languageCode && supportsLanguageCode(modelId)) {
    payload.language_code = languageCode;
  }
  let audioBytes: ArrayBuffer | null = null;
  let lastDetail = '';
  for (const format of ELEVENLABS_OUTPUT_FORMATS) {
    let response: Response;
    try {
      response = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=${format}`,
        {
          method: 'POST',
          headers: {
            'xi-api-key': apiKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        },
      );
    } catch {
      throw new Error(
        'No se pudo contactar a ElevenLabs. Revisa la conexión a internet o si el navegador bloqueó la solicitud.',
      );
    }
    if (response.ok) {
      audioBytes = await response.arrayBuffer();
      break;
    }
    if (response.status === 400 || response.status === 422) {
      lastDetail = await readErrorDetail(response);
      continue;
    }
    if (response.status === 402) {
      const detail = await readErrorDetail(response);
      const libraryBlocked = /library voices/i.test(detail);
      throw new Error(
        libraryBlocked
          ? `ElevenLabs bloqueó esta voz en el plan Free: las voces de la biblioteca (incluidas las de español latino) no se pueden usar por API. Escucha su muestra, elige una voz propia generada o usa Piper local con una voz es_MX. Detalle: ${detail}`
          : `ElevenLabs respondió HTTP 402. La cuenta no tiene créditos o el plan no permite esta voz. Detalle: ${detail || 'sin detalle'}`,
      );
    }
    await ensureOk(response, 'ElevenLabs');
  }
  if (!audioBytes) {
    throw new Error(
      `ElevenLabs no aceptó ningún formato MP3 disponible para esta cuenta. ${
        lastDetail ? `Detalle: ${lastDetail}` : 'Revisa el plan y la voz configurada.'
      }`,
    );
  }
  if (audioBytes.byteLength < 256) throw new Error('ElevenLabs no devolvió audio utilizable.');
  const wav = await decodeAudioToWav(audioBytes);
  return `data:audio/wav;base64,${toBase64(wav)}`;
}

export const VOICE_SAMPLE_TEXT = '¡Hola! Soy la directora Ceci. ¡Bienvenido a la Escuela Modelo!';

export async function testElevenLabsVoice(
  text = VOICE_SAMPLE_TEXT,
  overrides: ElevenLabsOverrides = {},
): Promise<string> {
  return synthesizeElevenLabs(text.trim() || VOICE_SAMPLE_TEXT, {
    languageCode: 'es',
    ...overrides,
  });
}

function piperVoiceFor(asset: AssetRecord): VoiceId {
  const settings = getProviderSettings().piper;
  const language = (asset.spec.language ?? 'es-MX').toLowerCase();
  return (language.startsWith('en') ? settings.englishVoiceId : settings.voiceId) as VoiceId;
}

async function synthesizePiper(text: string, voiceId: string): Promise<string> {
  if (!voiceId.trim()) {
    throw new Error('Falta la voz de Piper. Elige una voz en Proveedores y guarda la configuración.');
  }
  let tts: typeof import('@diffusionstudio/vits-web');
  try {
    tts = await import('@diffusionstudio/vits-web');
  } catch {
    throw new Error('No se pudo cargar el motor local de Piper en este navegador.');
  }
  try {
    const blob = await tts.predict({ text: text.slice(0, 1200), voiceId: voiceId as VoiceId });
    if (blob.size < 256) throw new Error('Piper no devolvió audio utilizable.');
    return blobToDataUrl(new Blob([blob], { type: 'audio/wav' }));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Piper local no pudo sintetizar la voz (${voiceId}). La primera vez descarga el modelo (~63 MB) y lo guarda en el navegador. Detalle: ${detail}`,
    );
  }
}

export async function testPiperVoice(
  text = VOICE_SAMPLE_TEXT,
  voiceId?: string,
): Promise<string> {
  return synthesizePiper(
    text.trim() || VOICE_SAMPLE_TEXT,
    voiceId ?? getProviderSettings().piper.voiceId,
  );
}

export async function downloadPiperVoice(
  voiceId: string,
  onProgress?: (loaded: number, total: number) => void,
): Promise<void> {
  const tts = await import('@diffusionstudio/vits-web');
  await tts.download(voiceId as VoiceId, (progress) => {
    onProgress?.(progress.loaded, progress.total);
  });
}

export async function piperStoredVoices(): Promise<string[]> {
  try {
    const tts = await import('@diffusionstudio/vits-web');
    return await tts.stored();
  } catch {
    return [];
  }
}

interface GeminiPart {
  text?: string;
  inlineData?: { mimeType?: string; data?: string };
}

interface GeminiPayload {
  candidates?: Array<{ content?: { parts?: GeminiPart[] }; finishReason?: string }>;
  promptFeedback?: { blockReason?: string };
}

async function generateGemini(prompt: string, aspectRatio: string): Promise<string> {
  const settings = getProviderSettings().gemini;
  const apiKey = settings.apiKey.trim();
  if (!apiKey) {
    throw new Error('Falta la API key de Gemini. Configúrala en la sección Proveedores y guarda.');
  }
  let response: Response;
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(settings.modelId)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            responseModalities: ['TEXT', 'IMAGE'],
            imageConfig: { aspectRatio },
          },
        }),
      },
    );
  } catch {
    throw new Error('No se pudo contactar a Gemini. Revisa la conexión o si el navegador bloqueó la solicitud.');
  }
  if (!response.ok) {
    if (response.status === 429) {
      const detail = await readErrorDetail(response);
      const freeTierBlocked = /free_tier|limit:\s*0|quota/i.test(detail);
      throw new Error(
        freeTierBlocked
          ? `Gemini alcanzó una cuota sin margen para imágenes. El plan gratuito suele tener límite 0 en modelos de imagen; activa facturación en Google AI Studio o usa Pollinations/PixelLab. Detalle: ${detail}`
          : `Gemini respondió HTTP 429 (límite de solicitudes). Espera unos minutos o usa otro proveedor. Detalle: ${detail || 'sin detalle'}`,
      );
    }
    await ensureOk(response, 'Gemini');
  }
  const payload = (await response.json()) as GeminiPayload;
  const parts = payload.candidates?.[0]?.content?.parts ?? [];
  const inline = parts.find((part) => part.inlineData?.data);
  if (!inline?.inlineData?.data) {
    const reason = payload.promptFeedback?.blockReason ?? payload.candidates?.[0]?.finishReason;
    throw new Error(
      `Gemini no devolvió una imagen${reason ? ` (${reason})` : ''}. Ajusta el prompt o revisa la cuota de la cuenta.`,
    );
  }
  const mime = inline.inlineData.mimeType ?? 'image/png';
  return `data:${mime};base64,${inline.inlineData.data}`;
}

interface PixelLabPayload {
  image?: { base64?: string };
  usage?: { usd?: number };
}

async function generatePixelLab(description: string, transparent = true): Promise<string> {
  const settings = getProviderSettings().pixellab;
  const token = settings.apiToken.trim();
  if (!token) {
    throw new Error('Falta el token de PixelLab. Configúralo en la sección Proveedores y guarda.');
  }
  const size = settings.style === 'bitforge' ? 128 : 192;
  let response: Response;
  try {
    response = await fetch(`https://api.pixellab.ai/v1/generate-image-${settings.style}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        description: description.slice(0, 600),
        image_size: { width: size, height: size },
        no_background: transparent,
        text_guidance_scale: 8,
      }),
    });
  } catch {
    throw new Error('No se pudo contactar a PixelLab. Revisa la conexión o si el navegador bloqueó la solicitud.');
  }
  if (!response.ok) {
    await ensureOk(response, 'PixelLab');
  }
  const payload = (await response.json()) as PixelLabPayload;
  const raw = payload.image?.base64;
  if (!raw) throw new Error('PixelLab no devolvió una imagen utilizable.');
  return raw.startsWith('data:') ? raw : `data:image/png;base64,${raw}`;
}

interface ScenarioJobPayload {
  job?: {
    jobId?: string;
    status?: string;
    metadata?: { assetIds?: string[] };
    result?: { assetIds?: string[]; assetId?: string };
    error?: string | { message?: string };
  };
}

async function scenarioHeaders(): Promise<HeadersInit> {
  const settings = getProviderSettings().scenario;
  const key = settings.apiKey.trim();
  const secret = settings.apiSecret.trim();
  if (!key || !secret) {
    throw new Error('Faltan la API key o el secreto de Scenario. Configúralos en Proveedores y guarda.');
  }
  return {
    Authorization: `Basic ${btoa(`${key}:${secret}`)}`,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
}

async function generateScenario(prompt: string): Promise<string> {
  const settings = getProviderSettings().scenario;
  const headers = await scenarioHeaders();
  let response: Response;
  try {
    response = await fetch(
      `https://api.cloud.scenario.com/v1/generate/custom/${encodeURIComponent(settings.modelId)}`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({ prompt, aspectRatio: '1:1' }),
      },
    );
  } catch {
    throw new Error('No se pudo contactar a Scenario. Revisa la conexión o si el navegador bloqueó la solicitud.');
  }
  if (!response.ok) {
    await ensureOk(response, 'Scenario');
  }
  const started = (await response.json()) as ScenarioJobPayload;
  const jobId = started.job?.jobId;
  if (!jobId) throw new Error('Scenario no devolvió un identificador de trabajo.');
  const deadline = Date.now() + 180_000;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    const poll = await fetch(`https://api.cloud.scenario.com/v1/jobs/${encodeURIComponent(jobId)}`, {
      headers,
    });
    if (!poll.ok) {
      await ensureOk(poll, 'Scenario');
    }
    const payload = (await poll.json()) as ScenarioJobPayload;
    const job = payload.job;
    if (job?.status === 'success') {
      const assetId =
        job.metadata?.assetIds?.[0] ?? job.result?.assetIds?.[0] ?? job.result?.assetId;
      if (!assetId) {
        throw new Error('Scenario completó el trabajo pero no devolvió un identificador de recurso.');
      }
      const assetResponse = await fetch(
        `https://api.cloud.scenario.com/v1/assets/${encodeURIComponent(assetId)}`,
        { headers },
      );
      if (!assetResponse.ok) {
        await ensureOk(assetResponse, 'Scenario');
      }
      const assetPayload = (await assetResponse.json()) as { asset?: { url?: string } };
      const url = assetPayload.asset?.url;
      if (!url) throw new Error('Scenario no devolvió la URL del recurso generado.');
      return url;
    }
    if (job?.status === 'failure' || job?.status === 'canceled') {
      const detail = typeof job.error === 'string' ? job.error : job.error?.message;
      throw new Error(`Scenario no pudo generar la imagen: ${detail ?? job.status}.`);
    }
  }
  throw new Error('Scenario tardó más de 3 minutos en generar la imagen. Revisa el trabajo en su panel.');
}

export async function testGeminiImage(prompt: string, aspectRatio = '1:1'): Promise<string> {
  return generateGemini(prompt.trim(), aspectRatio);
}

export async function testPixelLabImage(description: string): Promise<string> {
  return generatePixelLab(description.trim());
}

export async function testScenarioImage(prompt: string): Promise<string> {
  return urlToDataUrl(await generateScenario(prompt.trim()));
}

const IMAGE_KIND_HINTS: Partial<Record<AssetKind, string>> = {
  personaje: 'a single child character sprite in a neutral pose, full body',
  animacion: 'a character animation sprite sheet with clear separate frames',
  edificio: 'a modular school building exterior',
  interior: 'a top-down classroom interior tileset',
  tileset: 'a modular top-down tileset with seamless tiles',
  objeto: 'a single game object icon',
  vegetacion: 'game vegetation props, trees and bushes',
  mobiliario: 'classroom furniture props seen from above',
  icono: 'a simple game icon with a clear silhouette',
  interfaz: 'a game interface frame or HUD element',
  fondo: 'a wide background scene for a 2D game',
  decoracion: 'small decorative game props',
};

function providerImagePromptFor(asset: AssetRecord): string {
  const hint = IMAGE_KIND_HINTS[asset.kind] ?? 'a 2D game asset';
  return `${imagePromptFor(asset)} Asset type: ${hint}.`;
}

async function fetchWithTimeout(
  url: string,
  timeoutMs: number,
  init: RequestInit = {},
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface PollinationsOverrides {
  apiKey?: string;
  modelId?: string;
}

async function generatePollinations(
  prompt: string,
  width: number,
  height: number,
  overrides: PollinationsOverrides = {},
): Promise<string> {
  const settings = getProviderSettings().pollinations;
  const apiKey = (overrides.apiKey ?? settings.apiKey).trim();
  if (!apiKey) {
    throw new Error(
      'Pollinations ahora pide una API key gratuita. Créala en https://auth.pollinations.ai y guárdala en Proveedores.',
    );
  }
  const modelId = (overrides.modelId ?? settings.modelId).trim() || 'flux';
  const params = new URLSearchParams({
    width: String(width),
    height: String(height),
    model: modelId,
    nologo: 'true',
    safe: 'true',
    seed: String(Math.floor(Math.random() * 1_000_000_000)),
  });
  const url = `https://gen.pollinations.ai/image/${encodeURIComponent(prompt.slice(0, 1200))}?${params}`;
  const init: RequestInit = {
    headers: { Authorization: `Bearer ${apiKey}`, Accept: 'image/*' },
  };
  let lastDetail = '';
  for (let attempt = 0; attempt < 3; attempt += 1) {
    let response: Response;
    try {
      response = await fetchWithTimeout(url, 180_000, init);
    } catch {
      lastDetail = 'No se pudo contactar a Pollinations o la generación tardó más de 3 minutos.';
      if (attempt < 2) {
        await wait(4000);
        continue;
      }
      throw new Error(lastDetail);
    }
    if (response.ok) {
      const contentType = response.headers.get('content-type') ?? '';
      const blob = await response.blob();
      if (!contentType.startsWith('image/') || blob.size < 256) {
        throw new Error('Pollinations no devolvió una imagen utilizable. Intenta de nuevo o usa otro proveedor.');
      }
      return blobToDataUrl(blob);
    }
    lastDetail = await readErrorDetail(response);
    if (response.status === 401 || response.status === 403) {
      throw new Error(
        `Pollinations rechazó la API key (HTTP ${response.status}). Revísala en https://auth.pollinations.ai. Detalle: ${lastDetail || 'sin detalle'}`,
      );
    }
    if (response.status === 402) {
      throw new Error(
        `Pollinations respondió HTTP 402: la cuenta no tiene saldo de pollen o alcanzó su límite. Revisa tu saldo o usa PixelLab/Scenario. Detalle: ${lastDetail || 'sin detalle'}`,
      );
    }
    if ((response.status === 429 || response.status >= 500) && attempt < 2) {
      const retryAfter = Number(response.headers.get('retry-after')) || 6;
      await wait(Math.min(15, Math.max(3, retryAfter)) * 1000);
      continue;
    }
    await ensureOk(response, 'Pollinations');
  }
  throw new Error(`Pollinations no pudo generar la imagen. ${lastDetail ? `Detalle: ${lastDetail}` : ''}`.trim());
}

export async function testPollinationsImage(
  prompt: string,
  overrides: PollinationsOverrides = {},
): Promise<string> {
  return generatePollinations(prompt.trim(), 768, 512, overrides);
}

interface CloudflareOverrides {
  proxyUrl?: string;
  proxyToken?: string;
  modelId?: string;
}

interface CloudflareImagePayload {
  image?: string;
  result?: { image?: string };
  error?: string;
  message?: string;
}

function cloudflareImageData(value: string, modelId: string): string {
  const image = value.trim();
  if (!image) throw new Error('Cloudflare no devolvió una imagen utilizable.');
  if (image.startsWith('data:image/')) return image;
  const mime = modelId.includes('flux-1-schnell') ? 'image/jpeg' : 'image/png';
  return `data:${mime};base64,${image}`;
}

async function generateCloudflare(
  prompt: string,
  width: number,
  height: number,
  overrides: CloudflareOverrides = {},
): Promise<string> {
  const settings = getProviderSettings().cloudflare;
  const proxyUrl = (overrides.proxyUrl ?? settings.proxyUrl).trim();
  if (!proxyUrl) {
    throw new Error(
      'Falta la URL del Worker proxy de Cloudflare. El navegador no puede llamar api.cloudflare.com por CORS; despliega `workers/cloudflare-ai-image` y pega su URL en Proveedores.',
    );
  }
  if (!/^https?:\/\//i.test(proxyUrl)) {
    throw new Error('La URL del Worker proxy debe comenzar con http:// o https://.');
  }
  const modelId = (overrides.modelId ?? settings.modelId).trim();
  const token = (overrides.proxyToken ?? settings.proxyToken).trim();
  let response: Response;
  try {
    response = await fetchWithTimeout(proxyUrl, 180_000, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        model: modelId,
        prompt: prompt.slice(0, 2000),
        width,
        height,
        seed: Math.floor(Math.random() * 2_000_000_000),
      }),
    });
  } catch {
    throw new Error(
      'No se pudo contactar el Worker de Cloudflare. Revisa la URL, que el Worker esté desplegado y que permita el origen de esta app.',
    );
  }
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      const detail = await readErrorDetail(response);
      throw new Error(
        `El Worker rechazó la solicitud (HTTP ${response.status}). Revisa el token del proxy o los orígenes permitidos. Detalle: ${detail || 'sin detalle'}`,
      );
    }
    if (response.status === 429) {
      await ensureOk(response, 'Cloudflare Workers AI');
    }
    await ensureOk(response, 'Cloudflare Workers AI');
  }
  let payload: CloudflareImagePayload;
  try {
    payload = (await response.json()) as CloudflareImagePayload;
  } catch {
    throw new Error('El Worker de Cloudflare no devolvió JSON. Revisa que sea el Worker incluido en el repositorio.');
  }
  if (payload.error) {
    throw new Error(`Cloudflare Workers AI no pudo generar la imagen: ${payload.error}`);
  }
  const raw = payload.image ?? payload.result?.image;
  if (!raw) {
    throw new Error(
      `Cloudflare no devolvió una imagen. ${payload.message ?? 'Revisa que el modelo esté permitido y que el binding AI esté configurado.'}`,
    );
  }
  return cloudflareImageData(raw, modelId);
}

export async function testCloudflareImage(
  prompt: string,
  overrides: CloudflareOverrides = {},
): Promise<string> {
  return generateCloudflare(prompt.trim(), 768, 512, overrides);
}

const elevenLabsAudio: ProviderAdapter = {
  id: 'elevenlabs',
  label: 'ElevenLabs (voz reutilizable)',
  media: 'audio',
  get model() {
    return getProviderSettings().elevenlabs.modelId;
  },
  get available() {
    const settings = getProviderSettings().elevenlabs;
    return settings.apiKey.trim().length > 0 && settings.voiceId.trim().length > 0;
  },
  get notes() {
    const settings = getProviderSettings().elevenlabs;
    if (!settings.apiKey.trim()) {
      return 'Configura la API key en Proveedores para generar voces reales. Al guardarla podrás reutilizar la misma voz en todos los recursos hablados.';
    }
    if (!settings.voiceId.trim()) {
      return 'Carga tus voces en Proveedores y elige una. En el plan Free, las voces de la biblioteca están bloqueadas por API; usa una voz creada con Voice Design o una voz clonada propia.';
    }
    return `Lee la descripción del recurso con la voz ${settings.voiceId}. Usa la misma voz en cada recurso para mantener consistencia entre saludos, diálogos e instrucciones. Las voces de biblioteca pueden ser rechazadas en el plan Free. Con Turbo/Flash se envía language_code es/en para forzar la pronunciación; el acento nativo de la voz no cambia.`;
  },
  estimate(asset) {
    const text = spokenTextFor(asset);
    return { credits: Math.max(1, Math.ceil(text.length / 100)), estimatedCostMxn: 0 };
  },
  async generate(asset) {
    const settings = getProviderSettings().elevenlabs;
    if (!TTS_KINDS.includes(asset.kind)) {
      throw new Error(
        'ElevenLabs genera voz, diálogos, instrucciones y reacciones. Usa el sintetizador local para efectos, ambiente y música.',
      );
    }
    const text = spokenTextFor(asset);
    if (!text) throw new Error('El recurso no tiene texto para leer en su descripción.');
    const dataUrl = await synthesizeElevenLabs(text, {
      languageCode: languageCodeForAsset(asset),
    });
    return {
      fileOriginal: dataUrl,
      fileProcessed: dataUrl,
      format: 'wav',
      notes: `Voz generada con ElevenLabs (${settings.voiceId}) y convertida a WAV de 16 bits. Texto de ${text.length} caracteres reutilizable en otros recursos.`,
    };
  },
};

const piperAudio: ProviderAdapter = {
  id: 'piper-local',
  label: 'Piper local (voz gratis, sin cuenta)',
  media: 'audio',
  get model() {
    const settings = getProviderSettings().piper;
    return `piper ${settings.voiceId} / ${settings.englishVoiceId}`;
  },
  get available() {
    return true;
  },
  get notes() {
    const settings = getProviderSettings().piper;
    return `Sintetiza voz en el navegador con modelos Piper (español: ${settings.voiceId}; inglés: ${settings.englishVoiceId}). La primera generación descarga ~63 MB por voz y la guarda en el navegador; después funciona sin conexión y sin costo.`;
  },
  estimate: () => ({ credits: 0, estimatedCostMxn: 0 }),
  async generate(asset) {
    if (!TTS_KINDS.includes(asset.kind)) {
      throw new Error(
        'Piper local genera voz, diálogos, instrucciones y reacciones. Usa el sintetizador local para efectos, ambiente y música.',
      );
    }
    const text = spokenTextFor(asset);
    if (!text) throw new Error('El recurso no tiene texto para leer en su descripción.');
    const voiceId = piperVoiceFor(asset);
    const dataUrl = await synthesizePiper(text, voiceId);
    return {
      fileOriginal: dataUrl,
      fileProcessed: dataUrl,
      format: 'wav',
      notes: `Voz Piper local (${voiceId}) en WAV mono de 16 bits. Sin costo ni cuenta; el modelo vive en el almacenamiento del navegador.`,
    };
  },
};

const pollinationsImage: ProviderAdapter = {
  id: 'pollinations',
  label: 'Pollinations (imágenes con clave gratis)',
  media: 'imagen',
  get model() {
    return `pollinations-${getProviderSettings().pollinations.modelId}`;
  },
  get available() {
    return getProviderSettings().pollinations.apiKey.trim().length > 0;
  },
  get notes() {
    const settings = getProviderSettings().pollinations;
    if (!settings.apiKey.trim()) {
      return 'Pollinations ahora exige una API key gratuita. Créala en https://auth.pollinations.ai y guárdala en Proveedores. Sirve para fondos, edificios, objetos y decoración; para personajes usa PixelLab.';
    }
    return `Genera con el modelo ${settings.modelId} de Pollinations. La clave se guarda solo en este navegador y la generación consume tu saldo de pollen. Evita escribir datos personales en el prompt.`;
  },
  estimate: () => ({ credits: 0, estimatedCostMxn: 0 }),
  async generate(asset) {
    const width = asset.spec.width ?? 1024;
    const height = asset.spec.height ?? 1024;
    const raw = await generatePollinations(providerImagePromptFor(asset), width, height);
    const processed = await normalizeImage(raw, asset);
    const size = asset.spec.width && asset.spec.height ? `${asset.spec.width}×${asset.spec.height}` : 'original';
    return {
      fileOriginal: raw,
      fileProcessed: processed,
      format: 'png',
      notes: `Imagen de Pollinations ajustada a ${size}${asset.spec.transparent ? ' con recorte del fondo plano' : ''}. Revisa el encuadre antes de aprobar.`,
    };
  },
};

const cloudflareImage: ProviderAdapter = {
  id: 'cloudflare',
  label: 'Cloudflare Workers AI (imágenes)',
  media: 'imagen',
  get model() {
    return getProviderSettings().cloudflare.modelId;
  },
  get available() {
    return getProviderSettings().cloudflare.proxyUrl.trim().length > 0;
  },
  get notes() {
    const settings = getProviderSettings().cloudflare;
    if (!settings.proxyUrl.trim()) {
      return 'Cloudflare bloquea las llamadas desde el navegador por CORS. Despliega el Worker de `workers/cloudflare-ai-image` y pega su URL en Proveedores.';
    }
    return `Genera con ${settings.modelId} a través de tu Worker. FLUX.1 schnell usa la cuota diaria de Workers AI; Lucid Origin es un modelo partner de pago por uso. La imagen se ajusta a la especificación del recurso.`;
  },
  estimate: () => ({ credits: 1, estimatedCostMxn: 0 }),
  async generate(asset) {
    const width = asset.spec.width ?? 1024;
    const height = asset.spec.height ?? 1024;
    const raw = await generateCloudflare(providerImagePromptFor(asset), width, height);
    const processed = await normalizeImage(raw, asset);
    const size = asset.spec.width && asset.spec.height ? `${asset.spec.width}×${asset.spec.height}` : 'original';
    return {
      fileOriginal: raw,
      fileProcessed: processed,
      format: 'png',
      notes: `Imagen de Cloudflare Workers AI (${getProviderSettings().cloudflare.modelId}) ajustada a ${size}${asset.spec.transparent ? ' con recorte del fondo plano' : ''}. Revisa el encuadre antes de aprobar.`,
    };
  },
};

const geminiImage: ProviderAdapter = {
  id: 'gemini',
  label: 'Google Gemini (imágenes)',
  media: 'imagen',
  get model() {
    return getProviderSettings().gemini.modelId;
  },
  get available() {
    return getProviderSettings().gemini.apiKey.trim().length > 0;
  },
  get notes() {
    const settings = getProviderSettings().gemini;
    if (!settings.apiKey.trim()) {
      return 'Configura la API key de Google AI Studio en Proveedores. El plan gratuito de Gemini suele tener cuota 0 para imágenes; si aparece HTTP 429, activa facturación o usa Pollinations/PixelLab.';
    }
    return `Genera con ${settings.modelId}. La imagen se redimensiona a la especificación del recurso y se recorta el fondo plano cuando se exige transparencia. La generación de imágenes de Gemini normalmente requiere facturación, incluso con clave gratuita.`;
  },
  estimate: () => ({ credits: 1, estimatedCostMxn: 0 }),
  async generate(asset) {
    const raw = await generateGemini(
      imagePromptFor(asset),
      aspectRatioFor(asset.spec.width, asset.spec.height),
    );
    const processed = await normalizeImage(raw, asset);
    const size = asset.spec.width && asset.spec.height ? `${asset.spec.width}×${asset.spec.height}` : 'original';
    return {
      fileOriginal: raw,
      fileProcessed: processed,
      format: 'png',
      notes: `Imagen de Gemini ajustada a ${size}${asset.spec.transparent ? ' con recorte del fondo plano' : ''}. Revisar estilo y encuadre antes de aprobar.`,
    };
  },
};

const pixelLabImage: ProviderAdapter = {
  id: 'pixellab',
  label: 'PixelLab (pixel art)',
  media: 'imagen',
  get model() {
    return `pixellab-${getProviderSettings().pixellab.style}`;
  },
  get available() {
    return getProviderSettings().pixellab.apiToken.trim().length > 0;
  },
  get notes() {
    const settings = getProviderSettings().pixellab;
    if (!settings.apiToken.trim()) {
      return 'Configura el token de PixelLab en Proveedores para generar sprites y escenarios en pixel art con transparencia nativa.';
    }
    return `Estilo ${settings.style}: genera pixel art con fondo transparente y lo escala sin suavizado hasta el tamaño de la especificación. Cada imagen consume créditos de PixelLab.`;
  },
  estimate: () => ({ credits: 1, estimatedCostMxn: 0 }),
  async generate(asset) {
    const raw = await generatePixelLab(imagePromptFor(asset), asset.spec.transparent === true);
    const processed = await normalizeImage(raw, asset, { pixelArt: true });
    const size = asset.spec.width && asset.spec.height ? `${asset.spec.width}×${asset.spec.height}` : 'original';
    return {
      fileOriginal: raw,
      fileProcessed: processed,
      format: 'png',
      notes: `Pixel art generado con PixelLab y escalado a ${size} con muestreo por vecino más cercano para conservar los píxeles.`,
    };
  },
};

const scenarioImage: ProviderAdapter = {
  id: 'scenario',
  label: 'Scenario (modelos hospedados)',
  media: 'imagen',
  get model() {
    return getProviderSettings().scenario.modelId;
  },
  get available() {
    const settings = getProviderSettings().scenario;
    return settings.apiKey.trim().length > 0 && settings.apiSecret.trim().length > 0;
  },
  get notes() {
    const settings = getProviderSettings().scenario;
    if (!settings.apiKey.trim() || !settings.apiSecret.trim()) {
      return 'Scenario usa autenticación básica con API key y secreto. Configúralos en Proveedores y elige un modelo compatible con generación de imágenes.';
    }
    return `Genera con ${settings.modelId} y consulta el trabajo hasta que termina. Usa el ID exacto del modelo tal como aparece en Scenario (empieza con «model_»).`;
  },
  estimate: () => ({ credits: 1, estimatedCostMxn: 0 }),
  async generate(asset) {
    const url = await generateScenario(imagePromptFor(asset));
    let raw: string;
    try {
      raw = await urlToDataUrl(url);
    } catch (error) {
      return {
        fileOriginal: url,
        fileProcessed: url,
        format: 'png',
        notes: `Imagen generada en Scenario (${url}). No se pudo descargar al navegador para ajustarla: ${(error as Error).message}`,
      };
    }
    const processed = await normalizeImage(raw, asset);
    const size = asset.spec.width && asset.spec.height ? `${asset.spec.width}×${asset.spec.height}` : 'original';
    return {
      fileOriginal: raw,
      fileProcessed: processed,
      format: 'png',
      notes: `Imagen generada con Scenario (${getProviderSettings().scenario.modelId}) y ajustada a ${size}. El trabajo tardó hasta 3 minutos en completarse.`,
    };
  },
};

function unavailable(
  id: string,
  label: string,
  media: MediaType,
  notes: string,
): ProviderAdapter {
  return {
    id,
    label,
    media,
    model: 'sin-configurar',
    available: false,
    notes,
    estimate: () => ({ credits: 0, estimatedCostMxn: 0 }),
    async generate() {
      throw new Error('Proveedor no configurado. Conecta una cuenta o API antes de generar.');
    },
  };
}

export const PROVIDERS: ProviderAdapter[] = [
  simulatedVisual,
  pixelLabImage,
  cloudflareImage,
  pollinationsImage,
  geminiImage,
  scenarioImage,
  unavailable(
    'comfyui-cloud',
    'ComfyUI en la nube',
    'imagen',
    'Alternativa open source alojada. Solo se habilitará si existe una opción gratuita o de bajo costo y no usa la GPU local.',
  ),
  elevenLabsAudio,
  piperAudio,
  simulatedAudio,
  unavailable(
    'sfx-library',
    'Biblioteca de efectos',
    'audio',
    'Biblioteca de sonidos con licencias compatibles. Verificar atribución y procedencia antes de publicar.',
  ),
];

export function providerById(id: string): ProviderAdapter | undefined {
  return PROVIDERS.find((provider) => provider.id === id);
}

export function providersForMedia(media: MediaType): ProviderAdapter[] {
  return PROVIDERS.filter((provider) => provider.media === media);
}

export function providersForAsset(asset: AssetRecord): ProviderAdapter[] {
  const providers = providersForMedia(asset.media);
  if (asset.media === 'audio' && !TTS_KINDS.includes(asset.kind)) {
    return providers.filter(
      (provider) => provider.id !== elevenLabsAudio.id && provider.id !== piperAudio.id,
    );
  }
  return providers;
}
