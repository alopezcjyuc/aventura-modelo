import type { MinigameDefinition } from '@aventura/shared-types';
import { ACTIVITIES } from './activities';
import { PATIO_GAMES } from './patio';

/**
 * Registro de minijuegos educativos: cada actividad ya viva se expone con el
 * mismo id, habilidades y renderizador de preguntas. Agregar un juego nuevo
 * implica sumar su definición aquí sin tocar el núcleo de ActivityScene.
 */
export const EDUCATIONAL_MINIGAMES: MinigameDefinition[] = ACTIVITIES.map((activity) => ({
  id: `mg-${activity.id}`,
  title: activity.name,
  category: 'educational',
  area: activity.area,
  skills: activity.skills,
  renderer: activity.kind,
  pack: 'base',
  levels: 3,
  assets: [],
  audio: [],
}));

/** Juegos recreativos del patio: escena propia, sin habilidades ni niveles. */
export const RECREATIONAL_MINIGAMES: MinigameDefinition[] = PATIO_GAMES.map((game) => ({
  id: `mg-${game.id}`,
  title: game.name,
  category: 'recreational',
  area: 'recreacion',
  skills: [],
  renderer: 'scene',
  sceneKey: game.sceneKey,
  pack: 'base',
  levels: 1,
  assets: [],
  audio: [],
}));

export const MINIGAMES: MinigameDefinition[] = [
  ...EDUCATIONAL_MINIGAMES,
  ...RECREATIONAL_MINIGAMES,
];

export function minigameById(id: string): MinigameDefinition | undefined {
  return MINIGAMES.find((game) => game.id === id);
}

/** Falla temprano si dos juegos comparten id, escena o paquete mal formado. */
export function assertMinigameCatalog(games: MinigameDefinition[] = MINIGAMES): void {
  const ids = new Set<string>();
  for (const game of games) {
    if (ids.has(game.id)) throw new Error(`Minijuego duplicado: ${game.id}`);
    ids.add(game.id);
    if (game.category === 'recreational' && !game.sceneKey) {
      throw new Error(`Minijuego recreativo sin escena: ${game.id}`);
    }
    if (game.renderer === 'scene' && !game.sceneKey) {
      throw new Error(`Renderizador de escena sin sceneKey: ${game.id}`);
    }
    if (!Number.isInteger(game.levels) || game.levels < 1 || game.levels > 4) {
      throw new Error(`Nivel inválido en ${game.id}`);
    }
  }
}
