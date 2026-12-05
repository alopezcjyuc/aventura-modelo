import type {
  Accessory,
  BottomStyle,
  CharacterId,
  Customization,
  HairColorId,
  HairStyle,
  ShirtColorId,
  SkinTone,
  TopStyle,
  UiIconId,
} from '@aventura/shared-types';

export interface Swatch {
  name: string;
  hex: string;
  dark: string;
}

export const HAIR_COLORS: Record<HairColorId, Swatch> = {
  castano: { name: 'Castaño', hex: '#6b4226', dark: '#52321c' },
  negro: { name: 'Negro', hex: '#2b2323', dark: '#1b1515' },
  rubio: { name: 'Rubio', hex: '#e6c169', dark: '#c49f46' },
  rojo: { name: 'Rojo', hex: '#c94f2d', dark: '#a33c1f' },
  azul: { name: 'Azul', hex: '#3a63a8', dark: '#2b4a80' },
};

// Uniforme escolar: el alumno solo puede vestir azul o blanco.
export const SHIRT_COLORS: Record<ShirtColorId, Swatch> = {
  blanco: { name: 'Blanco', hex: '#f8fbff', dark: '#d7e4f0' },
  azul: { name: 'Azul', hex: '#3f7edb', dark: '#2f5fa8' },
};

export const SKIN_TONES: Record<SkinTone, Swatch> = {
  clara: { name: 'Clara', hex: '#ffdbc1', dark: '#eec3a3' },
  media: { name: 'Media', hex: '#e8b48a', dark: '#cf9871' },
  morena: { name: 'Morena', hex: '#a97149', dark: '#8b5736' },
};

export const HAIR_STYLES: Array<{ id: HairStyle; name: string }> = [
  { id: 'corto', name: 'Corto' },
  { id: 'coleta', name: 'Coleta' },
  { id: 'trenzas', name: 'Trenzas' },
  { id: 'fleco', name: 'Flequillo' },
];

export const ACCESSORIES: Array<{ id: Accessory; name: string }> = [
  { id: 'ninguno', name: 'Ninguno' },
  { id: 'gorra', name: 'Gorra' },
  { id: 'lentes', name: 'Lentes' },
  { id: 'mono', name: 'Moño' },
  { id: 'corona', name: 'Corona' },
];

export const TOP_STYLES: Array<{ id: TopStyle; name: string }> = [
  { id: 'blusa', name: 'Blusa' },
  { id: 'playera', name: 'Playera' },
];

export const BOTTOM_STYLES: Array<{ id: BottomStyle; name: string }> = [
  { id: 'falda', name: 'Falda azul' },
  { id: 'short', name: 'Short azul' },
];

export interface CharacterDefinition {
  id: CharacterId;
  name: string;
  tagline: string;
  defaultCustomization: Customization;
}

export const CHARACTERS: CharacterDefinition[] = [
  {
    id: 'nina',
    name: 'Niña',
    tagline: 'Curiosa y valiente',
    defaultCustomization: {
      hairStyle: 'coleta',
      hairColor: 'castano',
      shirtColor: 'blanco',
      skinTone: 'media',
      accessory: 'mono',
      topStyle: 'blusa',
      bottomStyle: 'falda',
    },
  },
  {
    id: 'nino',
    name: 'Niño',
    tagline: 'Alegre explorador',
    defaultCustomization: {
      hairStyle: 'corto',
      hairColor: 'negro',
      shirtColor: 'azul',
      skinTone: 'morena',
      accessory: 'gorra',
      topStyle: 'playera',
      bottomStyle: 'short',
    },
  },
];

export function characterById(id: CharacterId): CharacterDefinition {
  return CHARACTERS.find((character) => character.id === id) ?? CHARACTERS[0];
}

export interface CharacterLook {
  customization: Customization;
  outfit: 'uniform' | 'dress';
  adult: boolean;
}

export interface NpcDefinition {
  id: string;
  name: string;
  role: string;
  icon: UiIconId;
  look: CharacterLook;
  baseLines: string[];
}

