import { ROUTE_DIRECTIONS } from '@aventura/shared-types';
import type {
  ActivityDefinition,
  ActivityKind,
  MeasureItem,
  Question,
  QuestionOption,
  RouteCell,
  RouteDirection,
  RoutinePeriod,
  RoutineStep,
  ShapeId,
} from '@aventura/shared-types';
import { ACTIVITY_BY_ID } from './activities';

export type Rng = () => number;

export function mulberry32(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: Rng, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const target = Math.floor(rng() * (index + 1));
    [copy[index], copy[target]] = [copy[target], copy[index]];
  }
  return copy;
}

function sample<T>(rng: Rng, items: readonly T[], count: number): T[] {
  return shuffle(rng, items).slice(0, count);
}

function randomInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function clampLevel(level: number): number {
  return Math.max(1, Math.min(4, Math.round(level)));
}

let questionCounter = 0;

function questionId(kind: ActivityKind, rng: Rng): string {
  questionCounter += 1;
  return `${kind}-${questionCounter}-${Math.floor(rng() * 1_000_000).toString(36)}`;
}

const VOWELS = ['A', 'E', 'I', 'O', 'U'];
const ALL_LETTERS = [...VOWELS, 'B', 'C', 'D', 'F', 'G', 'L', 'M', 'N', 'P', 'R', 'S', 'T'];

const LETTER_POOLS = [
  [...VOWELS],
  [...VOWELS, 'M', 'P', 'S', 'L'],
  [...VOWELS, 'M', 'P', 'S', 'L', 'C', 'G', 'F', 'B'],
  ALL_LETTERS,
];

interface SoundWord {
  letter: string;
  word: string;
  emoji: string;
}

const SOUND_WORDS: SoundWord[] = [
  { letter: 'A', word: 'abeja', emoji: '🐝' },
  { letter: 'E', word: 'estrella', emoji: '⭐' },
  { letter: 'I', word: 'isla', emoji: '🏝️' },
  { letter: 'O', word: 'oso', emoji: '🐻' },
  { letter: 'U', word: 'uva', emoji: '🍇' },
  { letter: 'M', word: 'manzana', emoji: '🍎' },
  { letter: 'P', word: 'pato', emoji: '🦆' },
  { letter: 'S', word: 'sol', emoji: '☀️' },
  { letter: 'L', word: 'luna', emoji: '🌙' },
  { letter: 'C', word: 'casa', emoji: '🏠' },
  { letter: 'G', word: 'gato', emoji: '🐱' },
  { letter: 'F', word: 'flor', emoji: '🌸' },
  { letter: 'B', word: 'barco', emoji: '⛵' },
  { letter: 'T', word: 'taza', emoji: '☕' },
  { letter: 'R', word: 'ratón', emoji: '🐭' },
];

interface DetectiveWord extends SoundWord {
  /** Pista que describe la palabra sin nombrarla. */
  clue: string;
}

// PRD 3.0 LM-01: banco ampliado con pistas para «Detective de sonidos».
const DETECTIVE_WORDS: DetectiveWord[] = [
  // Nivel 1: vocales.
  { letter: 'A', word: 'abeja', emoji: '🐝', clue: 'Vuelo entre las flores y hago miel.' },
  { letter: 'A', word: 'avión', emoji: '✈️', clue: 'Vuela por el cielo y lleva pasajeros.' },
  { letter: 'E', word: 'estrella', emoji: '⭐', clue: 'Brilla en el cielo cuando es de noche.' },
  { letter: 'E', word: 'elefante', emoji: '🐘', clue: 'Es enorme, gris y tiene una trompa larga.' },
  { letter: 'I', word: 'isla', emoji: '🏝️', clue: 'Es tierra rodeada de agua y mar.' },
  { letter: 'I', word: 'iguana', emoji: '🦎', clue: 'Es un reptil verde que toma el sol.' },
  { letter: 'O', word: 'oso', emoji: '🐻', clue: 'Es peludo, grande y le encanta la miel.' },
  { letter: 'O', word: 'ojo', emoji: '👁️', clue: 'Con él ves los colores y las formas.' },
  { letter: 'U', word: 'uva', emoji: '🍇', clue: 'Es pequeña, morada y viene en racimo.' },
  { letter: 'U', word: 'uniforme', emoji: '👕', clue: 'Lo usas para ir a la escuela.' },
  // Nivel 2: se suman M, P, S y L.
  { letter: 'M', word: 'manzana', emoji: '🍎', clue: 'Es una fruta redonda, roja o verde.' },
  { letter: 'M', word: 'mariposa', emoji: '🦋', clue: 'Tiene alas de colores y vuela entre flores.' },
  { letter: 'P', word: 'pato', emoji: '🦆', clue: 'Nada en el estanque y dice cuac.' },
  { letter: 'P', word: 'pelota', emoji: '⚽', clue: 'Rueda y sirve para jugar.' },
  { letter: 'S', word: 'sol', emoji: '☀️', clue: 'Sale de día y nos da calor.' },
  { letter: 'S', word: 'sandía', emoji: '🍉', clue: 'Es fruta grande, verde por fuera y roja por dentro.' },
  { letter: 'L', word: 'luna', emoji: '🌙', clue: 'Sale de noche y cambia de forma.' },
  { letter: 'L', word: 'lápiz', emoji: '✏️', clue: 'Sirve para escribir y dibujar.' },
  // Nivel 3: se suman C, G, F y B.
  { letter: 'C', word: 'casa', emoji: '🏠', clue: 'Tiene puertas y ventanas, y allí vive tu familia.' },
  { letter: 'C', word: 'conejo', emoji: '🐰', clue: 'Tiene orejas largas y salta.' },
  { letter: 'C', word: 'caballo', emoji: '🐴', clue: 'Galopa rápido y dice jiiii.' },
  { letter: 'G', word: 'gato', emoji: '🐱', clue: 'Maúlla y le gusta dormir al sol.' },
  { letter: 'G', word: 'girasol', emoji: '🌻', clue: 'Es una flor enorme que mira al sol.' },
  { letter: 'F', word: 'flor', emoji: '🌸', clue: 'Tiene pétalos y huele muy rico.' },
  { letter: 'F', word: 'foca', emoji: '🦭', clue: 'Vive en el mar y nada con sus aletas.' },
  { letter: 'B', word: 'barco', emoji: '⛵', clue: 'Navega sobre las olas del mar.' },
  { letter: 'B', word: 'ballena', emoji: '🐋', clue: 'Es el animal más grande del mar.' },
  // Nivel 4: todas las letras.
  { letter: 'T', word: 'taza', emoji: '☕', clue: 'Sirve para tomar leche o chocolate caliente.' },
  { letter: 'T', word: 'tortuga', emoji: '🐢', clue: 'Camina despacio y lleva su casa a cuestas.' },
  { letter: 'T', word: 'tren', emoji: '🚂', clue: 'Corre sobre rieles y hace chuu chuu.' },
  { letter: 'R', word: 'ratón', emoji: '🐭', clue: 'Es pequeño, gris y le encanta el queso.' },
  { letter: 'R', word: 'reloj', emoji: '⏰', clue: 'Tiene manecillas y te dice la hora.' },
  { letter: 'R', word: 'rana', emoji: '🐸', clue: 'Salta y dice croac.' },
  { letter: 'D', word: 'dado', emoji: '🎲', clue: 'Tiene puntos y se usa para jugar.' },
  { letter: 'N', word: 'nube', emoji: '☁️', clue: 'Es blanca o gris y flota en el cielo.' },
];

interface MarketProduct {
  emoji: string;
  plural: string;
  singular: string;
}

// PRD 3.0 MT-01: productos del mercado para contar y entregar sin dinero.
const MARKET_PRODUCTS: MarketProduct[] = [
  { emoji: '🍎', plural: 'manzanas', singular: 'manzana' },
  { emoji: '🍌', plural: 'plátanos', singular: 'plátano' },
  { emoji: '🍊', plural: 'naranjas', singular: 'naranja' },
  { emoji: '🍓', plural: 'fresas', singular: 'fresa' },
  { emoji: '🥕', plural: 'zanahorias', singular: 'zanahoria' },
  { emoji: '🍅', plural: 'jitomates', singular: 'jitomate' },
  { emoji: '🌽', plural: 'elotes', singular: 'elote' },
  { emoji: '🥚', plural: 'huevos', singular: 'huevo' },
  { emoji: '🥖', plural: 'panes', singular: 'pan' },
  { emoji: '🫓', plural: 'tortillas', singular: 'tortilla' },
  { emoji: '🥑', plural: 'aguacates', singular: 'aguacate' },
];

const MARKET_CUSTOMERS = [
  { emoji: '👩', name: 'La señora' },
  { emoji: '👨', name: 'El señor' },
  { emoji: '👵', name: 'La abuela' },
  { emoji: '👴', name: 'El abuelo' },
];

export interface ImageWord {
  word: string;
  emoji: string;
}

const BASE_IMAGE_WORDS: ImageWord[] = [
  { word: 'sol', emoji: '☀️' },
  { word: 'luna', emoji: '🌙' },
  { word: 'casa', emoji: '🏠' },
  { word: 'gato', emoji: '🐱' },
  { word: 'pato', emoji: '🦆' },
  { word: 'flor', emoji: '🌸' },
  { word: 'pelota', emoji: '⚽' },
  { word: 'pez', emoji: '🐟' },
  { word: 'árbol', emoji: '🌳' },
  { word: 'estrella', emoji: '⭐' },
  { word: 'manzana', emoji: '🍎' },
  { word: 'libro', emoji: '📚' },
  // PRD 3.0 LM-06: banco ampliado (animales, comida y escuela).
  { word: 'perro', emoji: '🐶' },
  { word: 'conejo', emoji: '🐰' },
  { word: 'pájaro', emoji: '🐦' },
  { word: 'plátano', emoji: '🍌' },
  { word: 'uva', emoji: '🍇' },
  { word: 'lápiz', emoji: '✏️' },
  { word: 'mochila', emoji: '🎒' },
  { word: 'tijeras', emoji: '✂️' },
];

// Palabras que llegan con packs descargables; se suman sin duplicar.
const packImageWords: ImageWord[] = [];

export function registerImageWords(words: ImageWord[]): number {
  const known = new Set([...BASE_IMAGE_WORDS, ...packImageWords].map((entry) => entry.word));
  let added = 0;
  for (const entry of words) {
    const word = entry.word.trim();
    const emoji = entry.emoji.trim();
    if (!word || !emoji || known.has(word)) continue;
    packImageWords.push({ word, emoji });
    known.add(word);
    added += 1;
  }
  return added;
}

export function imageWordBank(): readonly ImageWord[] {
  return packImageWords.length > 0 ? [...BASE_IMAGE_WORDS, ...packImageWords] : BASE_IMAGE_WORDS;
}

interface Toy {
  name: string;
  emoji: string;
}

const TOYS: Toy[] = [
  { name: 'juguetes', emoji: '🧸' },
  { name: 'carritos', emoji: '🚗' },
  { name: 'globos', emoji: '🎈' },
  { name: 'estrellas', emoji: '⭐' },
  { name: 'manzanas', emoji: '🍎' },
  { name: 'flores', emoji: '🌸' },
];

interface ShapeWord {
  id: ShapeId;
  name: string;
  article: 'el' | 'la';
}

const SHAPES: ShapeWord[] = [
  { id: 'circle', name: 'círculo', article: 'el' },
  { id: 'square', name: 'cuadrado', article: 'el' },
  { id: 'triangle', name: 'triángulo', article: 'el' },
  { id: 'rectangle', name: 'rectángulo', article: 'el' },
  { id: 'star', name: 'estrella', article: 'la' },
];

const SHAPE_BY_ID: Record<ShapeId, ShapeWord> = Object.fromEntries(
  SHAPES.map((shape) => [shape.id, shape]),
) as Record<ShapeId, ShapeWord>;

const PATTERN_UNITS: Record<number, ShapeId[][]> = {
  1: [['circle', 'square']],
  2: [
    ['circle', 'circle', 'square'],
    ['circle', 'square', 'square'],
  ],
  3: [
    ['circle', 'square', 'triangle'],
    ['circle', 'square', 'square'],
  ],
  4: [
    ['circle', 'square', 'triangle'],
    ['circle', 'circle', 'square', 'square'],
  ],
};

// MT-05: reglas AAB/ABC con todas las formas y secuencias más largas.
const DETECTIVE_PATTERN_UNITS: Record<number, ShapeId[][]> = {
  1: [
    ['circle', 'square'],
    ['star', 'circle'],
    ['square', 'triangle'],
  ],
  2: [
    ['circle', 'circle', 'square'],
    ['star', 'star', 'square'],
    ['circle', 'square', 'square'],
  ],
  3: [
    ['circle', 'square', 'triangle'],
    ['star', 'square', 'circle'],
    ['triangle', 'circle', 'square'],
  ],
  4: [
    ['circle', 'square', 'triangle', 'star'],
    ['square', 'circle', 'star', 'triangle'],
    ['circle', 'circle', 'square', 'square'],
  ],
};

interface ConstructionPiece {
  shape: ShapeId;
  x: number;
  y: number;
  half: number;
}

interface ConstructionFigure {
  /** Nombre con artículo, para incrustarlo en la instrucción. */
  figure: string;
  pieces: ConstructionPiece[];
}

