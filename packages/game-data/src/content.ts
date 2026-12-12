import type { ItemDefinition, MissionDefinition } from '@aventura/shared-types';

export const ITEMS: ItemDefinition[] = [
  {
    id: 'badge-explorador',
    name: 'Insignia Explorador',
    category: 'badge',
    icon: 'compass',
    description: 'Por dar tu primer paseo por la Escuela Modelo.',
  },
  {
    id: 'badge-matematico',
    name: 'Insignia Matemático',
    category: 'badge',
    icon: 'math',
    description: 'Por resolver actividades del Jardín Matemático.',
  },
  {
    id: 'badge-ingles',
    name: 'Insignia Hello Friend',
    category: 'badge',
    icon: 'hand',
    description: 'Por practicar inglés en el English corner.',
  },
  {
    id: 'badge-cuentacuentos',
    name: 'Insignia Cuentacuentos',
    category: 'badge',
    icon: 'journal',
    description: 'Por encontrar el Cuentacuentos escondido.',
  },
];

export const ITEM_BY_ID: Record<string, ItemDefinition> = Object.fromEntries(
  ITEMS.map((item) => [item.id, item]),
);

export const MISSIONS: MissionDefinition[] = [
  {
    id: 'm-bienvenida',
    name: 'Bienvenida a la escuela',
    description: 'Habla con la directora Ceci en el patio y completa una actividad de lectura.',
    icon: 'school',
    objectives: [
      { kind: 'talk', npcId: 'ceci', count: 1 },
      { kind: 'complete-activities', area: 'lectura', count: 1 },
    ],
    rewards: { stars: 5, itemId: 'badge-explorador' },
  },
  {
    id: 'm-jardin',
    name: 'El Jardín Matemático',
    description: 'Completa dos actividades de matemáticas en el Jardín Matemático del patio.',
    icon: 'math',
    objectives: [{ kind: 'complete-activities', area: 'matematicas', count: 2 }],
    rewards: { stars: 5, itemId: 'badge-matematico' },
  },
  {
    id: 'm-english',
    name: 'Hello, friend!',
    description: 'Entra al English corner y completa una actividad de inglés.',
    icon: 'hand',
    objectives: [{ kind: 'complete-activities', area: 'ingles', count: 1 }],
    rewards: { stars: 5, itemId: 'badge-ingles' },
  },
  {
    id: 'm-letras',
    name: 'Cazador de letras',
    description: 'Completa tres actividades de lectura en los rincones de letras.',
    icon: 'book',
    objectives: [{ kind: 'complete-activities', area: 'lectura', count: 3 }],
    rewards: { stars: 5 },
  },
  {
    id: 'm-numeros',
    name: 'Reto de números',
    description: 'Habla con la maestra Vale en 2.º B y completa dos actividades de números.',
    icon: 'math',
    objectives: [
      { kind: 'talk', npcId: 'vale', count: 1 },
      { kind: 'complete-activities', area: 'matematicas', count: 2 },
    ],
    rewards: { stars: 5 },
  },
  {
    id: 'm-cuentacuentos',
    name: 'El Cuentacuentos escondido',
    description: 'Busca el Cuentacuentos escondido y saluda a la maestra Wendy en 2.º C.',
    icon: 'journal',
    objectives: [{ kind: 'talk', npcId: 'wendy', count: 1 }],
    rewards: { stars: 5, itemId: 'badge-cuentacuentos' },
  },
  {
    id: 'm-artes',
    name: 'Artista de formas',
    description: 'Visita el salón de artes, saluda a la maestra Aranza y completa una actividad.',
    icon: 'palette',
    objectives: [
      { kind: 'talk', npcId: 'aranza', count: 1 },
      { kind: 'complete-activities', area: 'matematicas', count: 1 },
    ],
    rewards: { stars: 5 },
  },
];

export const MISSION_BY_ID: Record<string, MissionDefinition> = Object.fromEntries(
  MISSIONS.map((mission) => [mission.id, mission]),
);
