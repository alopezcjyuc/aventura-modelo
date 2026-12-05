import type { ActivityDefinition, ActivityKind, Question } from '@aventura/shared-types';

export const ACTIVITIES: ActivityDefinition[] = [
  {
    id: 'lectura-vocales',
    name: 'La letra escondida',
    area: 'lectura',
    icon: 'letters',
    description: 'Encuentra la letra que te pide la maestra.',
    kind: 'find-letter',
    skills: ['lec-letras', 'lec-vocales'],
  },
  {
    id: 'lectura-sonidos',
    name: '¿Con qué sonido empieza?',
    area: 'lectura',
    icon: 'ear',
    description: 'Escucha una palabra y descubre su primera letra.',
    kind: 'initial-sound',
    skills: ['lec-sonidos', 'lec-letras'],
  },
  {
    id: 'lectura-imagenes',
    name: 'El libro mágico',
    area: 'lectura',
    icon: 'book',
    description: 'Une palabras con sus imágenes.',
    kind: 'image-word',
    skills: ['lec-imagenes', 'lec-palabras'],
  },
  {
    id: 'mate-conteo',
    name: 'Cuenta los juguetes',
    area: 'matematicas',
    icon: 'toy',
    description: 'Cuenta los objetos y elige el número.',
    kind: 'count-objects',
    skills: ['mat-conteo', 'mat-cantidad'],
  },
  {
    id: 'mate-cantidad',
    name: 'El grupo correcto',
    area: 'matematicas',
    icon: 'math',
    description: 'Encuentra el grupo con la cantidad pedida.',
    kind: 'number-quantity',
    skills: ['mat-cantidad', 'mat-conteo'],
  },
  {
    id: 'mate-comparar',
    name: 'Más y menos',
    area: 'matematicas',
    icon: 'scale',
    description: 'Compara dos grupos y elige el que tiene más o menos.',
    kind: 'compare-groups',
    skills: ['mat-comparar', 'mat-conteo'],
  },
  {
    id: 'ingles-colores',
    name: 'Find the color',
    area: 'ingles',
    icon: 'palette',
    description: 'Listen to a color in English and find it.',
    kind: 'find-color',
    skills: ['ing-colores', 'ing-vocabulario'],
  },
  {
    id: 'ingles-animales',
    name: 'Count the animals',
    area: 'ingles',
    icon: 'paw',
    description: 'Count the animals and choose the number in English.',
    kind: 'count-animals',
    skills: ['ing-animales', 'ing-numeros'],
  },
  {
    id: 'ingles-objetos',
    name: 'Match the word',
    area: 'ingles',
    icon: 'book',
    description: 'Match English words with their pictures.',
    kind: 'match-word',
    skills: ['ing-vocabulario'],
  },
];

export const ACTIVITY_BY_ID: Record<string, ActivityDefinition> = Object.fromEntries(
  ACTIVITIES.map((activity) => [activity.id, activity]),
);

export const STATION_ACTIVITIES: Record<'lectura' | 'matematicas' | 'ingles', string[]> = {
  lectura: ['lectura-vocales', 'lectura-sonidos', 'lectura-imagenes'],
  matematicas: ['mate-conteo', 'mate-cantidad', 'mate-comparar'],
  ingles: ['ingles-colores', 'ingles-animales', 'ingles-objetos'],
};

export const ACTIVITY_INSTRUCTION_AUDIO: Record<ActivityKind, string> = {
  'find-letter': 'instruccion-lectura-letra',
  'initial-sound': 'instruccion-lectura-sonido',
  'image-word': 'instruccion-lectura-imagen',
  'count-objects': 'instruccion-contar',
  'number-quantity': 'instruccion-mate-cantidad',
  'compare-groups': 'instruccion-mate-comparar',
  'find-color': 'instruccion-ingles-colores',
  'count-animals': 'instruccion-ingles-animales',
  'match-word': 'instruccion-ingles-objetos',
};

export function instructionAudioFor(question: Pick<Question, 'kind' | 'instruction'>): string {
  if (question.kind === 'compare-groups') {
    return question.instruction.includes('menos') ? 'instruccion-mate-menos' : 'instruccion-mate-mas';
  }
  return ACTIVITY_INSTRUCTION_AUDIO[question.kind];
}

export const FEEDBACK_AUDIO = {
  correctEs: 'reaccion-correcto',
  correctEn: 'reaccion-english-great',
  almostEs: 'reaccion-casi',
  almostEn: 'reaccion-english-almost',
  complete: 'reaccion-fin-actividad',
  newActivity: 'reaccion-nueva-actividad',
} as const;