// MT-06: figuras armadas con piezas básicas (coordenadas relativas al centro de la tarjeta).
const CONSTRUCTION_FIGURES: Record<number, ConstructionFigure[]> = {
  1: [
    {
      figure: 'la casa',
      pieces: [
        { shape: 'square', x: 0, y: 16, half: 24 },
        { shape: 'triangle', x: 0, y: -20, half: 26 },
      ],
    },
    {
      figure: 'el barco',
      pieces: [
        { shape: 'rectangle', x: 0, y: 20, half: 32 },
        { shape: 'triangle', x: 0, y: -18, half: 28 },
      ],
    },
    {
      figure: 'el árbol',
      pieces: [
        { shape: 'rectangle', x: 0, y: 28, half: 14 },
        { shape: 'circle', x: 0, y: -8, half: 30 },
      ],
    },
  ],
  2: [
    {
      figure: 'el carro',
      pieces: [
        { shape: 'rectangle', x: 0, y: 10, half: 36 },
        { shape: 'circle', x: -21, y: 34, half: 12 },
        { shape: 'circle', x: 21, y: 34, half: 12 },
      ],
    },
    {
      figure: 'el tren',
      pieces: [
        { shape: 'rectangle', x: -10, y: 10, half: 28 },
        { shape: 'square', x: 10, y: -8, half: 16 },
        { shape: 'circle', x: -10, y: 32, half: 11 },
      ],
    },
    {
      figure: 'la casa con ventana',
      pieces: [
        { shape: 'square', x: 0, y: 16, half: 24 },
        { shape: 'triangle', x: 0, y: -20, half: 26 },
        { shape: 'square', x: 0, y: 16, half: 9 },
      ],
    },
  ],
  3: [
    {
      figure: 'el carro con cabina',
      pieces: [
        { shape: 'rectangle', x: 0, y: 18, half: 34 },
        { shape: 'square', x: 0, y: -12, half: 15 },
        { shape: 'circle', x: -20, y: 36, half: 11 },
        { shape: 'circle', x: 20, y: 36, half: 11 },
      ],
    },
    {
      figure: 'el robot',
      pieces: [
        { shape: 'square', x: 0, y: -26, half: 14 },
        { shape: 'rectangle', x: 0, y: 6, half: 26 },
        { shape: 'rectangle', x: -11, y: 30, half: 9 },
        { shape: 'rectangle', x: 11, y: 30, half: 9 },
      ],
    },
    {
      figure: 'el barco con cabina',
      pieces: [
        { shape: 'rectangle', x: 0, y: 22, half: 32 },
        { shape: 'triangle', x: -12, y: -16, half: 26 },
        { shape: 'square', x: 22, y: 8, half: 14 },
        { shape: 'circle', x: 22, y: 8, half: 6 },
      ],
    },
  ],
  4: [
    {
      figure: 'la escuela',
      pieces: [
        { shape: 'rectangle', x: 0, y: 18, half: 42 },
        { shape: 'triangle', x: 0, y: -16, half: 34 },
        { shape: 'rectangle', x: 0, y: 32, half: 9 },
        { shape: 'square', x: -24, y: 8, half: 10 },
        { shape: 'square', x: 24, y: 8, half: 10 },
      ],
    },
    {
      figure: 'el tren largo',
      pieces: [
        { shape: 'rectangle', x: -26, y: 14, half: 24 },
        { shape: 'square', x: -20, y: -10, half: 14 },
        { shape: 'rectangle', x: 24, y: 16, half: 22 },
        { shape: 'circle', x: -28, y: 32, half: 10 },
        { shape: 'circle', x: 20, y: 32, half: 10 },
      ],
    },
    {
      figure: 'la flor',
      pieces: [
        { shape: 'rectangle', x: 0, y: 22, half: 8 },
        { shape: 'circle', x: 0, y: -28, half: 11 },
        { shape: 'circle', x: -17, y: -8, half: 11 },
        { shape: 'circle', x: 17, y: -8, half: 11 },
        { shape: 'circle', x: 0, y: -6, half: 15 },
      ],
    },
  ],
};

interface MeasureSeed {
  emoji: string;
  label: string;
  value: number;
}

// MT-07: alturas relativas (1 a 3.6 unidades) y pesos simulados por grupo.
const HEIGHT_GROUPS: MeasureSeed[][] = [
  [
    { emoji: '🌱', label: 'el brote', value: 1 },
    { emoji: '🌷', label: 'la flor', value: 2.3 },
    { emoji: '🌳', label: 'el árbol', value: 3.6 },
  ],
  [
    { emoji: '🐁', label: 'el ratón', value: 1 },
    { emoji: '🐈', label: 'el gato', value: 2.3 },
    { emoji: '🐕', label: 'el perro', value: 3.6 },
  ],
  [
    { emoji: '🐔', label: 'la gallina', value: 1 },
    { emoji: '🐑', label: 'la oveja', value: 2.3 },
    { emoji: '🐴', label: 'el caballo', value: 3.6 },
  ],
  [
    { emoji: '🏠', label: 'la casita', value: 1 },
    { emoji: '🏢', label: 'el edificio', value: 2.3 },
    { emoji: '🗼', label: 'la torre', value: 3.6 },
  ],
];

const WEIGHT_GROUPS: MeasureSeed[][] = [
  [
    { emoji: '🐋', label: 'la ballena', value: 6 },
    { emoji: '🐙', label: 'el pulpo', value: 3 },
    { emoji: '🐟', label: 'el pez', value: 1 },
  ],
  [
    { emoji: '🐘', label: 'el elefante', value: 6 },
    { emoji: '🐻', label: 'el oso', value: 4 },
    { emoji: '🐰', label: 'el conejo', value: 1 },
  ],
  [
    { emoji: '🎒', label: 'la mochila', value: 4 },
    { emoji: '📚', label: 'el libro', value: 2 },
    { emoji: '✏️', label: 'el lápiz', value: 1 },
  ],
  [
    { emoji: '🍉', label: 'la sandía', value: 5 },
    { emoji: '🍎', label: 'la manzana', value: 2 },
    { emoji: '🍇', label: 'las uvas', value: 1 },
  ],
  [
    { emoji: '🚚', label: 'el camión', value: 6 },
    { emoji: '🚗', label: 'el carro', value: 4 },
    { emoji: '🚲', label: 'la bicicleta', value: 1 },
  ],
  [
    { emoji: '🪨', label: 'la roca', value: 5 },
    { emoji: '🪵', label: 'el tronco', value: 3 },
    { emoji: '🪶', label: 'la pluma', value: 1 },
  ],
];

interface CapacityContainer {
  id: string;
  label: string;
  color: string;
}

const CAPACITY_CONTAINERS: CapacityContainer[] = [
  { id: 'vaso-rojo', label: 'el vaso rojo', color: '#e63946' },
  { id: 'vaso-azul', label: 'el vaso azul', color: '#1d6fd1' },
  { id: 'taza-verde', label: 'la taza verde', color: '#2a9d59' },
  { id: 'botella-amarilla', label: 'la botella amarilla', color: '#f2c14e' },
  { id: 'frasco-naranja', label: 'el frasco naranja', color: '#f28c28' },
  { id: 'jarra-morada', label: 'la jarra morada', color: '#9b5de5' },
];

// Porcentajes de llenado bien separados para que la comparación sea clara.
const CAPACITY_LEVELS = [18, 42, 68, 92];

interface ClassifyCategory {
  id: string;
  name: string;
  items: string[];
}

const CLASSIFY_CATEGORIES: ClassifyCategory[] = [
  { id: 'frutas', name: 'Frutas', items: ['🍎', '🍌', '🍇', '🍓', '🍊'] },
  { id: 'vehiculos', name: 'Vehículos', items: ['🚗', '🚌', '🚲', '✈️', '🚂'] },
  { id: 'animales', name: 'Animales', items: ['🐱', '🐶', '🐰', '🐟', '🐦'] },
  { id: 'ropa', name: 'Ropa', items: ['👕', '👖', '🧦', '🧢', '👗'] },
  { id: 'utiles', name: 'Útiles', items: ['✏️', '📚', '🎒', '🖍️', '📏'] },
];

interface SortColor {
  id: string;
  name: string;
  hex: string;
}

// MT-09: colores básicos y figuras para clasificar por criterio.
const SORT_COLORS: SortColor[] = [
  { id: 'rojo', name: 'Rojo', hex: '#e63946' },
  { id: 'azul', name: 'Azul', hex: '#1d6fd1' },
  { id: 'amarillo', name: 'Amarillo', hex: '#f2c14e' },
  { id: 'verde', name: 'Verde', hex: '#2a9d59' },
];

const SORT_SHAPES: ShapeId[] = ['circle', 'square', 'triangle', 'star'];

// MT-10: rutinas del día para el reloj de actividades.
interface RoutineSequence {
  id: string;
  title: string;
  steps: RoutineStep[];
}

function routinePeriod(minutes: number): RoutinePeriod {
  if (minutes < 12 * 60) return 'manana';
  if (minutes < 19 * 60) return 'tarde';
  return 'noche';
}

function routineTime(minutes: number): string {
  const hour = Math.floor(minutes / 60) % 12;
  const minute = minutes % 60;
  return `${hour === 0 ? 12 : hour}:${String(minute).padStart(2, '0')}`;
}

function routineStep(minutes: number, emoji: string, label: string): RoutineStep {
  return { minutes, time: routineTime(minutes), period: routinePeriod(minutes), emoji, label };
}

const ROUTINE_SEQUENCES: RoutineSequence[] = [
  {
    id: 'rutina-manana',
    title: 'Rutina de la mañana',
    steps: [
      routineStep(7 * 60, '🌅', 'Despertar'),
      routineStep(7 * 60 + 30, '🥣', 'Desayunar'),
      routineStep(8 * 60, '🎒', 'Ir a la escuela'),
    ],
  },
  {
    id: 'rutina-tarde',
    title: 'Rutina de la tarde',
    steps: [
      routineStep(15 * 60, '📚', 'Hacer la tarea'),
      routineStep(16 * 60 + 30, '🧸', 'Jugar en casa'),
      routineStep(18 * 60, '🛁', 'Bañarse'),
    ],
  },
  {
    id: 'rutina-noche',
    title: 'Rutina de la noche',
    steps: [
      routineStep(19 * 60, '🍽️', 'Cenar'),
      routineStep(19 * 60 + 30, '🛁', 'Bañarse'),
      routineStep(20 * 60 + 30, '🛏️', 'Dormir'),
    ],
  },
  {
    id: 'hora-del-cuento',
    title: 'Hora del cuento',
    steps: [
      routineStep(19 * 60 + 30, '🛁', 'Bañarse'),
      routineStep(20 * 60, '📖', 'Leer un cuento'),
      routineStep(20 * 60 + 30, '🛏️', 'Dormir'),
    ],
  },
  {
    id: 'dia-de-escuela',
    title: 'Un día en la escuela',
    steps: [
      routineStep(8 * 60 + 30, '🎒', 'Llegar a la escuela'),
      routineStep(9 * 60, '✏️', 'Trabajar en clase'),
      routineStep(12 * 60, '🍽️', 'Comer'),
    ],
  },
  {
    id: 'sabado-en-casa',
    title: 'Sábado en casa',
    steps: [
      routineStep(8 * 60, '🌅', 'Despertar'),
      routineStep(8 * 60 + 30, '🥣', 'Desayunar'),
      routineStep(10 * 60, '⚽', 'Jugar en el parque'),
    ],
  },
  {
    id: 'manana-completa',
    title: 'Rutina completa de la mañana',
    steps: [
      routineStep(7 * 60, '🌅', 'Despertar'),
      routineStep(7 * 60 + 20, '🛁', 'Bañarse'),
      routineStep(7 * 60 + 50, '🥣', 'Desayunar'),
      routineStep(8 * 60 + 30, '🎒', 'Ir a la escuela'),
    ],
  },
  {
    id: 'dia-de-escuela-completo',
    title: 'Día de escuela',
    steps: [
      routineStep(8 * 60 + 30, '🎒', 'Llegar a la escuela'),
      routineStep(9 * 60, '✏️', 'Trabajar en clase'),
      routineStep(12 * 60, '🍽️', 'Comer'),
      routineStep(13 * 60 + 30, '🏠', 'Volver a casa'),
    ],
  },
  {
    id: 'noche-completa',
    title: 'Rutina completa de la noche',
    steps: [
      routineStep(19 * 60, '🍽️', 'Cenar'),
      routineStep(19 * 60 + 30, '🛁', 'Bañarse'),
      routineStep(20 * 60, '📖', 'Leer un cuento'),
      routineStep(20 * 60 + 30, '🛏️', 'Dormir'),
    ],
  },
  {
    id: 'tarde-en-casa',
    title: 'Tarde en casa',
    steps: [
      routineStep(12 * 60 + 30, '🍽️', 'Comer'),
      routineStep(15 * 60, '📚', 'Hacer la tarea'),
      routineStep(16 * 60 + 30, '🎨', 'Pintar'),
      routineStep(19 * 60, '🍽️', 'Cenar'),
    ],
  },
];

interface ColorWord {
  id: string;
  en: string;
  es: string;
  hex: string;
}

const COLORS: ColorWord[] = [
  { id: 'red', en: 'red', es: 'rojo', hex: '#e63946' },
  { id: 'blue', en: 'blue', es: 'azul', hex: '#1d6fd1' },
  { id: 'green', en: 'green', es: 'verde', hex: '#2a9d59' },
  { id: 'yellow', en: 'yellow', es: 'amarillo', hex: '#f2c14e' },
  { id: 'orange', en: 'orange', es: 'naranja', hex: '#f28c28' },
  { id: 'purple', en: 'purple', es: 'morado', hex: '#9b5de5' },
  { id: 'pink', en: 'pink', es: 'rosa', hex: '#f472b6' },
  { id: 'brown', en: 'brown', es: 'café', hex: '#8d5524' },
];

interface Animal {
  enPlural: string;
  es: string;
  emoji: string;
  image: string;
}

const ANIMALS: Animal[] = [
  { enPlural: 'cats', es: 'gatos', emoji: '🐱', image: 'assets/english/cat.webp' },
  { enPlural: 'dogs', es: 'perros', emoji: '🐶', image: 'assets/english/dog.webp' },
  { enPlural: 'ducks', es: 'patos', emoji: '🦆', image: 'assets/english/duck.webp' },
  { enPlural: 'fish', es: 'peces', emoji: '🐟', image: 'assets/english/fish.webp' },
  { enPlural: 'birds', es: 'pájaros', emoji: '🐦', image: 'assets/english/bird.webp' },
  { enPlural: 'rabbits', es: 'conejos', emoji: '🐰', image: 'assets/english/rabbit.webp' },
];

