import Phaser from 'phaser';

export interface AssetPackEntry {
  id: string;
  kind: string;
  name?: string;
  gameLocation?: string;
  file?: string;
  text?: string;
  description?: string;
  spec?: { language?: string };
}

interface AssetPack {
  schemaVersion?: number;
  entries?: AssetPackEntry[];
}

// Sube este sufijo al reemplazar el paquete para que un service worker viejo no sirva el manifest anterior.
const PACK_URL = (() => {
  const url = new URL('assets/manifest.json', document.baseURI);
  url.searchParams.set('v', '11');
  return url.toString();
})();
let packPromise: Promise<AssetPack | null> | null = null;
let audioTextPromise: Promise<Map<string, string>> | null = null;

function normalizeSpokenText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[«»“”"'’`.,!?¡¿:;()\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function loadAssetPack(): Promise<AssetPack | null> {
  if (!packPromise) {
    packPromise = fetch(PACK_URL, { cache: 'no-store' })
      .then((response) => (response.ok ? (response.json() as Promise<AssetPack>) : null))
      .catch(() => null);
  }
  return packPromise;
}

export async function findPackEntry(id: string): Promise<AssetPackEntry | null> {
  const pack = await loadAssetPack();
  return pack?.entries?.find((entry) => entry.id === id) ?? null;
}

/** Resuelve un recurso de audio: data URI embebido o archivo del paquete. */
function resolveAudio(file: string | undefined): string | null {
  if (!file) return null;
  if (file.startsWith('data:audio/')) return file;
  if (/^assets\//.test(file)) return new URL(file, document.baseURI).toString();
  return null;
}

export async function findPackAudio(id: string): Promise<string | null> {
  const entry = await findPackEntry(id);
  return resolveAudio(entry?.file);
}

function audioTextIndex(): Promise<Map<string, string>> {
  if (!audioTextPromise) {
    audioTextPromise = loadAssetPack().then((pack) => {
      const index = new Map<string, string>();
      for (const entry of pack?.entries ?? []) {
        const url = resolveAudio(entry.file);
        if (!url) continue;
        const text = (entry.text ?? entry.description ?? '').trim();
        if (!text) continue;
        const key = normalizeSpokenText(text);
        if (key && !index.has(key)) index.set(key, url);
      }
      return index;
    });
  }
  return audioTextPromise;
}

export async function findPackAudioForText(text: string): Promise<string | null> {
  const key = normalizeSpokenText(text);
  if (!key) return null;
  const index = await audioTextIndex();
  return index.get(key) ?? null;
}

// Caché por URL: evita descargar y decodificar el mismo data URI (6 MB) más de una vez.
const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadImage(url: string): Promise<HTMLImageElement> {
    const cached = imageCache.get(url);
    if (cached) return cached;
    const pending = new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('No se pudo decodificar un recurso del paquete.'));
      element.src = url;
    });
    imageCache.set(url, pending);
    return pending;
  }

export async function addPackTexture(
    scene: Phaser.Scene,
    entry: AssetPackEntry,
  ): Promise<string | null> {
    const key = `pack-${entry.id}`;
    if (scene.textures.exists(key)) return key;
    if (!entry.file || !entry.file.startsWith('data:image/')) return null;
    const image = await loadImage(entry.file);
    scene.textures.addImage(key, image);
    return key;
  }