function studentLook(
  customization: Omit<Customization, 'shirtColor'> & { shirtColor?: ShirtColorId },
): CharacterLook {
  return {
    outfit: 'uniform',
    adult: false,
    customization: { shirtColor: 'blanco', ...customization },
  };
}

const STUDENT_LINES = [
  '¡Hola! Estoy jugando con mis amigos.',
  '¿Ya conoces el salón de artes? Tiene muchos colores.',
  'Me gusta explorar la escuela contigo.',
];

export const NPCS: Record<string, NpcDefinition> = {
  vale: {
    id: 'vale',
    name: 'Maestra Vale',
    role: 'Maestra de 2.º de kínder',
    icon: 'book',
    look: {
      outfit: 'dress',
      adult: true,
      customization: {
        hairStyle: 'coleta',
        hairColor: 'negro',
        shirtColor: 'blanco',
        skinTone: 'media',
        accessory: 'lentes',
        topStyle: 'blusa',
        bottomStyle: 'falda',
      },
    },
    baseLines: [
      '¡Hola! Soy la maestra Vale. ¡Vamos a jugar!',
      'Explora el patio y visita los salones. Cada rincón guarda una aventura.',
      'Si necesitas ayuda, toca el botón de pista dentro de las actividades.',
    ],
  },
  wendy: {
    id: 'wendy',
    name: 'Maestra Wendy',
    role: 'Maestra de 2.º de kínder',
    icon: 'book',
    look: {
      outfit: 'dress',
      adult: true,
      customization: {
        hairStyle: 'trenzas',
        hairColor: 'castano',
        shirtColor: 'azul',
        skinTone: 'morena',
        accessory: 'ninguno',
        topStyle: 'blusa',
        bottomStyle: 'falda',
      },
    },
    baseLines: [
      '¡Hola! Soy la maestra Wendy. Bienvenido al salón de segundo de kínder.',
      'Aquí practicamos las letras y los sonidos con cuentos.',
      'Toca la estrella del rincón de lectura cuando quieras jugar.',
    ],
  },
  ceci: {
    id: 'ceci',
    name: 'Directora Ceci',
    role: 'Directora',
    icon: 'school',
    look: {
      outfit: 'dress',
      adult: true,
      customization: {
        hairStyle: 'fleco',
        hairColor: 'rojo',
        shirtColor: 'blanco',
        skinTone: 'clara',
        accessory: 'lentes',
        topStyle: 'blusa',
        bottomStyle: 'falda',
      },
    },
    baseLines: [
      '¡Hola! Soy la directora Ceci.',
      'Me alegra recibirte en la Escuela Modelo. Explora, juega y aprende a tu ritmo.',
      'Si necesitas ayuda, habla conmigo o con tus maestras.',
    ],
  },
  'miss-nat': {
    id: 'miss-nat',
    name: 'Miss Nat',
    role: 'Maestra de inglés',
    icon: 'chat',
    look: {
      outfit: 'dress',
      adult: true,
      customization: {
        hairStyle: 'coleta',
        hairColor: 'rubio',
        shirtColor: 'azul',
        skinTone: 'clara',
        accessory: 'ninguno',
        topStyle: 'blusa',
        bottomStyle: 'falda',
      },
    },
    baseLines: [
      'Hello! I am Miss Nat.',
      'Welcome to the English corner. Let us learn colors, animals and new words.',
      'Listen carefully and tap the answer you think is right.',
    ],
  },
  aranza: {
    id: 'aranza',
    name: 'Maestra Aranza',
    role: 'Maestra de arte',
    icon: 'palette',
    look: {
      outfit: 'dress',
      adult: true,
      customization: {
        hairStyle: 'coleta',
        hairColor: 'castano',
        shirtColor: 'blanco',
        skinTone: 'clara',
        accessory: 'ninguno',
        topStyle: 'blusa',
        bottomStyle: 'falda',
      },
    },
    baseLines: [
      '¡Hola! Soy la maestra Aranza.',
      'En el salón de artes pintamos, recortamos y creamos con muchos colores.',
      'Toca el mural para descubrir lo que hacemos aquí.',
    ],
  },
  julia: {
    id: 'julia',
    name: 'Maestra Julia',
    role: 'Maestra de arte',
    icon: 'palette',
    look: {
      outfit: 'dress',
      adult: true,
      customization: {
        hairStyle: 'fleco',
        hairColor: 'negro',
        shirtColor: 'blanco',
        skinTone: 'media',
        accessory: 'ninguno',
        topStyle: 'blusa',
        bottomStyle: 'falda',
      },
    },
    baseLines: [
      '¡Hola! Soy la maestra Julia.',
      'Me encanta pintar y hacer manualidades con ustedes.',
      'El arte nos ayuda a imaginar y a expresar lo que sentimos.',
    ],
  },
  juanito: {
    id: 'juanito',
    name: 'Juanito',
    role: 'Guardián de la entrada',
    icon: 'home',
    look: {
      outfit: 'uniform',
      adult: true,
      customization: {
        hairStyle: 'corto',
        hairColor: 'castano',
        shirtColor: 'azul',
        skinTone: 'morena',
        accessory: 'gorra',
        topStyle: 'playera',
        bottomStyle: 'short',
      },
    },
    baseLines: [
      '¡Bienvenido a la Escuela Modelo! Muévete con las flechas y acércate a las estrellas brillantes.',
      'Muévete con las flechas o con las teclas W, A, S y D. En tablet usa el joystick.',
      'Acércate a las personas y a las estrellas brillantes. Toca el botón de interacción o la tecla E.',
    ],
  },
  'alumno-1': {
    id: 'alumno-1',
    name: '',
    role: 'Alumna',
    icon: 'star',
    look: studentLook({
      hairStyle: 'trenzas',
      hairColor: 'castano',
      skinTone: 'media',
      accessory: 'mono',
      topStyle: 'blusa',
      bottomStyle: 'falda',
    }),
    baseLines: STUDENT_LINES,
  },
  'alumno-2': {
    id: 'alumno-2',
    name: '',
    role: 'Alumno',
    icon: 'toy',
    look: studentLook({
      hairStyle: 'corto',
      hairColor: 'negro',
      skinTone: 'morena',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'short',
    }),
    baseLines: STUDENT_LINES,
  },
  'alumno-3': {
    id: 'alumno-3',
    name: '',
    role: 'Alumna',
    icon: 'math',
    look: studentLook({
      hairStyle: 'coleta',
      hairColor: 'rubio',
      shirtColor: 'azul',
      skinTone: 'clara',
      accessory: 'mono',
      topStyle: 'playera',
      bottomStyle: 'short',
    }),
    baseLines: STUDENT_LINES,
  },
  'alumno-4': {
    id: 'alumno-4',
    name: '',
    role: 'Alumno',
    icon: 'book',
    look: studentLook({
      hairStyle: 'fleco',
      hairColor: 'castano',
      skinTone: 'media',
      accessory: 'lentes',
      topStyle: 'blusa',
      bottomStyle: 'short',
    }),
    baseLines: STUDENT_LINES,
  },
  'alumno-5': {
    id: 'alumno-5',
    name: '',
    role: 'Alumna',
    icon: 'palette',
    look: studentLook({
      hairStyle: 'coleta',
      hairColor: 'negro',
      shirtColor: 'azul',
      skinTone: 'morena',
      accessory: 'ninguno',
      topStyle: 'blusa',
      bottomStyle: 'falda',
    }),
    baseLines: STUDENT_LINES,
  },
  'alumno-6': {
    id: 'alumno-6',
    name: '',
    role: 'Alumno',
    icon: 'sprout',
    look: studentLook({
      hairStyle: 'corto',
      hairColor: 'rojo',
      skinTone: 'clara',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'falda',
    }),
    baseLines: STUDENT_LINES,
  },
};