const NUMBER_WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const NUMBER_WORDS_ES = ['uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];

interface GreetingWord {
  id: string;
  en: string;
  es: string;
  emoji: string;
  image: string;
  speech: string;
}

// English Study guide k2 · Greetings.
const GREETINGS: GreetingWord[] = [
  { id: 'hello', en: 'Hello', es: 'hola', emoji: '👋', image: 'assets/english/hello.webp', speech: 'Hello!' },
  { id: 'good-morning', en: 'Good morning', es: 'buenos días', emoji: '🌅', image: 'assets/english/good-morning.webp', speech: 'Good morning!' },
  { id: 'goodbye', en: 'Goodbye', es: 'adiós', emoji: '🚶', image: 'assets/english/goodbye.webp', speech: 'Goodbye!' },
];

// English Study guide k2 · General instructions.
const INSTRUCTIONS: GreetingWord[] = [
  { id: 'sit-down', en: 'Sit down', es: 'siéntate', emoji: '🪑', image: 'assets/english/sit-down.webp', speech: 'Sit down!' },
  { id: 'stand-up', en: 'Stand up', es: 'ponte de pie', emoji: '🧍', image: 'assets/english/stand-up.webp', speech: 'Stand up!' },
  { id: 'pick-up', en: 'Pick up', es: 'recoge', emoji: '🤲', image: 'assets/english/pick-up.webp', speech: 'Pick up!' },
];

// El emoji queda como respaldo de datos; las preguntas muestran la ilustración.
const ENGLISH_LISTEN_IMAGE = 'assets/english/hear.webp';

interface EnglishObject {
  en: string;
  es: string;
  emoji: string;
  image: string;
}

const ENGLISH_OBJECTS: EnglishObject[] = [
  { en: 'ball', es: 'pelota', emoji: '⚽', image: 'assets/english/ball.webp' },
  { en: 'cat', es: 'gato', emoji: '🐱', image: 'assets/english/cat.webp' },
  { en: 'sun', es: 'sol', emoji: '☀️', image: 'assets/english/sun.webp' },
  { en: 'book', es: 'libro', emoji: '📚', image: 'assets/english/book.webp' },
  { en: 'fish', es: 'pez', emoji: '🐟', image: 'assets/english/fish.webp' },
  { en: 'tree', es: 'árbol', emoji: '🌳', image: 'assets/english/tree.webp' },
  { en: 'house', es: 'casa', emoji: '🏠', image: 'assets/english/house.webp' },
  { en: 'star', es: 'estrella', emoji: '⭐', image: 'assets/english/star.webp' },
];

// English Study guide k2 · school things and clothes.
const ENGLISH_SCHOOL_THINGS: EnglishObject[] = [
  { en: 'book', es: 'libro', emoji: '📚', image: 'assets/english/book.webp' },
  { en: 'marker', es: 'marcador', emoji: '🖍️', image: 'assets/english/marker.webp' },
  { en: 'tape', es: 'cinta', emoji: '🧻', image: 'assets/english/tape.webp' },
  { en: 'pencil', es: 'lápiz', emoji: '✏️', image: 'assets/english/pencil.webp' },
  { en: 'journal', es: 'diario', emoji: '📓', image: 'assets/english/journal.webp' },
  { en: 'backpack', es: 'mochila', emoji: '🎒', image: 'assets/english/backpack.webp' },
  { en: 'jacket', es: 'chamarra', emoji: '🧥', image: 'assets/english/jacket.webp' },
];

// English Study guide k2 · five senses.
const ENGLISH_SENSES: EnglishObject[] = [
  { en: 'see', es: 'ver', emoji: '👀', image: 'assets/english/see.webp' },
  { en: 'smell', es: 'oler', emoji: '👃', image: 'assets/english/smell.webp' },
  { en: 'hear', es: 'oír', emoji: '👂', image: 'assets/english/hear.webp' },
  { en: 'taste', es: 'probar', emoji: '👅', image: 'assets/english/taste.webp' },
  { en: 'feel', es: 'tocar', emoji: '✋', image: 'assets/english/feel.webp' },
];

// English Study guide k2 · action words.
const ENGLISH_ACTIONS: EnglishObject[] = [
  { en: 'swim', es: 'nadar', emoji: '🏊', image: 'assets/english/swim.webp' },
  { en: 'read', es: 'leer', emoji: '📖', image: 'assets/english/read.webp' },
  { en: 'play', es: 'jugar', emoji: '⚽', image: 'assets/english/play.webp' },
];

// English Study guide k2 · my house.
const ENGLISH_HOUSE: EnglishObject[] = [
  { en: 'living room', es: 'sala', emoji: '🛋️', image: 'assets/english/living-room.webp' },
  { en: 'bathroom', es: 'baño', emoji: '🛁', image: 'assets/english/bathroom.webp' },
  { en: 'bedroom', es: 'recámara', emoji: '🛏️', image: 'assets/english/bedroom.webp' },
  { en: 'kitchen', es: 'cocina', emoji: '🍳', image: 'assets/english/kitchen.webp' },
  { en: 'house', es: 'casa', emoji: '🏠', image: 'assets/english/house.webp' },
];

const ENGLISH_WORD_BANKS: Record<string, EnglishObject[]> = {
  'ingles-objetos': ENGLISH_OBJECTS,
  'ingles-utiles': ENGLISH_SCHOOL_THINGS,
  'ingles-sentidos': ENGLISH_SENSES,
  'ingles-acciones': ENGLISH_ACTIONS,
  'ingles-casa': ENGLISH_HOUSE,
};

interface RhymePair {
  word: string;
  emoji: string;
  rhyme: string;
  rhymeEmoji: string;
}

// Pares de rima consonante para prelectores; el segundo término es la respuesta.
const RHYME_PAIRS: RhymePair[] = [
  { word: 'gato', emoji: '🐱', rhyme: 'pato', rhymeEmoji: '🦆' },
  { word: 'sol', emoji: '☀️', rhyme: 'caracol', rhymeEmoji: '🐌' },
  { word: 'ratón', emoji: '🐭', rhyme: 'botón', rhymeEmoji: '🔘' },
  { word: 'manzana', emoji: '🍎', rhyme: 'campana', rhymeEmoji: '🔔' },
  { word: 'caballo', emoji: '🐴', rhyme: 'gallo', rhymeEmoji: '🐓' },
  { word: 'flor', emoji: '🌸', rhyme: 'tambor', rhymeEmoji: '🥁' },
  { word: 'oso', emoji: '🐻', rhyme: 'queso', rhymeEmoji: '🧀' },
  { word: 'casa', emoji: '🏠', rhyme: 'taza', rhymeEmoji: '☕' },
  { word: 'abeja', emoji: '🐝', rhyme: 'oveja', rhymeEmoji: '🐑' },
  { word: 'tortuga', emoji: '🐢', rhyme: 'oruga', rhymeEmoji: '🐛' },
  { word: 'dragón', emoji: '🐉', rhyme: 'camión', rhymeEmoji: '🚚' },
];

interface SyllableWord {
  word: string;
  emoji: string;
  syllables: string[];
}

// Banco silábico curado para LM-02; se agrupa por número de sílabas en el generador.
const SYLLABLE_WORDS: SyllableWord[] = [
  { word: 'sol', emoji: '☀️', syllables: ['sol'] },
  { word: 'pan', emoji: '🍞', syllables: ['pan'] },
  { word: 'pez', emoji: '🐟', syllables: ['pez'] },
  { word: 'flor', emoji: '🌸', syllables: ['flor'] },
  { word: 'tren', emoji: '🚂', syllables: ['tren'] },
  { word: 'gato', emoji: '🐱', syllables: ['ga', 'to'] },
  { word: 'pato', emoji: '🦆', syllables: ['pa', 'to'] },
  { word: 'casa', emoji: '🏠', syllables: ['ca', 'sa'] },
  { word: 'luna', emoji: '🌙', syllables: ['lu', 'na'] },
  { word: 'perro', emoji: '🐶', syllables: ['pe', 'rro'] },
  { word: 'uva', emoji: '🍇', syllables: ['u', 'va'] },
  { word: 'oso', emoji: '🐻', syllables: ['o', 'so'] },
  { word: 'libro', emoji: '📚', syllables: ['li', 'bro'] },
  { word: 'pelota', emoji: '⚽', syllables: ['pe', 'lo', 'ta'] },
  { word: 'manzana', emoji: '🍎', syllables: ['man', 'za', 'na'] },
  { word: 'conejo', emoji: '🐰', syllables: ['co', 'ne', 'jo'] },
  { word: 'tortuga', emoji: '🐢', syllables: ['tor', 'tu', 'ga'] },
  { word: 'zapato', emoji: '👟', syllables: ['za', 'pa', 'to'] },
  { word: 'caballo', emoji: '🐴', syllables: ['ca', 'ba', 'llo'] },
  { word: 'estrella', emoji: '⭐', syllables: ['es', 'tre', 'lla'] },
  { word: 'ventana', emoji: '🪟', syllables: ['ven', 'ta', 'na'] },
  { word: 'mariposa', emoji: '🦋', syllables: ['ma', 'ri', 'po', 'sa'] },
  { word: 'elefante', emoji: '🐘', syllables: ['e', 'le', 'fan', 'te'] },
  { word: 'bicicleta', emoji: '🚲', syllables: ['bi', 'ci', 'cle', 'ta'] },
  { word: 'dinosaurio', emoji: '🦕', syllables: ['di', 'no', 'sau', 'rio'] },
];

interface StorySceneRef {
  sceneId: string;
  caption: string;
}

interface StorySequence {
  title: string;
  scenes: [StorySceneRef, StorySceneRef, StorySceneRef];
}

// LM-04 reutiliza las ilustraciones del taller de cuentos. Las clásicas usan
// sus tres láminas en orden; las demás son escenas genéricas del taller.
const STORY_SEQUENCES: StorySequence[] = [
  {
    title: 'Caperucita Roja',
    scenes: [
      { sceneId: 'clasico-caperucita-1', caption: 'Caperucita sale de casa' },
      { sceneId: 'clasico-caperucita-2', caption: 'El lobo se cruza en el camino' },
      { sceneId: 'clasico-caperucita-3', caption: 'La abuela abraza a Caperucita' },
    ],
  },
  {
    title: 'Pedro y el lobo',
    scenes: [
      { sceneId: 'clasico-pedro-lobo-1', caption: 'Pedro cuida sus ovejas' },
      { sceneId: 'clasico-pedro-lobo-2', caption: 'Pedro grita «¡lobo!»' },
      { sceneId: 'clasico-pedro-lobo-3', caption: 'Aparece el lobo de verdad' },
    ],
  },
  {
    title: 'Los músicos de Bremen',
    scenes: [
      { sceneId: 'clasico-musicos-1', caption: 'Los amigos van a Bremen' },
      { sceneId: 'clasico-musicos-2', caption: 'Forman una torre de animales' },
      { sceneId: 'clasico-musicos-3', caption: 'Cantan en su nueva casa' },
    ],
  },
  {
    title: 'Ricitos de Oro',
    scenes: [
      { sceneId: 'clasico-ricitos-1', caption: 'Ricitos entra a la casita' },
      { sceneId: 'clasico-ricitos-2', caption: 'Prueba las sillas' },
      { sceneId: 'clasico-ricitos-3', caption: 'Los osos la encuentran' },
    ],
  },
  {
    title: 'El patito feo',
    scenes: [
      { sceneId: 'clasico-patito-feo-1', caption: 'El patito nace gris' },
      { sceneId: 'clasico-patito-feo-2', caption: 'Camina y se siente solo' },
      { sceneId: 'clasico-patito-feo-3', caption: 'Se convierte en cisne' },
    ],
  },
  {
    title: 'La liebre y la tortuga',
    scenes: [
      { sceneId: 'clasico-liebre-1', caption: 'Empieza la carrera' },
      { sceneId: 'clasico-liebre-2', caption: 'La liebre se duerme' },
      { sceneId: 'clasico-liebre-3', caption: 'La tortuga cruza la meta' },
    ],
  },
  {
    title: 'El gato con botas',
    scenes: [
      { sceneId: 'clasico-gato-botas-1', caption: 'El gato recibe sus botas' },
      { sceneId: 'clasico-gato-botas-2', caption: 'Lleva frutas al rey' },
      { sceneId: 'clasico-gato-botas-3', caption: 'El joven vive en el castillo' },
    ],
  },
  {
    title: 'Pulgarcito',
    scenes: [
      { sceneId: 'clasico-pulgarcito-1', caption: 'Pulgarcito deja piedritas' },
      { sceneId: 'clasico-pulgarcito-2', caption: 'Los pájaros comen las migas' },
      { sceneId: 'clasico-pulgarcito-3', caption: 'Los hermanos vuelven a casa' },
    ],
  },
  {
    title: 'Viaje a la luna',
    scenes: [
      { sceneId: 'nave-despegue', caption: 'La nave despega' },
      { sceneId: 'luna-estrellas', caption: 'Caminan por la luna' },
      { sceneId: 'regreso-tierra', caption: 'La nave regresa a casa' },
    ],
  },
  {
    title: 'Día en el mar',
    scenes: [
      { sceneId: 'playa-conchas', caption: 'Llegan a la playa' },
      { sceneId: 'barco-amigos', caption: 'Navegan en barco' },
      { sceneId: 'arrecife-colorido', caption: 'Exploran el arrecife' },
    ],
  },
  {
    title: 'Paseo por la selva',
    scenes: [
      { sceneId: 'entrada-selva', caption: 'Entran a la selva' },
      { sceneId: 'rio-lianas', caption: 'Cruzan el río' },
      { sceneId: 'cascada-secreta', caption: 'Descubren la cascada' },
    ],
  },
  {
    title: 'Un día de escuela',
    scenes: [
      { sceneId: 'patio-escuela', caption: 'Juegan en el patio' },
      { sceneId: 'salon-lectura', caption: 'Leen en el salón' },
      { sceneId: 'fiesta-escuela', caption: 'Terminan con una fiesta' },
    ],
  },
  {
    title: 'La cosecha del huerto',
    scenes: [
      { sceneId: 'huerto-escolar', caption: 'Trabajan en el huerto' },
      { sceneId: 'abrazo-amigos', caption: 'Comparten la cosecha' },
      { sceneId: 'celebracion-final', caption: 'Celebran juntos' },
    ],
  },
  {
    title: 'Un abrazo alegre',
    scenes: [
      { sceneId: 'nube-tristeza', caption: 'Una nube trae tristeza' },
      { sceneId: 'abrazo-amigos', caption: 'Un abrazo consuela' },
      { sceneId: 'jardin-alegria', caption: 'Vuelve la alegría' },
    ],
  },
];

interface MessageAction {
  label: string;
  emoji: string;
}

interface MessagePrompt {
  speaker: string;
  speakerEmoji: string;
  message: string;
  answer: MessageAction;
  wrong: readonly MessageAction[];
  level: 1 | 2 | 3 | 4;
}

// LM-05: alguien dice algo y el niño elige la acción que corresponde.
const MESSAGE_PROMPTS: MessagePrompt[] = [
  {
    speaker: 'Mía',
    speakerEmoji: '👧',
    message: 'Tengo sed.',
    answer: { label: 'Darle agua', emoji: '🥤' },
    wrong: [
      { label: 'Darle un libro', emoji: '📖' },
      { label: 'Ponerle un abrigo', emoji: '🧥' },
      { label: 'Apagar la luz', emoji: '💡' },
    ],
    level: 1,
  },
  {
    speaker: 'Gael',
    speakerEmoji: '👦',
    message: 'Tengo hambre.',
    answer: { label: 'Compartir una fruta', emoji: '🍏' },
    wrong: [
      { label: 'Darle una pelota', emoji: '⚽' },
      { label: 'Esconder la comida', emoji: '🙈' },
      { label: 'Cerrar la ventana', emoji: '🪟' },
    ],
    level: 1,
  },
  {
    speaker: 'Carlitos',
    speakerEmoji: '🧒',
    message: 'Me duele la cabeza.',
    answer: { label: 'Ayudarle a descansar', emoji: '🛏️' },
    wrong: [
      { label: 'Poner música fuerte', emoji: '🎺' },
      { label: 'Jugar a correr', emoji: '🏃' },
      { label: 'Encender la luz', emoji: '💡' },
    ],
    level: 1,
  },
  {
    speaker: 'Vale',
    speakerEmoji: '👧',
    message: 'No encuentro mi mochila.',
    answer: { label: 'Ayudarle a buscarla', emoji: '🔍' },
    wrong: [
      { label: 'Reírse de ella', emoji: '😆' },
      { label: 'Esconder su mochila', emoji: '🎒' },
      { label: 'Salir corriendo', emoji: '🏃' },
    ],
    level: 1,
  },
  {
    speaker: 'Ceci',
    speakerEmoji: '🧒',
    message: '¿Me ayudas a regar las plantas?',
    answer: { label: 'Regar con la regadera', emoji: '🚿' },
    wrong: [
      { label: 'Pisar las plantas', emoji: '👟' },
      { label: 'Tirar las macetas', emoji: '🗑️' },
      { label: 'Cerrar la puerta', emoji: '🚪' },
    ],
    level: 2,
  },
  {
    speaker: 'Miss Nat',
    speakerEmoji: '🧑‍🏫',
    message: 'Guarden los colores, por favor.',
    answer: { label: 'Guardar los colores', emoji: '📦' },
    wrong: [
      { label: 'Pintar la pared', emoji: '🖌️' },
      { label: 'Tirarlos al suelo', emoji: '🗑️' },
      { label: 'Salir del salón', emoji: '🚪' },
    ],
    level: 2,
  },
  {
    speaker: 'La abuela',
    speakerEmoji: '👵',
    message: 'Buenos días, Mía.',
    answer: { label: 'Responder «buenos días»', emoji: '😊' },
    wrong: [
      { label: 'Darle la espalda', emoji: '↔️' },
      { label: 'Salir corriendo', emoji: '🏃' },
      { label: 'Taparse los oídos', emoji: '🙉' },
    ],
    level: 2,
  },
  {
    speaker: 'Yuyi',
    speakerEmoji: '🧒',
    message: '¿Quieres jugar conmigo?',
    answer: { label: 'Jugar juntos', emoji: '🤝' },
    wrong: [
      { label: 'Ignorarla', emoji: '🙈' },
      { label: 'Quitarle la pelota', emoji: '✋' },
      { label: 'Cerrar la puerta', emoji: '🚪' },
    ],
    level: 2,
  },
  {
    speaker: 'Fer',
    speakerEmoji: '🧑‍🏫',
    message: 'Tengo las manos ocupadas.',
    answer: { label: 'Abrirle la puerta', emoji: '🚪' },
    wrong: [
      { label: 'Cerrar con llave', emoji: '🔒' },
      { label: 'Quitarle lo que lleva', emoji: '✋' },
      { label: 'Apagar la luz', emoji: '💡' },
    ],
    level: 3,
  },
  {
    speaker: 'Wendy',
    speakerEmoji: '🧒',
    message: 'Se me cayó el lápiz.',
    answer: { label: 'Recoger el lápiz', emoji: '🤲' },
    wrong: [
      { label: 'Patearlo lejos', emoji: '🦶' },
      { label: 'Pisarlo', emoji: '👟' },
      { label: 'Reírse', emoji: '😆' },
    ],
    level: 3,
  },
  {
    speaker: 'Karlita',
    speakerEmoji: '👧',
    message: 'Tengo mucho frío.',
    answer: { label: 'Prestarle un suéter', emoji: '🧥' },
    wrong: [
      { label: 'Abrir la ventana', emoji: '🪟' },
      { label: 'Darle un helado', emoji: '🍦' },
      { label: 'Mojarle la ropa', emoji: '💧' },
    ],
    level: 3,
  },
  {
    speaker: 'Miss Cristy',
    speakerEmoji: '🧑‍🏫',
    message: '¿Me prestas tu borrador un momento?',
    answer: { label: 'Prestarlo con amabilidad', emoji: '🤝' },
    wrong: [
      { label: 'Quedárselo', emoji: '😶' },
      { label: 'Romperlo', emoji: '💥' },
      { label: 'Esconderlo', emoji: '🙈' },
    ],
    level: 4,
  },
  {
    speaker: 'Diego',
    speakerEmoji: '🧒',
    message: 'La maestra pidió silencio.',
    answer: { label: 'Hablar en voz baja', emoji: '🤫' },
    wrong: [
      { label: 'Gritar más', emoji: '📢' },
      { label: 'Cantar fuerte', emoji: '🎤' },
      { label: 'Poner música', emoji: '🎺' },
    ],
    level: 4,
  },
  {
    speaker: 'Julia',
    speakerEmoji: '👧',
    message: '¿Puedes guardar mi dibujo en tu carpeta?',
    answer: { label: 'Guardarlo con cuidado', emoji: '📁' },
    wrong: [
      { label: 'Arrugarlo', emoji: '📄' },
      { label: 'Tirarlo', emoji: '🗑️' },
      { label: 'Pintarlo encima', emoji: '🖍️' },
    ],
    level: 4,
  },
];

function messagePromptsForLevel(level: number): MessagePrompt[] {
  return MESSAGE_PROMPTS.filter((prompt) => prompt.level <= level);
}

// LM-08: alguien da una pista de lugar y el niño elige qué quiso decir.
const SPATIAL_PROMPTS: MessagePrompt[] = [
  {
    speaker: 'Miss Nat',
    speakerEmoji: '🧑‍🏫',
    message: 'Guarden los colores dentro de la caja.',
    answer: { label: 'Dentro de la caja', emoji: '📦' },
    wrong: [
      { label: 'Sobre la mesa', emoji: '🪑' },
      { label: 'En el suelo', emoji: '👟' },
      { label: 'En la ventana', emoji: '🪟' },
    ],
    level: 1,
  },
  {
    speaker: 'Gael',
    speakerEmoji: '👦',
    message: 'El cuento verde está arriba del estante.',
    answer: { label: 'Tomar el de arriba', emoji: '📚' },
    wrong: [
      { label: 'Tomar el de abajo', emoji: '📕' },
      { label: 'Tomar el del suelo', emoji: '📙' },
      { label: 'Tomar el de la caja', emoji: '📦' },
    ],
    level: 1,
  },
  {
    speaker: 'Mía',
    speakerEmoji: '👧',
    message: 'La pelota está debajo de la mesa.',
    answer: { label: 'Buscarla debajo de la mesa', emoji: '⚽' },
    wrong: [
      { label: 'Buscarla dentro de la caja', emoji: '📦' },
      { label: 'Buscarla sobre la silla', emoji: '🪑' },
      { label: 'Buscarla detrás de la puerta', emoji: '🚪' },
    ],
    level: 1,
  },
  {
    speaker: 'Ceci',
    speakerEmoji: '🧒',
    message: 'Pon la mochila junto a la puerta.',
    answer: { label: 'Junto a la puerta', emoji: '🚪' },
    wrong: [
      { label: 'Dentro de la caja', emoji: '📦' },
      { label: 'Sobre la mesa', emoji: '🪑' },
      { label: 'Bajo la cama', emoji: '🛏️' },
    ],
    level: 1,
  },
  {
    speaker: 'Miss Cristy',
    speakerEmoji: '🧑‍🏫',
    message: 'El libro azul está a la derecha del rojo.',
    answer: { label: 'Tomar el libro de la derecha', emoji: '📘' },
    wrong: [
      { label: 'Tomar el libro de la izquierda', emoji: '📕' },
      { label: 'Tomar el libro de arriba', emoji: '📗' },
      { label: 'Tomar el libro de abajo', emoji: '📙' },
    ],
    level: 2,
  },
  {
    speaker: 'Carlitos',
    speakerEmoji: '🧒',
    message: 'El lápiz se cayó detrás del escritorio.',
    answer: { label: 'Recogerlo detrás del escritorio', emoji: '✏️' },
    wrong: [
      { label: 'Recogerlo encima del escritorio', emoji: '🖊️' },
      { label: 'Recogerlo dentro del cajón', emoji: '🗄️' },
      { label: 'Recogerlo bajo la silla', emoji: '🪑' },
    ],
    level: 2,
  },
  {
    speaker: 'Vale',
    speakerEmoji: '👧',
    message: 'La regadera está en el estante de abajo.',
    answer: { label: 'Buscar en el estante de abajo', emoji: '🚿' },
    wrong: [
      { label: 'Buscar en el estante de arriba', emoji: '🧹' },
      { label: 'Buscar en el cajón', emoji: '🗄️' },
      { label: 'Buscar junto a la ventana', emoji: '🪟' },
    ],
    level: 2,
  },
  {
    speaker: 'Yuyi',
    speakerEmoji: '🧒',
    message: 'Pon el vaso a la izquierda del plato.',
    answer: { label: 'A la izquierda del plato', emoji: '🥛' },
    wrong: [
      { label: 'A la derecha del plato', emoji: '🥤' },
      { label: 'Encima del plato', emoji: '🍽️' },
      { label: 'Debajo de la mesa', emoji: '🪑' },
    ],
    level: 2,
  },
  {
    speaker: 'Wendy',
    speakerEmoji: '🧒',
    message: 'Mi mochila quedó entre las dos sillas.',
    answer: { label: 'Buscar entre las sillas', emoji: '🎒' },
    wrong: [
      { label: 'Buscar sobre la mesa', emoji: '🪑' },
      { label: 'Buscar dentro del armario', emoji: '🗄️' },
      { label: 'Buscar fuera del salón', emoji: '🚪' },
    ],
    level: 3,
  },
  {
    speaker: 'Fer',
    speakerEmoji: '🧑‍🏫',
    message: 'Las tijeras están junto a la ventana.',
    answer: { label: 'Buscarlas junto a la ventana', emoji: '✂️' },
    wrong: [
      { label: 'Buscarlas junto a la puerta', emoji: '🚪' },
      { label: 'Buscarlas bajo la alfombra', emoji: '🧶' },
      { label: 'Buscarlas en el estante', emoji: '📚' },
    ],
    level: 3,
  },
  {
    speaker: 'Karlita',
    speakerEmoji: '👧',
    message: 'El gatito se escondió debajo de la cama.',
    answer: { label: 'Asomarse debajo de la cama', emoji: '🐱' },
    wrong: [
      { label: 'Asomarse encima de la cama', emoji: '🛏️' },
      { label: 'Asomarse dentro del armario', emoji: '🗄️' },
      { label: 'Asomarse fuera de la casa', emoji: '🌳' },
    ],
    level: 3,
  },
  {
    speaker: 'Julia',
    speakerEmoji: '👧',
    message: 'Mi dibujo está en la carpeta de la derecha.',
    answer: { label: 'Abrir la carpeta de la derecha', emoji: '📁' },
    wrong: [
      { label: 'Abrir la carpeta de la izquierda', emoji: '📂' },
      { label: 'Abrir la carpeta de arriba', emoji: '🗂️' },
      { label: 'Abrir la carpeta del fondo', emoji: '📚' },
    ],
    level: 3,
  },
  {
    speaker: 'Miss Nat',
    speakerEmoji: '🧑‍🏫',
    message: 'Pon el vaso entre la jarra y el plato.',
    answer: { label: 'Entre la jarra y el plato', emoji: '🥛' },
    wrong: [
      { label: 'Sobre la jarra', emoji: '🏺' },
      { label: 'Junto al plato', emoji: '🍽️' },
      { label: 'Detrás de la jarra', emoji: '🫗' },
    ],
    level: 4,
  },
  {
    speaker: 'Diego',
    speakerEmoji: '🧒',
    message: 'El balón rodó hasta la esquina, junto a la puerta.',
    answer: { label: 'Buscarlo junto a la puerta', emoji: '⚽' },
    wrong: [
      { label: 'Buscarlo en el centro del patio', emoji: '🏟️' },
      { label: 'Buscarlo bajo el árbol', emoji: '🌳' },
      { label: 'Buscarlo dentro del salón', emoji: '🚪' },
    ],
    level: 4,
  },
  {
    speaker: 'La abuela',
    speakerEmoji: '👵',
    message: 'El paraguas está detrás de la puerta de entrada.',
    answer: { label: 'Tomarlo detrás de la puerta', emoji: '☂️' },
    wrong: [
      { label: 'Tomarlo sobre la mesa', emoji: '🪑' },
      { label: 'Tomarlo debajo de la cama', emoji: '🛏️' },
      { label: 'Tomarlo fuera de la casa', emoji: '🌳' },
    ],
    level: 4,
  },
  {
    speaker: 'Miss Cristy',
    speakerEmoji: '🧑‍🏫',
    message: 'Primero el cuaderno arriba y luego la regla abajo.',
    answer: { label: 'Cuaderno arriba y regla abajo', emoji: '📓' },
    wrong: [
      { label: 'Cuaderno abajo y regla arriba', emoji: '📏' },
      { label: 'Los dos arriba', emoji: '📚' },
      { label: 'Los dos abajo', emoji: '🗄️' },
    ],
    level: 4,
  },
];

function spatialPromptsForLevel(level: number): MessagePrompt[] {
  return SPATIAL_PROMPTS.filter((prompt) => prompt.level <= level);
}

interface ComposeWord {
  text: string;
  emoji?: string;
}

interface ComposePrompt {
  header: string;
  words: ComposeWord[];
  blank: number;
  speech: string;
  wrong: readonly MessageAction[];
  level: 1 | 2 | 3 | 4;
}

// LM-07: el niño escribe mensajes cortos con sellos-palabra del taller.
// El hueco nunca repite una palabra visible y el discurso lee la frase completa.
const COMPOSE_PROMPTS: ComposePrompt[] = [
  {
    header: 'Para Gael',
    words: [
      { text: 'Feliz', emoji: '🎉' },
      { text: 'cumpleaños', emoji: '🎂' },
      { text: 'Gael', emoji: '👦' },
    ],
    blank: 1,
    speech: 'Feliz cumpleaños, Gael.',
    wrong: [
      { label: 'buenos días', emoji: '☀️' },
      { label: 'buenas noches', emoji: '🌙' },
      { label: 'hasta pronto', emoji: '👋' },
    ],
    level: 1,
  },
  {
    header: 'Para la maestra',
    words: [
      { text: 'Gracias', emoji: '🙏' },
      { text: 'maestra', emoji: '🧑‍🏫' },
    ],
    blank: 0,
    speech: 'Gracias, maestra.',
    wrong: [
      { label: 'Perdón', emoji: '🙇' },
      { label: 'Hola', emoji: '👋' },
      { label: 'Adiós', emoji: '🚪' },
    ],
    level: 1,
  },
  {
    header: 'Para mamá',
    words: [
      { text: 'Te' },
      { text: 'quiero', emoji: '❤️' },
      { text: 'mamá', emoji: '👩' },
    ],
    blank: 1,
    speech: 'Te quiero, mamá.',
    wrong: [
      { label: 'corro', emoji: '🏃' },
      { label: 'salto', emoji: '🤸' },
      { label: 'duermo', emoji: '😴' },
    ],
    level: 1,
  },
  {
    header: 'Para mis amigos',
    words: [
      { text: 'Hola', emoji: '👋' },
      { text: 'amigos', emoji: '🧑‍🤝‍🧑' },
    ],
    blank: 1,
    speech: 'Hola, amigos.',
    wrong: [
      { label: 'maestra', emoji: '🧑‍🏫' },
      { label: 'abuela', emoji: '👵' },
      { label: 'vecino', emoji: '🏘️' },
    ],
    level: 1,
  },
  {
    header: 'Para Mía',
    words: [
      { text: 'Te' },
      { text: 'presto' },
      { text: 'mi' },
      { text: 'pelota', emoji: '⚽' },
    ],
    blank: 3,
    speech: 'Te presto mi pelota.',
    wrong: [
      { label: 'lápiz', emoji: '✏️' },
      { label: 'manzana', emoji: '🍎' },
      { label: 'suéter', emoji: '🧥' },
    ],
    level: 2,
  },
  {
    header: 'En el patio',
    words: [
      { text: 'Vamos' },
      { text: 'a' },
      { text: 'jugar', emoji: '🤸' },
      { text: 'juntos', emoji: '🤝' },
    ],
    blank: 2,
    speech: 'Vamos a jugar juntos.',
    wrong: [
      { label: 'llorar', emoji: '😢' },
      { label: 'dormir', emoji: '😴' },
      { label: 'olvidar', emoji: '🙈' },
    ],
    level: 2,
  },
  {
    header: 'Para Diego',
    words: [
      { text: 'Me' },
      { text: 'gusta' },
      { text: 'tu' },
      { text: 'dibujo', emoji: '🎨' },
    ],
    blank: 3,
    speech: 'Me gusta tu dibujo.',
    wrong: [
      { label: 'mochila', emoji: '🎒' },
      { label: 'zapato', emoji: '👟' },
      { label: 'almuerzo', emoji: '🍽️' },
    ],
    level: 2,
  },
  {
    header: 'Para Yuyi',
    words: [
      { text: 'Ven' },
      { text: 'a' },
      { text: 'mi' },
      { text: 'casa', emoji: '🏠' },
    ],
    blank: 3,
    speech: 'Ven a mi casa.',
    wrong: [
      { label: 'escuela', emoji: '🏫' },
      { label: 'playa', emoji: '🏖️' },
      { label: 'tienda', emoji: '🏪' },
    ],
    level: 2,
  },
  {
    header: 'Para la clase',
    words: [
      { text: 'Mañana' },
      { text: 'vamos' },
      { text: 'al' },
      { text: 'parque', emoji: '🌳' },
      { text: 'juntos' },
    ],
    blank: 3,
    speech: 'Mañana vamos al parque juntos.',
    wrong: [
      { label: 'mercado', emoji: '🛒' },
      { label: 'cine', emoji: '🎬' },
      { label: 'museo', emoji: '🏛️' },
    ],
    level: 3,
  },
  {
    header: 'Para Fer',
    words: [
      { text: 'Gracias' },
      { text: 'por' },
      { text: 'ayudarme', emoji: '🤝' },
      { text: 'con' },
      { text: 'la' },
      { text: 'tarea', emoji: '📚' },
    ],
    blank: 2,
    speech: 'Gracias por ayudarme con la tarea.',
    wrong: [
      { label: 'esconderme', emoji: '🙈' },
      { label: 'cantarme', emoji: '🎤' },
      { label: 'olvidarme', emoji: '🤔' },
    ],
    level: 3,
  },
  {
    header: 'Para ti',
    words: [
      { text: 'Te' },
      { text: 'deseo' },
      { text: 'un' },
      { text: 'buen' },
      { text: 'día', emoji: '☀️' },
    ],
    blank: 4,
    speech: 'Te deseo un buen día.',
    wrong: [
      { label: 'pastel', emoji: '🎂' },
      { label: 'viaje', emoji: '✈️' },
      { label: 'cuento', emoji: '📖' },
    ],
    level: 3,
  },
  {
    header: 'Para Julia',
    words: [
      { text: 'Quiero' },
      { text: 'aprender' },
      { text: 'a' },
      { text: 'leer', emoji: '📖' },
      { text: 'contigo' },
    ],
    blank: 3,
    speech: 'Quiero aprender a leer contigo.',
    wrong: [
      { label: 'bailar', emoji: '💃' },
      { label: 'silbar', emoji: '🎶' },
      { label: 'nadar', emoji: '🏊' },
    ],
    level: 3,
  },
  {
    header: 'Para el salón',
    words: [
      { text: 'Cuando' },
      { text: 'termines' },
      { text: 'guardamos', emoji: '📦' },
      { text: 'los' },
      { text: 'colores', emoji: '🖍️' },
      { text: 'en' },
      { text: 'la' },
      { text: 'caja', emoji: '🗃️' },
    ],
    blank: 2,
    speech: 'Cuando termines, guardamos los colores en la caja.',
    wrong: [
      { label: 'tiramos', emoji: '🗑️' },
      { label: 'pintamos', emoji: '🖌️' },
      { label: 'prestamos', emoji: '🤲' },
    ],
    level: 4,
  },
  {
    header: 'Para la abuela',
    words: [
      { text: 'Mi' },
      { text: 'abuela' },
      { text: 'me' },
      { text: 'enseñó' },
      { text: 'a' },
      { text: 'sembrar', emoji: '🌱' },
    ],
    blank: 5,
    speech: 'Mi abuela me enseñó a sembrar.',
    wrong: [
      { label: 'dormir', emoji: '😴' },
      { label: 'volar', emoji: '🕊️' },
      { label: 'nadar', emoji: '🏊' },
    ],
    level: 4,
  },
  {
    header: 'Para el sábado',
    words: [
      { text: 'El' },
      { text: 'sábado', emoji: '📅' },
      { text: 'iremos' },
      { text: 'al' },
      { text: 'zoológico', emoji: '🦁' },
    ],
    blank: 1,
    speech: 'El sábado iremos al zoológico.',
    wrong: [
      { label: 'ayer', emoji: '⏪' },
      { label: 'nunca', emoji: '🚫' },
      { label: 'temprano', emoji: '⏰' },
    ],
    level: 4,
  },
  {
    header: 'Con cariño',
    words: [
      { text: 'Querida' },
      { text: 'abuela' },
      { text: 'te' },
      { text: 'extraño', emoji: '🥺' },
    ],
    blank: 3,
    speech: 'Querida abuela, te extraño.',
    wrong: [
      { label: 'corro', emoji: '🏃' },
      { label: 'escondo', emoji: '🙈' },
      { label: 'olvido', emoji: '🤔' },
    ],
    level: 4,
  },
];

function composePromptsForLevel(level: number): ComposePrompt[] {
  return COMPOSE_PROMPTS.filter((prompt) => prompt.level <= level);
}


const STORY_POSITIONS = ['primero', 'en medio', 'al final'] as const;

function storyImage(sceneId: string): string {
  return `packs/cuentos/story/${sceneId}.webp`;
}

export interface QuestionSpeechLine {
  id: string;
  text: string;
  lang: 'es-MX' | 'en-US';
}function speechSlug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Todas las preguntas que el juego puede pronunciar, para grabarlas en el factory.
export function questionSpeechLines(): QuestionSpeechLine[] {
  const lines: QuestionSpeechLine[] = [];
  const seen = new Set<string>();
  const add = (prefix: string, text: string, lang: 'es-MX' | 'en-US' = 'es-MX') => {
    const id = `pregunta-${prefix}-${speechSlug(text)}`;
    if (seen.has(id)) return;
    seen.add(id);
    lines.push({ id, text, lang });
  };

  for (const letter of ALL_LETTERS) add('letra', `Encuentra la letra ${letter}`);
  for (const entry of SOUND_WORDS) add('sonido', `¿Con qué letra empieza ${entry.word}?`);
  for (const entry of DETECTIVE_WORDS) {
    add('detective', `${entry.clue} Es ${entry.word}. ¿Con qué letra empieza?`);
  }
  for (const entry of imageWordBank()) add('imagen', `Toca la imagen de ${entry.word}`);
  add('conteo', '¿Cuántos hay?');
  for (const toy of TOYS) add('conteo', `¿Cuántos ${toy.name} hay?`);
  for (let target = 2; target <= 15; target += 1) {
    add('cantidad', `Toca el grupo que tiene ${target} objetos`);
  }
  add('comparar', '¿Cuál grupo tiene más?');
  add('comparar', '¿Cuál grupo tiene menos?');
  for (const color of COLORS) add('color', `Find the color ${color.en}.`, 'en-US');
  for (const animal of ANIMALS) add('animales', `How many ${animal.enPlural} do you see?`, 'en-US');
  for (const object of ENGLISH_OBJECTS) add('objetos', `Find the ${object.en}.`, 'en-US');
  for (const greeting of GREETINGS) add('saludo', greeting.speech, 'en-US');
  for (const instruction of INSTRUCTIONS) add('instruccion', instruction.speech, 'en-US');
  for (const word of NUMBER_WORDS) add('numero', `Find number ${word}.`, 'en-US');
  add('numero', 'Tap the word for this number.', 'en-US');
  for (const word of [
    ...ENGLISH_SCHOOL_THINGS,
    ...ENGLISH_SENSES,
    ...ENGLISH_ACTIONS,
    ...ENGLISH_HOUSE,
  ]) {
    add('palabras', `Find the picture for ${word.en}.`, 'en-US');
  }
  add('patron', 'Mira el patrón y toca la figura que sigue.');
  for (const shape of SHAPES) add('figura', `Toca ${shape.article} ${shape.name}.`);
  add('sumas', '¿Cuántos hay en total?');
  add('restas', '¿Cuántos quedan?');
  add('clasificar', 'Toca el que no pertenece al grupo.');
  add('medir', 'Toca la torre más alta.');
  add('medir', 'Toca la torre más baja.');
  for (const pair of RHYME_PAIRS) add('rima', `¿Qué rima con ${pair.word}?`);
  for (const entry of SYLLABLE_WORDS) add('silaba', `Completa la palabra ${entry.word}`);
  for (const entry of SYLLABLE_WORDS) add('letra', `¿Qué letra falta en ${entry.word}?`);
  for (const sequence of STORY_SEQUENCES) {
    for (const position of STORY_POSITIONS) {
      add('historia', `¿Qué escena va ${position} en ${sequence.title}?`);
    }
  }
  for (const prompt of MESSAGE_PROMPTS) add('mensaje', `${prompt.speaker} dice: ${prompt.message}`);
  for (const prompt of SPATIAL_PROMPTS) add('intencion', `${prompt.speaker} dice: ${prompt.message}`);
  for (const prompt of COMPOSE_PROMPTS) add('escribir', `Completa el mensaje: ${prompt.speech}`);

  return lines;
}

function numericOptions(rng: Rng, correct: number, max: number, count: number): number[] {
  const values = new Set<number>([correct]);
  let guard = 0;
  while (values.size < count && guard < 80) {
    guard += 1;
    const delta = randomInt(rng, -3, 3);
    const candidate = correct + delta;
    if (candidate >= 1 && candidate <= max) values.add(candidate);
  }
  for (let candidate = 1; candidate <= max && values.size < count; candidate += 1) {
    values.add(candidate);
  }
  return shuffle(rng, [...values]);
}

function soundsForLevel(level: number): SoundWord[] {
  if (level === 1) return SOUND_WORDS.filter((entry) => VOWELS.includes(entry.letter));
  if (level === 2) {
    return SOUND_WORDS.filter((entry) => [...VOWELS, 'M', 'P', 'S', 'L'].includes(entry.letter));
  }
  return SOUND_WORDS;
}

function detectiveWordsForLevel(level: number): DetectiveWord[] {
  const pool = LETTER_POOLS[level - 1];
  return DETECTIVE_WORDS.filter((entry) => pool.includes(entry.letter));
}

function syllableWordsForLevel(level: number): SyllableWord[] {
  if (level === 4) return SYLLABLE_WORDS;
  return SYLLABLE_WORDS.filter((entry) => {
    const count = entry.syllables.length;
    return level === 1 ? count === 2 : level === 2 ? count >= 2 && count <= 3 : count >= 3;
  });
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function letterWordsForLevel(level: number): SyllableWord[] {
  return SYLLABLE_WORDS.filter((entry) => {
    const length = entry.word.length;
    return level === 1 ? length === 3 : level === 2 ? length <= 5 : level === 3 ? length >= 5 && length <= 7 : true;
  });
}

const ROUTE_DELTA: Record<RouteDirection, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

const ROUTE_OPTION_META: Record<RouteDirection, { label: string; sublabel: string }> = {
  up: { label: '↑', sublabel: 'arriba' },
  down: { label: '↓', sublabel: 'abajo' },
  left: { label: '←', sublabel: 'izquierda' },
  right: { label: '→', sublabel: 'derecha' },
};

function routeDirection(from: { x: number; y: number }, to: { x: number; y: number }): RouteDirection {
  if (to.x > from.x) return 'right';
  if (to.x < from.x) return 'left';
  return to.y > from.y ? 'down' : 'up';
}

function toRouteCells(path: { x: number; y: number }[]): RouteCell[] {
  return path.map((cell, index) => {
    const next = path[index + 1];
    return next
      ? { x: cell.x, y: cell.y, dir: routeDirection(cell, next) }
      : { x: cell.x, y: cell.y };
  });
}

function serpentineRoute(cols: number, rows: number): { x: number; y: number }[] {
  const cells: { x: number; y: number }[] = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      cells.push({ x: y % 2 === 0 ? x : cols - 1 - x, y });
    }
  }
  return cells;
}

