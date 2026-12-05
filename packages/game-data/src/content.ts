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
];

export const ITEM_BY_ID: Record<string, ItemDefinition> = Object.fromEntries(
  ITEMS.map((item) => [item.id, item]),
);

export const MISSIONS: MissionDefinition[] = [
  {
    id: 'm-bienvenida',
    name: 'Bienvenida a la escuela',
    description: 'Habla con la directora Ceci y completa una actividad de lectura.',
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
    description: 'Completa dos actividades de matemáticas en el patio.',
    icon: 'math',
    objectives: [{ kind: 'complete-activities', area: 'matematicas', count: 2 }],
    rewards: { stars: 5, itemId: 'badge-matematico' },
  },
  {
    id: 'm-english',
    name: 'Hello, friend!',
    description: 'Completa una actividad de inglés en el English corner.',
    icon: 'hand',
    objectives: [{ kind: 'complete-activities', area: 'ingles', count: 1 }],
    rewards: { stars: 5, itemId: 'badge-ingles' },
  },
];

export const MISSION_BY_ID: Record<string, MissionDefinition> = Object.fromEntries(
  MISSIONS.map((mission) => [mission.id, mission]),
);
