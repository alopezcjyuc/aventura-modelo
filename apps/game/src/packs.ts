import { PackManifestSchema, type PackManifest } from '@aventura/shared-types';
import { getPackState, savePackState } from '@aventura/data-store';
import { applyWordPackContent, WORD_PACK_ID } from '@aventura/game-data';

export interface PackLoadResult {
  manifest: PackManifest;
  downloaded: boolean;
}

export type PackProgress = (done: number, total: number) => void;

function packUrl(id: string, file: string): URL {
  return new URL(`packs/${id}/${file}`, document.baseURI);
}

/**
 * Descarga (o reutiliza) un pack: lee su `pack.json`, pide cada archivo para que
 * el service worker lo guarde y registra el estado local. Sin conexión lanza; el
 * llamador decide el respaldo.
 */
export async function ensurePack(id: string, onProgress?: PackProgress): Promise<PackLoadResult> {
  const manifestResponse = await fetch(packUrl(id, 'pack.json'), { cache: 'no-store' });
  if (!manifestResponse.ok) {
    throw new Error(`No se pudo leer el paquete ${id} (${manifestResponse.status}).`);
  }
  const manifest = PackManifestSchema.parse(await manifestResponse.json());
  if (manifest.id !== id) {
    throw new Error(`El paquete en packs/${id} declara otro id.`);
  }

  const files = [...manifest.assets, ...manifest.audio];
  const total = files.length + 1;
  let done = 1;
  onProgress?.(done, total);

  const stored = await getPackState(id);
  if (stored && stored.hash === manifest.hash && stored.version === manifest.version) {
    return { manifest, downloaded: false };
  }

  // Varias descargas en paralelo: el SW las guarda y el pack queda listo antes.
  const concurrency = Math.min(6, files.length);
  let index = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    for (;;) {
      const current = index;
      index += 1;
      if (current >= files.length) return;
      const file = files[current];
      const response = await fetch(packUrl(id, file));
      if (!response.ok) {
        throw new Error(`No se pudo descargar ${file} del paquete ${id} (${response.status}).`);
      }
      // Consume el cuerpo para que la respuesta quede completa en la caché del SW.
      await response.arrayBuffer();
      done += 1;
      onProgress?.(done, total);
    }
  });
  await Promise.all(workers);

  await savePackState({
    id,
    version: manifest.version,
    bytes: manifest.bytes,
    hash: manifest.hash,
    downloadedAt: Date.now(),
  });
  return { manifest, downloaded: true };
}

/** Suma al juego las palabras del pack; con cualquier fallo se queda el banco base. */
export async function loadWordPack(): Promise<boolean> {
  try {
    const { manifest } = await ensurePack(WORD_PACK_ID);
    applyWordPackContent(manifest.content);
    return true;
  } catch (error) {
    console.warn('[packs] El pack de palabras no está disponible; se usa el banco base.', error);
    return false;
  }
}
