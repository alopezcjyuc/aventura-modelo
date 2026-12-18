import { getPackState } from '@aventura/data-store';
import { STORY_PACK_ID } from '@aventura/game-data';
import { ensurePack, type PackProgress } from '../packs';

let packReady = false;

export function markStoryPackReady(value: boolean): void {
  packReady = value;
}

export function isStoryPackReady(): boolean {
  return packReady;
}

/** URL de una escena de cuento; si el pack no está listo usa el marcador base. */
export function storySceneUrl(sceneId: string, ready = packReady): string {
  const base = typeof document === 'undefined' ? 'http://localhost/' : document.baseURI;
  const file = ready
    ? `packs/${STORY_PACK_ID}/story/${sceneId}.webp`
    : 'assets/story-placeholder.svg';
  return new URL(file, base).toString();
}

export async function checkStoryPackInstalled(): Promise<boolean> {
  const state = await getPackState(STORY_PACK_ID).catch(() => undefined);
  packReady = Boolean(state);
  return packReady;
}

/** Descarga (o reutiliza) el pack de cuentos y marca su disponibilidad. */
export async function ensureStoryPack(onProgress?: PackProgress): Promise<boolean> {
  try {
    const result = await ensurePack(STORY_PACK_ID, onProgress);
    packReady = Boolean(result.manifest);
    return packReady;
  } catch (error) {
    console.warn('[packs] El pack de cuentos no está disponible; se usan marcadores.', error);
    packReady = false;
    return false;
  }
}
