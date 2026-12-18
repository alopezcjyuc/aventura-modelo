import type { UiIconId } from '@aventura/shared-types';

/**
 * Juegos recreativos del patio (Fase 10). Cada uno vive en una escena propia
 * que se dibuja por código: sin pantallas de fallo, sin cronómetro y sin
 * assets pesados. Su id también forma el minijuego `mg-<id>`.
 */
export interface PatioGame {
  id: string;
  name: string;
  description: string;
  icon: UiIconId;
  sceneKey: string;
  prompt: string;
  /** Juego de exploración que se juega dentro de WorldScene, sin escena propia. */
  inWorld?: boolean;
}

export const PATIO_GAMES: PatioGame[] = [
  {
    id: 'pt-burbujas',
    name: 'Burbujas mágicas',
    description: 'Toca las burbujas para reventarlas a tu ritmo.',
    icon: 'bubble',
    sceneKey: 'Bubbles',
    prompt: 'Toca las burbujas para reventarlas.',
  },
  {
    id: 'pt-carrera',
    name: 'Carrera de obstáculos',
    description: 'Salta los obstáculos del circuito y llega a la meta.',
    icon: 'run',
    sceneKey: 'ObstacleRace',
    prompt: 'Toca para saltar los obstáculos.',
  },
  {
    id: 'pt-pelota',
    name: 'La pelota viajera',
    description: 'Apunta con un toque y lanza la pelota a los aros.',
    icon: 'ball',
    sceneKey: 'Pelota',
    prompt: 'Toca hacia dónde quieres lanzar la pelota.',
  },
  {
    id: 'pt-rayuela',
    name: 'Rayuela mágica',
    description: 'Toca el cuadro que brilla y salta hasta el cielo.',
    icon: 'hopscotch',
    sceneKey: 'Rayuela',
    prompt: 'Es tu turno: toca el cuadro que brilla.',
  },
  {
    id: 'pt-torre',
    name: 'La torre más alta',
    description: 'Coloca bloques uno sobre otro y haz la torre más alta.',
    icon: 'tower',
    sceneKey: 'Torre',
    prompt: 'Toca para colocar un bloque.',
  },
  {
    id: 'pt-escondite',
    name: 'El escondite',
    description: 'Busca los objetos escondidos por la escuela.',
    icon: 'search',
    sceneKey: 'World',
    inWorld: true,
    prompt: 'Explora la escuela y encuentra los objetos escondidos.',
  },
];

export const PATIO_GAME_BY_ID: Record<string, PatioGame> = Object.fromEntries(
  PATIO_GAMES.map((game) => [game.id, game]),
);
