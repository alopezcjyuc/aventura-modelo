import { registerImageWords, type ImageWord } from './questions';

export interface WordPackContent {
  imageWords: ImageWord[];
}

/** Valida sin zod: el contenido llega del pack descargado, que es dato externo. */
export function parseWordPackContent(raw: unknown): WordPackContent {
  const content = (raw ?? {}) as { imageWords?: unknown };
  const list = Array.isArray(content.imageWords) ? content.imageWords : [];
  const imageWords: ImageWord[] = [];
  for (const entry of list) {
    if (!entry || typeof entry !== 'object') continue;
    const { word, emoji } = entry as { word?: unknown; emoji?: unknown };
    if (typeof word !== 'string' || !word.trim()) continue;
    if (typeof emoji !== 'string' || !emoji.trim()) continue;
    imageWords.push({ word: word.trim(), emoji: emoji.trim() });
  }
  return { imageWords };
}

/** Suma las palabras del pack al banco del juego; devuelve cuántas eran nuevas. */
export function applyWordPackContent(raw: unknown): number {
  return registerImageWords(parseWordPackContent(raw).imageWords);
}

export const WORD_PACK_ID = 'lenguaje-2';
export const STORY_PACK_ID = 'cuentos';

export interface PackInfo {
  id: string;
  name: string;
  description: string;
  games: string[];
}

/** Packs publicados que el juego puede descargar; el id coincide con su carpeta. */
export const PACK_CATALOG: PackInfo[] = [
  {
    id: WORD_PACK_ID,
    name: 'Lenguaje II · Palabras nuevas',
    description: 'Diez palabras con imagen para la Biblioteca y El libro mágico.',
    games: ['mg-lectura-biblioteca', 'mg-lectura-imagenes'],
  },
  {
    id: STORY_PACK_ID,
    name: 'Cuentos ilustrados',
    description: 'Las 55 escenas de cuentos clásicos y del taller para leer sin conexión.',
    games: [],
  },
];

export function packInfoById(id: string): PackInfo | undefined {
  return PACK_CATALOG.find((pack) => pack.id === id);
}