function generateRoute(rng: Rng, cols: number, rows: number, count: number): RouteCell[] {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    const start = { x: randomInt(rng, 0, cols - 1), y: randomInt(rng, 0, rows - 1) };
    const path = [start];
    const visited = new Set([`${start.x},${start.y}`]);
    while (path.length < count) {
      const current = path[path.length - 1];
      const candidates = ROUTE_DIRECTIONS.filter((dir) => {
        const nx = current.x + ROUTE_DELTA[dir].dx;
        const ny = current.y + ROUTE_DELTA[dir].dy;
        return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !visited.has(`${nx},${ny}`);
      });
      if (candidates.length === 0) break;
      const dir = pick(rng, candidates);
      const next = { x: current.x + ROUTE_DELTA[dir].dx, y: current.y + ROUTE_DELTA[dir].dy };
      path.push(next);
      visited.add(`${next.x},${next.y}`);
    }
    if (path.length === count) return toRouteCells(path);
  }
  return toRouteCells(serpentineRoute(cols, rows).slice(0, count));
}

function generateOne(
  activity: ActivityDefinition,
  rawLevel: number,
  rng: Rng,
  index: number,
): Question {
  const level = clampLevel(rawLevel);
  const base = {
    id: questionId(activity.kind, rng),
    kind: activity.kind,
    skillIds: activity.skills,
    difficulty: level,
  };

  switch (activity.kind) {
    case 'find-letter': {
      const pool = LETTER_POOLS[level - 1];
      const target = pick(rng, pool);
      const optionCount = level === 1 ? 3 : level === 2 ? 4 : level === 3 ? 4 : 5;
      const distractors = sample(
        rng,
        pool.filter((letter) => letter !== target),
        optionCount - 1,
      );
      const letters = shuffle(rng, [target, ...distractors]);
      return {
        ...base,
        instruction: `Encuentra la letra «${target}»`,
        speechEs: `Encuentra la letra ${target}`,
        display: { type: 'emoji', emoji: '🔤', caption: 'Toca la letra correcta' },
        options: letters.map((letter) => ({ id: letter, label: letter })),
        correctOptionId: target,
      };
    }

    case 'initial-sound': {
      const pool = LETTER_POOLS[level - 1];
      const optionCount = level === 1 ? 3 : level === 2 ? 4 : level === 3 ? 4 : 5;
      if (activity.id === 'lectura-detective') {
        const entry = pick(rng, detectiveWordsForLevel(level));
        const distractors = sample(
          rng,
          pool.filter((letter) => letter !== entry.letter),
          optionCount - 1,
        );
        const letters = shuffle(rng, [entry.letter, ...distractors]);
        return {
          ...base,
          instruction: 'Escucha la pista y toca la letra con la que empieza.',
          speechEs: `${entry.clue} Es ${entry.word}. ¿Con qué letra empieza?`,
          display: { type: 'text', text: entry.clue, subtext: `«${entry.word}»` },
          options: letters.map((letter) => ({ id: letter, label: letter })),
          correctOptionId: entry.letter,
        };
      }
      const entry = pick(rng, soundsForLevel(level));
      const distractors = sample(
        rng,
        pool.filter((letter) => letter !== entry.letter),
        optionCount - 1,
      );
      const letters = shuffle(rng, [entry.letter, ...distractors]);
      return {
        ...base,
        instruction: `¿Con qué letra empieza «${entry.word}»?`,
        speechEs: `¿Con qué letra empieza ${entry.word}?`,
        display: { type: 'emoji', emoji: entry.emoji, caption: entry.word },
        options: letters.map((letter) => ({ id: letter, label: letter })),
        correctOptionId: entry.letter,
      };
    }

    case 'image-word': {
      const bank = imageWordBank();
      const words =
        level === 1 ? bank.slice(0, 6) : level === 2 ? bank.slice(0, 12) : bank;
      const target = pick(rng, words);
      const optionCount = level <= 2 ? 3 : 4;
      const distractors = sample(
        rng,
        bank.filter((entry) => entry.word !== target.word),
        optionCount - 1,
      );
      const choices = shuffle(rng, [target, ...distractors]);
      return {
        ...base,
        instruction: `Toca la imagen de «${target.word}»`,
        speechEs: `Toca la imagen de ${target.word}`,
        display: { type: 'text', text: target.word },
        options: choices.map((entry) => ({ id: entry.word, emoji: entry.emoji })),
        correctOptionId: target.word,
      };
    }

    case 'count-objects': {
      const max = [5, 10, 15, 20][level - 1];
      const count = randomInt(rng, 1, max);
      const toy = pick(rng, TOYS);
      const optionCount = level === 1 ? 3 : 4;
      const values = numericOptions(rng, count, max, optionCount);
      return {
        ...base,
        instruction: count === 1 ? '¿Cuántos hay?' : `¿Cuántos ${toy.name} hay?`,
        speechEs: count === 1 ? '¿Cuántos hay?' : `¿Cuántos ${toy.name} hay?`,
        display: { type: 'group', emoji: toy.emoji, count },
        options: values.map((value) => ({ id: `n-${value}`, label: `${value}` })),
        correctOptionId: `n-${count}`,
      };
    }

    case 'market-serve': {
      const max = [4, 6, 8, 10][level - 1];
      const count = randomInt(rng, 1, max);
      const product = pick(rng, MARKET_PRODUCTS);
      const customer = pick(rng, MARKET_CUSTOMERS);
      const optionCount = level === 1 ? 3 : 4;
      const values = numericOptions(rng, count, max, optionCount);
      const productName = count === 1 ? product.singular : product.plural;
      return {
        ...base,
        instruction: 'Cuenta lo que pide y elige la canasta.',
        speechEs: `${customer.name} pide ${count} ${productName}. ¿Cuál canasta le llevas?`,
        display: {
          type: 'market',
          customer: customer.emoji,
          customerName: customer.name,
          product: product.emoji,
          productName,
          count,
        },
        options: values.map((value) => ({ id: `n-${value}`, emoji: product.emoji, count: value })),
        correctOptionId: `n-${count}`,
      };
    }

    case 'number-quantity': {
      if (activity.id === 'mate-constructor') {
        const max = [5, 10, 12, 15][level - 1];
        const target = randomInt(rng, 2, max);
        const emoji = pick(rng, ['⭐', '🍎', '🎈', '🧸']);
        const optionCount = level <= 2 ? 3 : 4;
        const values = numericOptions(rng, target, max, optionCount);
        return {
          ...base,
          instruction: `Toca el grupo que tiene ${target} objetos`,
          speechEs: `Toca el grupo que tiene ${target} objetos`,
          display: { type: 'numeral', value: target },
          options: values.map((value) => ({ id: `n-${value}`, emoji, count: value })),
          correctOptionId: `n-${target}`,
        };
      }
      const max = [5, 10, 12, 15][level - 1];
      const target = randomInt(rng, 2, max);
      const emoji = pick(rng, ['⭐', '🍎', '🎈', '🧸']);
      const values = numericOptions(rng, target, max, 3);
      return {
        ...base,
        instruction: `Toca el grupo que tiene ${target} objetos`,
        speechEs: `Toca el grupo que tiene ${target} objetos`,
        display: { type: 'text', text: `${target}` },
        options: values.map((value) => ({
          id: `n-${value}`,
          emoji,
          count: value,
        })),
        correctOptionId: `n-${target}`,
      };
    }

    case 'compare-groups': {
      const max = [5, 8, 10, 12][level - 1];
      const emoji = pick(rng, ['⭐', '🍎', '🎈', '🧸', '🌼']);
      const left = randomInt(rng, 1, max);
      let right = randomInt(rng, 1, max);
      if (right === left) right = right === max ? Math.max(1, right - 1) : right + 1;
      const askMore = level <= 2 ? true : rng() < 0.5;
      const leftWins = askMore ? left > right : left < right;
      return {
        ...base,
        instruction: askMore ? '¿Cuál grupo tiene más?' : '¿Cuál grupo tiene menos?',
        speechEs: askMore ? '¿Cuál grupo tiene más?' : '¿Cuál grupo tiene menos?',
        display: { type: 'compare', left: { emoji, count: left }, right: { emoji, count: right } },
        options: [
          { id: 'left', label: 'Izquierda' },
          { id: 'right', label: 'Derecha' },
        ],
        correctOptionId: leftWins ? 'left' : 'right',
      };
    }

    case 'finish-pattern': {
      if (activity.id === 'mate-detective-patrones') {
        const unit = pick(rng, DETECTIVE_PATTERN_UNITS[level]);
        const length = [6, 7, 8, 9][level - 1];
        const sequence = Array.from({ length }, (_, index) => unit[index % unit.length]);
        const blank =
          level === 1
            ? length - 1
            : level === 2
              ? length - 1 - randomInt(rng, 0, 1)
              : randomInt(rng, 2, length - 2);
        const correct = sequence[blank];
        const optionCount = level === 1 ? 2 : level === 2 ? 3 : 4;
        const distractors = sample(
          rng,
          SHAPES.map((shape) => shape.id).filter((id) => id !== correct),
          optionCount - 1,
        );
        return {
          ...base,
          instruction: '¿Qué figura sigue?',
          speechEs: 'Mira el patrón y toca la figura que sigue.',
          display: {
            type: 'sequence',
            items: sequence.map((shape, index) => (index === blank ? null : shape)),
            caption: 'Detective: descubre la regla',
          },
          options: shuffle(rng, [correct, ...distractors]).map((id) => ({
            id,
            shape: id,
            label: SHAPE_BY_ID[id].name,
          })),
          correctOptionId: correct,
        };
      }
      const unit = pick(rng, PATTERN_UNITS[level]);
      const length = level === 1 ? 5 : level === 2 ? 6 : level === 3 ? 7 : 8;
      const sequence = Array.from({ length }, (_, index) => unit[index % unit.length]);
      const blank = level <= 2 ? length - 1 : randomInt(rng, Math.min(2, length - 1), length - 1);
      const correct = sequence[blank];
      const optionCount = level === 1 ? 2 : level === 2 ? 3 : 4;
      const distractors = sample(
        rng,
        SHAPES.map((shape) => shape.id).filter((id) => id !== correct),
        optionCount - 1,
      );
      return {
        ...base,
        instruction: '¿Qué figura sigue?',
        speechEs: 'Mira el patrón y toca la figura que sigue.',
        display: {
          type: 'sequence',
          items: sequence.map((shape, index) => (index === blank ? null : shape)),
          caption: 'Toca la figura que sigue',
        },
        options: shuffle(rng, [correct, ...distractors]).map((id) => ({
          id,
          shape: id,
          label: SHAPE_BY_ID[id].name,
        })),
        correctOptionId: correct,
      };
    }

    case 'find-shape': {
      if (activity.id === 'mate-figuras-construccion') {
        const template = pick(rng, CONSTRUCTION_FIGURES[level]);
        const missing = randomInt(rng, 0, template.pieces.length - 1);
        const correct = template.pieces[missing].shape;
        const optionCount = level <= 2 ? 3 : 4;
        const distractors = sample(
          rng,
          SHAPES.map((shape) => shape.id).filter((id) => id !== correct),
          optionCount - 1,
        );
        return {
          ...base,
          instruction: `¿Qué figura falta para completar ${template.figure}?`,
          speechEs: `Mira ${template.figure}. ¿Qué figura falta para completarla?`,
          display: {
            type: 'construction',
            figure: template.figure,
            pieces: template.pieces.map((piece) => ({ ...piece })),
            missing,
            caption: '¿Qué pieza falta?',
          },
          options: shuffle(rng, [correct, ...distractors]).map((id) => ({
            id,
            shape: id,
            label: SHAPE_BY_ID[id].name,
          })),
          correctOptionId: correct,
        };
      }
      const pool = SHAPES.slice(0, level === 1 ? 3 : level === 2 ? 4 : 5);
      const target = pick(rng, pool);
      const optionCount = level === 1 ? 3 : level === 2 ? 4 : level === 3 ? 4 : 5;
      const distractors = sample(
        rng,
        pool.filter((shape) => shape.id !== target.id),
        optionCount - 1,
      );
      return {
        ...base,
        instruction: `Toca ${target.article} ${target.name}`,
        speechEs: `Toca ${target.article} ${target.name}.`,
        display: { type: 'text', text: target.name.toUpperCase(), subtext: 'Elige la figura' },
        options: shuffle(rng, [target, ...distractors]).map((shape) => ({
          id: shape.id,
          shape: shape.id,
          label: shape.name,
        })),
        correctOptionId: target.id,
      };
    }

    case 'sum-objects': {
      if (activity.id === 'mate-sumas-movimiento') {
        const maxTotal = [5, 7, 10, 10][level - 1];
        const left = randomInt(rng, 1, maxTotal - 1);
        const right = randomInt(rng, 1, Math.min(maxTotal - left, 5));
        const total = left + right;
        const toy = pick(rng, TOYS);
        const values = numericOptions(rng, total, maxTotal, level === 1 ? 3 : 4);
        return {
          ...base,
          instruction: '¿Cuántos hay en total?',
          speechEs: '¿Cuántos hay en total?',
          display: {
            type: 'math',
            emoji: toy.emoji,
            left,
            op: '+',
            right,
            caption: 'Cuenta todos',
            animated: true,
          },
          options: values.map((value) => ({ id: `n-${value}`, label: `${value}` })),
          correctOptionId: `n-${total}`,
        };
      }
      const maxTotal = [5, 7, 10, 10][level - 1];
      const left = randomInt(rng, 1, maxTotal - 1);
      const right = randomInt(rng, 1, Math.min(maxTotal - left, 5));
      const total = left + right;
      const toy = pick(rng, TOYS);
      const values = numericOptions(rng, total, maxTotal, level === 1 ? 3 : 4);
      return {
        ...base,
        instruction: '¿Cuántos hay en total?',
        speechEs: '¿Cuántos hay en total?',
        display: { type: 'math', emoji: toy.emoji, left, op: '+', right, caption: 'Cuenta todos' },
        options: values.map((value) => ({ id: `n-${value}`, label: `${value}` })),
        correctOptionId: `n-${total}`,
      };
    }

    case 'sub-objects': {
      if (activity.id === 'mate-restas-movimiento') {
        const maxStart = [5, 8, 10, 10][level - 1];
        const start = randomInt(rng, 2, maxStart);
        const removed = randomInt(rng, 1, start - 1);
        const remaining = start - removed;
        const toy = pick(rng, TOYS);
        const values = numericOptions(rng, remaining, maxStart, level === 1 ? 3 : 4);
        return {
          ...base,
          instruction: '¿Cuántos quedan?',
          speechEs: '¿Cuántos quedan?',
          display: {
            type: 'math',
            emoji: toy.emoji,
            left: start,
            op: '−',
            right: removed,
            caption: 'Quita los que se van',
            animated: true,
          },
          options: values.map((value) => ({ id: `n-${value}`, label: `${value}` })),
          correctOptionId: `n-${remaining}`,
        };
      }
      const maxStart = [5, 8, 10, 10][level - 1];
      const start = randomInt(rng, 2, maxStart);
      const removed = randomInt(rng, 1, start - 1);
      const remaining = start - removed;
      const toy = pick(rng, TOYS);
      const values = numericOptions(rng, remaining, maxStart, level === 1 ? 3 : 4);
      return {
        ...base,
        instruction: '¿Cuántos quedan?',
        speechEs: '¿Cuántos quedan?',
        display: {
          type: 'math',
          emoji: toy.emoji,
          left: start,
          op: '−',
          right: removed,
          caption: 'Quita los que se van',
        },
        options: values.map((value) => ({ id: `n-${value}`, label: `${value}` })),
        correctOptionId: `n-${remaining}`,
      };
    }

    case 'classify-odd': {
      if (activity.id === 'mate-clasificar-fabrica') {
        const criteria: ('category' | 'color' | 'shape')[] =
          level === 1
            ? ['category']
            : level === 2
              ? ['category', 'color']
              : ['category', 'color', 'shape'];
        const criterion = pick(rng, criteria);
        const optionCount = level === 1 ? 2 : level <= 3 ? 3 : 4;
        const caption =
          criterion === 'category'
            ? 'Por grupo'
            : criterion === 'color'
              ? 'Por color'
              : 'Por forma';
        const speechEs =
          criterion === 'category'
            ? '¿En qué canasta va? Fíjate en lo que es.'
            : criterion === 'color'
              ? '¿En qué canasta va? Fíjate en su color.'
              : '¿En qué canasta va? Fíjate en su forma.';

        if (criterion === 'category') {
          const group = pick(rng, CLASSIFY_CATEGORIES);
          const others = sample(
            rng,
            CLASSIFY_CATEGORIES.filter((category) => category.id !== group.id),
            optionCount - 1,
          );
          const item = pick(rng, group.items);
          return {
            ...base,
            instruction: '¿En qué canasta va?',
            speechEs,
            display: { type: 'sort', criterion, item: { emoji: item }, caption },
            options: shuffle(rng, [group, ...others]).map((category) => ({
              id: `basket-${category.id}`,
              label: category.name,
              basket: { emoji: pick(rng, category.items) },
            })),
            correctOptionId: `basket-${group.id}`,
          };
        }

        if (criterion === 'color') {
          const itemShape = pick(rng, SORT_SHAPES);
          const colors = sample(rng, SORT_COLORS, optionCount);
          const color = pick(rng, colors);
          return {
            ...base,
            instruction: '¿En qué canasta va?',
            speechEs,
            display: {
              type: 'sort',
              criterion,
              item: { shape: itemShape, color: color.hex },
              caption,
            },
            options: shuffle(rng, colors).map((entry) => ({
              id: `basket-${entry.id}`,
              label: entry.name,
              basket: { color: entry.hex },
            })),
            correctOptionId: `basket-${color.id}`,
          };
        }

        const shapes = sample(rng, SORT_SHAPES, optionCount);
        const shape = pick(rng, shapes);
        const color = pick(rng, SORT_COLORS);
        return {
          ...base,
          instruction: '¿En qué canasta va?',
          speechEs,
          display: { type: 'sort', criterion, item: { shape, color: color.hex }, caption },
          options: shuffle(rng, shapes).map((id) => {
            const name = SHAPE_BY_ID[id].name;
            return {
              id: `basket-${id}`,
              label: name.charAt(0).toUpperCase() + name.slice(1),
              basket: { shape: id },
            };
          }),
          correctOptionId: `basket-${shape}`,
        };
      }
      const group = pick(rng, CLASSIFY_CATEGORIES);
      const other = pick(
        rng,
        CLASSIFY_CATEGORIES.filter((category) => category.id !== group.id),
      );
      const items = sample(rng, group.items, 3);
      const odd = pick(rng, other.items);
      const options = shuffle(rng, [
        ...items.map((emoji, index) => ({ id: `same-${index}`, emoji })),
        { id: 'odd', emoji: odd },
      ]);
      return {
        ...base,
        instruction: 'Toca el que no pertenece al grupo',
        speechEs: 'Toca el que no pertenece al grupo.',
        display: { type: 'emoji', emoji: '🧺', caption: 'Uno es diferente' },
        options,
        correctOptionId: 'odd',
      };
    }

    case 'compare-height': {
      if (activity.id === 'mate-medir-mundo') {
        const dimension = pick(rng, ['height', 'weight', 'capacity'] as const);
        const count = level === 1 ? 2 : dimension === 'weight' ? 2 : 3;
        const askMore = level === 1 ? true : rng() < 0.5;
        let items: MeasureItem[];
        let options: QuestionOption[];
        let instruction: string;
        let caption: string;
        if (dimension === 'height') {
          const group = pick(rng, HEIGHT_GROUPS);
          const chosen = count === 2 ? sample(rng, group, 2) : shuffle(rng, group);
          items = chosen.map((item, index) => ({
            id: `height-${index}`,
            emoji: item.emoji,
            label: item.label,
            value: item.value,
          }));
          options = items.map((item) => ({
            id: item.id,
            emoji: item.emoji,
            label: item.label,
            size: item.value,
          }));
          instruction = askMore ? 'Toca el objeto más alto' : 'Toca el objeto más bajo';
          caption = 'Compara las alturas';
        } else if (dimension === 'weight') {
          const group = pick(rng, WEIGHT_GROUPS);
          const chosen = sample(rng, group, count);
          items = chosen.map((item, index) => ({
            id: `weight-${index}`,
            emoji: item.emoji,
            label: item.label,
            value: item.value,
          }));
          options = items.map((item) => ({ id: item.id, emoji: item.emoji, label: item.label }));
          instruction = askMore ? 'Toca el objeto que pesa más' : 'Toca el objeto que pesa menos';
          caption = 'Mira el sube y baja';
        } else {
          const containers = sample(rng, CAPACITY_CONTAINERS, count);
          const fills = sample(rng, CAPACITY_LEVELS, count);
          items = containers.map((container, index) => ({
            id: container.id,
            label: container.label,
            value: fills[index],
            color: container.color,
          }));
          options = items.map((item) => ({
            id: item.id,
            label: item.label,
            color: item.color,
            fill: item.value,
          }));
          instruction = askMore
            ? 'Toca el recipiente con más agua'
            : 'Toca el recipiente con menos agua';
          caption = 'Mira los recipientes';
        }
        const values = items.map((item) => item.value);
        const target = askMore ? Math.max(...values) : Math.min(...values);
        const correct = items.find((item) => item.value === target);
        return {
          ...base,
          instruction,
          speechEs: `${instruction}.`,
          display: { type: 'measure', dimension, items, caption },
          options: shuffle(rng, options),
          correctOptionId: correct?.id ?? options[0].id,
        };
      }
      const towerCount = level === 1 ? 2 : 3;
      const values = sample(rng, [2, 3, 4, 5, 6], towerCount);
      const askTall = level === 1 ? true : rng() < 0.5;
      const targetBars = askTall ? Math.max(...values) : Math.min(...values);
      const targetIndex = values.indexOf(targetBars);
      return {
        ...base,
        instruction: askTall ? 'Toca la torre más alta' : 'Toca la torre más baja',
        speechEs: askTall ? 'Toca la torre más alta.' : 'Toca la torre más baja.',
        display: {
          type: 'height',
          caption: askTall ? 'Compara las torres' : 'Busca la torre más baja',
        },
        options: values.map((bars, index) => ({ id: `tower-${index}`, bars })),
        correctOptionId: `tower-${targetIndex}`,
      };
    }

    case 'find-color': {
      // El temario K2 pide los siete colores (sin café) desde el primer nivel.
      const pool = COLORS.slice(0, level >= 4 ? 8 : 7);
      const target = pick(rng, pool);
      const distractors = sample(
        rng,
        pool.filter((color) => color.id !== target.id),
        3,
      );
      const choices = shuffle(rng, [target, ...distractors]);
      return {
        ...base,
        instruction: `Find the color ${target.en}.`,
        speechEn: `Find the color ${target.en}.`,
        speechEs: `Encuentra el color ${target.es}.`,
        display: { type: 'text', text: 'Listen and choose' },
        options: choices.map((color) => ({
          id: color.id,
          label: color.en,
          color: color.hex,
        })),
        correctOptionId: target.id,
      };
    }

    case 'count-animals': {
      const max = [5, 8, 10, 10][level - 1];
      const count = randomInt(rng, 1, max);
      const animal = pick(rng, ANIMALS);
      const values = numericOptions(rng, count, max, 3);
      return {
        ...base,
        instruction: `How many ${animal.enPlural} do you see?`,
        speechEn: `How many ${animal.enPlural} do you see?`,
        speechEs: `¿Cuántos ${animal.es} ves?`,
        display: { type: 'group', emoji: animal.emoji, image: animal.image, count },
        options: values.map((value) => ({
          id: `n-${value}`,
          label: NUMBER_WORDS[value - 1] ?? `${value}`,
          sublabel: `${value}`,
        })),
        correctOptionId: `n-${count}`,
      };
    }

    case 'match-word': {
      const bank = ENGLISH_WORD_BANKS[activity.id] ?? ENGLISH_OBJECTS;
      const target = pick(rng, bank);
      const optionCount = Math.min(bank.length, level <= 2 ? 3 : 4);
      const distractors = sample(
        rng,
        bank.filter((entry) => entry.en !== target.en),
        optionCount - 1,
      );
      const choices = shuffle(rng, [target, ...distractors]);
      return {
        ...base,
        instruction: `Tap the picture for “${target.en}”.`,
        speechEn:
          activity.id === 'ingles-objetos'
            ? `Find the ${target.en}.`
            : `Find the picture for ${target.en}.`,
        speechEs:
          activity.id === 'ingles-objetos'
            ? `Encuentra ${target.es}.`
            : `Toca el dibujo de ${target.es}.`,
        display: { type: 'text', text: target.en },
        options: choices.map((entry) => ({
          id: entry.en,
          image: entry.image,
        })),
        correctOptionId: target.en,
      };
    }

    case 'greeting-choice': {
      const target = pick(rng, GREETINGS);
      const choices = shuffle(rng, GREETINGS);
      return {
        ...base,
        instruction: 'Listen and choose the greeting.',
        speechEn: target.speech,
        speechEs: `Escucha y elige el saludo: ${target.es}.`,
        display: {
          type: 'emoji',
          emoji: '👂',
          image: ENGLISH_LISTEN_IMAGE,
          caption: 'Listen and choose',
        },
        options: choices.map((greeting) => ({
          id: greeting.id,
          label: greeting.en,
          image: greeting.image,
        })),
        correctOptionId: target.id,
      };
    }

    case 'follow-instruction': {
      const target = pick(rng, INSTRUCTIONS);
      const choices = shuffle(rng, INSTRUCTIONS);
      return {
        ...base,
        instruction: 'Listen and follow the instruction.',
        speechEn: target.speech,
        speechEs: `Escucha y sigue la instrucción: ${target.es}.`,
        display: {
          type: 'emoji',
          emoji: '👂',
          image: ENGLISH_LISTEN_IMAGE,
          caption: 'Listen and choose',
        },
        options: choices.map((instruction) => ({
          id: instruction.id,
          label: instruction.en,
          image: instruction.image,
        })),
        correctOptionId: target.id,
      };
    }

    case 'number-word': {
      const values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const value = pick(rng, values);
      const word = NUMBER_WORDS[value - 1] ?? `${value}`;
      // Los índices pares escuchan el número y buscan la cifra; los impares leen la cifra y buscan la palabra.
      const listen = index % 2 === 0;
      const optionCount = level <= 2 ? 3 : 4;
      const nearest = values
        .filter((candidate) => candidate !== value)
        .sort((a, b) => Math.abs(a - value) - Math.abs(b - value) || a - b);
      const distractors = sample(rng, nearest.slice(0, 5), optionCount - 1);
      const choices = shuffle(rng, [value, ...distractors]);
      const instruction = listen ? `Find number ${word}.` : 'Tap the word for this number.';
      const speechEs = listen
        ? `Encuentra el número ${NUMBER_WORDS_ES[value - 1] ?? value}.`
        : 'Toca la palabra para este número.';
      return {
        ...base,
        instruction,
        speechEn: instruction,
        speechEs,
        display: listen
          ? { type: 'text', text: 'Listen and choose' }
          : { type: 'numeral', value },
        options: choices.map((entry) =>
          listen
            ? { id: `n-${entry}`, label: `${entry}` }
            : {
                id: `n-${entry}`,
                label: (NUMBER_WORDS[entry - 1] ?? `${entry}`).replace(/^./, (letter) =>
                  letter.toUpperCase(),
                ),
              },
        ),
        correctOptionId: `n-${value}`,
      };
    }

    case 'rhyme-pair': {
      const pair = pick(rng, RHYME_PAIRS);
      const optionCount = level <= 2 ? 3 : 4;
      const taken = new Set([pair.word, pair.rhyme]);
      const distractors = sample(
        rng,
        imageWordBank().filter((entry) => !taken.has(entry.word)),
        optionCount - 1,
      );
      const options = shuffle(rng, [
        { id: pair.rhyme, label: pair.rhyme, emoji: pair.rhymeEmoji },
        ...distractors.map((entry) => ({ id: entry.word, label: entry.word, emoji: entry.emoji })),
      ]);
      return {
        ...base,
        instruction: `¿Qué rima con «${pair.word}»?`,
        speechEs: `¿Qué rima con ${pair.word}?`,
        display: { type: 'emoji', emoji: pair.emoji, caption: pair.word },
        options,
        correctOptionId: pair.rhyme,
      };
    }

    case 'syllable-next': {
      const entry = pick(rng, syllableWordsForLevel(level));
      const blank =
        level === 1
          ? entry.syllables.length - 1
          : randomInt(rng, 0, entry.syllables.length - 1);
      const correct = entry.syllables[blank];
      const optionCount = level <= 2 ? 3 : 4;
      const used = new Set(entry.syllables);
      const pool = [...new Set(SYLLABLE_WORDS.flatMap((word) => word.syllables))].filter(
        (syllable) => !used.has(syllable),
      );
      const options = shuffle(rng, [correct, ...sample(rng, pool, optionCount - 1)]).map(
        (syllable) => ({ id: syllable, label: syllable }),
      );
      return {
        ...base,
        instruction: `Completa la palabra «${entry.word}»`,
        speechEs: `Completa la palabra ${entry.word}`,
        display: {
          type: 'syllables',
          items: entry.syllables.map((syllable, index) => (index === blank ? null : syllable)),
          caption: entry.word,
          emoji: entry.emoji,
        },
        options,
        correctOptionId: correct,
      };
    }

    case 'letter-next': {
      const entry = pick(rng, letterWordsForLevel(level));
      const letters = [...entry.word.toUpperCase()];
      // Solo letras sin repetir: si la letra apareciera dos veces, el hueco
      // tendría más de una respuesta válida.
      const unique = letters
        .map((letter, index) =>
          letters.filter((candidate) => candidate === letter).length === 1 ? index : -1,
        )
        .filter((index) => index >= 0);
      const blank =
        level === 1
          ? unique[unique.length - 1]
          : level === 2
            ? rng() < 0.5
              ? unique[unique.length - 1]
              : unique[0]
            : pick(rng, unique);
      const correct = letters[blank];
      const optionCount = level <= 2 ? 3 : 4;
      const used = new Set(letters);
      const pool = [...ALPHABET].filter((letter) => !used.has(letter));
      const options = shuffle(rng, [correct, ...sample(rng, pool, optionCount - 1)]).map(
        (letter) => ({ id: letter, label: letter }),
      );
      return {
        ...base,
        instruction: `¿Qué letra falta en «${entry.word}»?`,
        speechEs: `¿Qué letra falta en ${entry.word}?`,
        display: {
          type: 'letters',
          items: letters.map((letter, index) => (index === blank ? null : letter)),
          caption: entry.word,
          emoji: entry.emoji,
        },
        options,
        correctOptionId: correct,
      };
    }

    case 'story-order': {
      const sequence = pick(rng, STORY_SEQUENCES);
      const blank =
        level === 1
          ? 2
          : level === 2
            ? rng() < 0.5
              ? 2
              : 0
            : pick(rng, [0, 1, 2]);
      const position = STORY_POSITIONS[blank];
      const correctScene = sequence.scenes[blank];
      const used = new Set(sequence.scenes.map((scene) => scene.sceneId));
      const pool = STORY_SEQUENCES.flatMap((entry) => entry.scenes).filter(
        (scene) => !used.has(scene.sceneId),
      );
      const optionCount = level <= 2 ? 3 : 4;
      const options: QuestionOption[] = shuffle(rng, [
        correctScene,
        ...sample(rng, pool, optionCount - 1),
      ]).map((scene) => ({
        id: scene.sceneId,
        label: scene.caption,
        image: storyImage(scene.sceneId),
      }));
      return {
        ...base,
        instruction: `¿Qué escena va ${position}?`,
        speechEs: `¿Qué escena va ${position} en ${sequence.title}?`,
        display: {
          type: 'story',
          items: sequence.scenes.map((scene, index) =>
            index === blank
              ? null
              : { image: storyImage(scene.sceneId), caption: scene.caption },
          ),
          caption: sequence.title,
        },
        options,
        correctOptionId: correctScene.sceneId,
      };
    }

    case 'message-choice': {
      const intent = activity.id === 'lectura-intencion';
      const prompt = pick(rng, intent ? spatialPromptsForLevel(level) : messagePromptsForLevel(level));
      const optionCount = level <= 2 ? 3 : 4;
      const distractors = sample(rng, prompt.wrong, optionCount - 1);
      const options: QuestionOption[] = shuffle(rng, [
        { id: 'respuesta', label: prompt.answer.label, emoji: prompt.answer.emoji },
        ...distractors.map((action, index) => ({
          id: `otra-${index + 1}`,
          label: action.label,
          emoji: action.emoji,
        })),
      ]);
      return {
        ...base,
        instruction: intent
          ? 'Escucha el mensaje y elige qué quiso decir.'
          : 'Escucha el mensaje y elige qué hacer.',
        speechEs: `${prompt.speaker} dice: ${prompt.message}`,
        display: {
          type: 'message',
          speaker: prompt.speaker,
          emoji: prompt.speakerEmoji,
          text: prompt.message,
        },
        options,
        correctOptionId: 'respuesta',
      };
    }

    case 'message-compose': {
      const prompt = pick(rng, composePromptsForLevel(level));
      const missing = prompt.words[prompt.blank];
      const optionCount = level <= 2 ? 3 : 4;
      const distractors = sample(rng, prompt.wrong, optionCount - 1);
      const options: QuestionOption[] = shuffle(rng, [
        { id: 'sello', label: missing.text, emoji: missing.emoji },
        ...distractors.map((word, index) => ({
          id: `otra-${index + 1}`,
          label: word.label,
          emoji: word.emoji,
        })),
      ]);
      return {
        ...base,
        instruction: 'Completa el mensaje con el sello que falta.',
        speechEs: `Completa el mensaje: ${prompt.speech}`,
        display: {
          type: 'message-compose',
          header: prompt.header,
          words: prompt.words.map((word, index) => (index === prompt.blank ? null : word)),
        },
        options,
        correctOptionId: 'sello',
      };
    }

    case 'routine-order': {
      const stepsCount = level === 4 ? 4 : 3;
      const routines = ROUTINE_SEQUENCES.filter((routine) => routine.steps.length === stepsCount);
      const routine = pick(rng, routines);
      const last = routine.steps.length - 1;
      const missing =
        level === 1 ? last : level === 2 ? (rng() < 0.5 ? 0 : last) : randomInt(rng, 0, last);
      const before = missing > 0 ? routine.steps[missing - 1] : null;
      const after = missing < last ? routine.steps[missing + 1] : null;
      let side: 'antes' | 'después';
      let neighbor: RoutineStep;
      if (!before) {
        side = 'antes';
        neighbor = routine.steps[missing + 1];
      } else if (!after) {
        side = 'después';
        neighbor = before;
      } else if (rng() < 0.5) {
        side = 'antes';
        neighbor = after;
      } else {
        side = 'después';
        neighbor = before;
      }
      const instruction = `¿Qué actividad va ${side} de ${neighbor.label.toLowerCase()}?`;
      const correct = routine.steps[missing];
      const optionCount = level <= 2 ? 3 : 4;
      const seen = new Set([correct.label]);
      const candidates: RoutineStep[] = [];
      const pool = [
        ...routine.steps.filter((_, index) => index !== missing),
        ...ROUTINE_SEQUENCES.filter((entry) => entry.id !== routine.id).flatMap((entry) => entry.steps),
      ];
      for (const step of pool) {
        if (seen.has(step.label)) continue;
        seen.add(step.label);
        candidates.push(step);
      }
      const distractors = sample(rng, candidates, optionCount - 1);
      const choices = shuffle(rng, [correct, ...distractors]);
      return {
        ...base,
        instruction,
        speechEs: instruction,
        display: { type: 'routine', steps: routine.steps, missing, caption: routine.title },
        options: choices.map((step) => ({
          id: speechSlug(step.label),
          emoji: step.emoji,
          label: step.label,
        })),
        correctOptionId: speechSlug(correct.label),
      };
    }

    case 'map-route': {
      const shapeByLevel = [
        { cols: 3, rows: 3, count: 4 },
        { cols: 4, rows: 3, count: 5 },
        { cols: 4, rows: 4, count: 6 },
        { cols: 5, rows: 4, count: rng() < 0.5 ? 7 : 8 },
      ] as const;
      const { cols, rows, count } = shapeByLevel[level - 1];
      const cells = generateRoute(rng, cols, rows, count);
      const lastMove = cells.length - 2;
      const missing =
        level === 1
          ? lastMove
          : level === 2
            ? rng() < 0.5
              ? lastMove
              : lastMove - 1
            : randomInt(rng, 1, lastMove);
      const correctDir = cells[missing].dir;
      if (!correctDir) throw new Error('El recorrido debe tener flecha en la celda faltante');
      const optionCount = level <= 2 ? 3 : 4;
      const distractors = sample(
        rng,
        ROUTE_DIRECTIONS.filter((dir) => dir !== correctDir),
        optionCount - 1,
      );
      const options: QuestionOption[] = shuffle(rng, [correctDir, ...distractors]).map((dir) => ({
        id: dir,
        dir,
        label: ROUTE_OPTION_META[dir].label,
        sublabel: ROUTE_OPTION_META[dir].sublabel,
      }));
      return {
        ...base,
        instruction: 'Toca la flecha que falta en el camino',
        speechEs: 'Toca la flecha que falta en el camino.',
        display: {
          type: 'route',
          cols,
          rows,
          cells: cells.map((cell, index) => (index === missing ? { x: cell.x, y: cell.y } : cell)),
          missing,
        },
        options,
        correctOptionId: correctDir,
      };
    }

    default:
      return {
        ...base,
        instruction: 'Elige una respuesta',
        display: { type: 'text', text: '?' },
        options: [{ id: 'a', label: 'A' }],
        correctOptionId: 'a',
        id: `fallback-${index}`,
      };
  }
}

function questionSignature(question: Question): string {
  return `${question.kind}|${question.instruction}|${JSON.stringify(question.display)}|${question.correctOptionId}`;
}

export function generateQuestions(
  activity: ActivityDefinition,
  level: number,
  count: number,
  rng: Rng = Math.random,
): Question[] {
  const questions: Question[] = [];
  let previous = '';
  for (let index = 0; index < count; index += 1) {
    let question = generateOne(activity, level, rng, index);
    let attempts = 0;
    while (previous && questionSignature(question) === previous && attempts < 8) {
      question = generateOne(activity, level, rng, index);
      attempts += 1;
    }
    previous = questionSignature(question);
    questions.push(question);
  }
  return questions;
}

const EVALUATION_SEQUENCE = [
  'lectura-vocales',
  'mate-conteo',
  'lectura-sonidos',
  'ingles-colores',
  'lectura-imagenes',
  'ingles-animales',
  'mate-cantidad',
  'ingles-objetos',
];

export function generateEvaluationQuestions(rng: Rng = Math.random): Question[] {
  return EVALUATION_SEQUENCE.map((id) => ACTIVITY_BY_ID[id]).map((activity, index) =>
    generateOne(activity, 1, rng, index),
  );
}
