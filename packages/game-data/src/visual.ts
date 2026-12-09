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
  violeta: { name: 'Violeta', hex: '#8a5bc8', dark: '#6c44a3' },
  rosa: { name: 'Rosa', hex: '#e070a8', dark: '#bd5589' },
};

// El reparto escolar usa azul y blanco; el jugador puede elegir más colores.
export const SHIRT_COLORS: Record<ShirtColorId, Swatch> = {
  blanco: { name: 'Blanco', hex: '#f8fbff', dark: '#d7e4f0' },
  azul: { name: 'Azul', hex: '#3f7edb', dark: '#2f5fa8' },
  verde: { name: 'Verde', hex: '#4fae6a', dark: '#3b8550' },
  amarillo: { name: 'Amarillo', hex: '#f5c542', dark: '#c99f2e' },
  rosa: { name: 'Rosa', hex: '#ef8bb4', dark: '#c76a8f' },
  morado: { name: 'Morado', hex: '#8f6bd6', dark: '#6f50ad' },
  naranja: { name: 'Naranja', hex: '#f08b4a', dark: '#c56b33' },
};

export const SKIN_TONES: Record<SkinTone, Swatch> = {
  clara: { name: 'Clara', hex: '#ffdbc1', dark: '#eec3a3' },
  media: { name: 'Media', hex: '#e8b48a', dark: '#cf9871' },
  morena: { name: 'Morena', hex: '#a97149', dark: '#8b5736' },
  bronce: { name: 'Bronce', hex: '#82502f', dark: '#663d24' },
};

export const HAIR_STYLES: Array<{ id: HairStyle; name: string }> = [
  { id: 'corto', name: 'Corto' },
  { id: 'coleta', name: 'Coleta' },
  { id: 'trenzas', name: 'Trenzas' },
  { id: 'fleco', name: 'Flequillo' },
  { id: 'dos-coletas', name: 'Dos coletas' },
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
  { id: 'pantalon', name: 'Pantalón azul' },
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
  audioIds: string[];
  audioLang?: 'es-MX' | 'en-US';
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

export const NPCS: Record<string, NpcDefinition> = {
  vale: {
    id: 'vale',
    name: 'Maestra Vale',
    role: 'Maestra de 2.º B',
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
    audioIds: ['voz-vale-saludo', 'dialogo-vale-explorar', 'dialogo-vale-pista'],
  },
  wendy: {
    id: 'wendy',
    name: 'Maestra Wendy',
    role: 'Maestra de 2.º C',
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
    audioIds: ['voz-wendy-saludo', 'dialogo-wendy-salon', 'dialogo-wendy-estrella'],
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
        hairColor: 'negro',
        shirtColor: 'blanco',
        skinTone: 'clara',
        accessory: 'ninguno',
        topStyle: 'blusa',
        bottomStyle: 'falda',
      },
    },
    baseLines: [
      '¡Hola! Soy la directora Ceci.',
      'Me alegra recibirte en la Escuela Modelo. Explora, juega y aprende a tu ritmo.',
      'Si necesitas ayuda, habla conmigo o con tus maestras.',
    ],
    audioIds: ['voz-ceci-saludo', 'dialogo-ceci-salon', 'dialogo-ceci-ayuda'],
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
    audioIds: ['dialogo-missnat-saludo', 'dialogo-missnat-ingles', 'dialogo-missnat-escuchar'],
    audioLang: 'en-US',
  },
  cristy: {
    id: 'cristy',
    name: 'Miss Cristy',
    role: 'Maestra de inglés',
    icon: 'globe',
    look: {
      outfit: 'dress',
      adult: true,
      customization: {
        hairStyle: 'coleta',
        hairColor: 'castano',
        shirtColor: 'azul',
        skinTone: 'media',
        accessory: 'ninguno',
        topStyle: 'blusa',
        bottomStyle: 'falda',
      },
    },
    baseLines: [
      'Hello! I am Miss Cristy.',
      'I teach English with Miss Nat in the English corner.',
      'Let us learn new words together!',
    ],
    audioIds: ['voz-cristy-saludo', 'dialogo-cristy-ingles', 'dialogo-cristy-palabras'],
    audioLang: 'en-US',
  },
  fer: {
    id: 'fer',
    name: 'Maestra Fer',
    role: 'Maestra de 1.º de kínder',
    icon: 'book',
    look: {
      outfit: 'dress',
      adult: true,
      customization: {
        hairStyle: 'fleco',
        hairColor: 'rubio',
        shirtColor: 'azul',
        skinTone: 'clara',
        accessory: 'ninguno',
        topStyle: 'blusa',
        bottomStyle: 'falda',
      },
    },
    baseLines: [
      '¡Hola! Soy la maestra Fer, de primero de kínder.',
      'En primero aprendemos los números y las letras jugando.',
      'Pasa a nuestro salón cuando quieras conocerlo.',
    ],
    audioIds: ['voz-fer-saludo', 'dialogo-fer-primero', 'dialogo-fer-salon'],
  },
  yuyi: {
    id: 'yuyi',
    name: 'Maestra Yuyi',
    role: 'Maestra de 1.º de kínder',
    icon: 'star',
    look: {
      outfit: 'dress',
      adult: true,
      customization: {
        hairStyle: 'trenzas',
        hairColor: 'negro',
        shirtColor: 'azul',
        skinTone: 'morena',
        accessory: 'mono',
        topStyle: 'blusa',
        bottomStyle: 'falda',
      },
    },
    baseLines: [
      '¡Hola! Soy la maestra Yuyi.',
      'Acompaño a la maestra Fer en primero de kínder.',
      'Juntos vamos a aprender y divertirnos.',
    ],
    audioIds: ['voz-yuyi-saludo', 'dialogo-yuyi-acompana', 'dialogo-yuyi-aprender'],
  },
  diane: {
    id: 'diane',
    name: 'Maestra Diane',
    role: 'Maestra de 3.º de kínder',
    icon: 'book',
    look: {
      outfit: 'dress',
      adult: true,
      customization: {
        hairStyle: 'fleco',
        hairColor: 'castano',
        shirtColor: 'blanco',
        skinTone: 'media',
        accessory: 'ninguno',
        topStyle: 'blusa',
        bottomStyle: 'falda',
      },
    },
    baseLines: [
      '¡Hola! Soy la maestra Diane.',
      'En tercero de kínder leemos cuentos y escribimos palabras.',
      'Visita nuestro salón y descubre el rincón de cuentos.',
    ],
    audioIds: ['voz-diane-saludo', 'dialogo-diane-tercero', 'dialogo-diane-cuentos'],
  },
  karlita: {
    id: 'karlita',
    name: 'Maestra Karlita',
    role: 'Maestra de 2.º C',
    icon: 'book',
    look: {
      outfit: 'dress',
      adult: true,
      customization: {
        hairStyle: 'coleta',
        hairColor: 'negro',
        shirtColor: 'azul',
        skinTone: 'media',
        accessory: 'mono',
        topStyle: 'blusa',
        bottomStyle: 'falda',
      },
    },
    baseLines: [
      '¡Hola! Soy la maestra Karlita.',
      'Con la maestra Wendy cuidamos el rincón de lectura de 2.º C.',
      'Toca la estrella cuando quieras leer con nosotras.',
    ],
    audioIds: ['voz-karlita-saludo', 'dialogo-karlita-lectura', 'dialogo-karlita-estrella'],
  },
  jesi: {
    id: 'jesi',
    name: 'Maestra Jesi',
    role: 'Maestra de 2.º B',
    icon: 'math',
    look: {
      outfit: 'dress',
      adult: true,
      customization: {
        hairStyle: 'trenzas',
        hairColor: 'castano',
        shirtColor: 'blanco',
        skinTone: 'morena',
        accessory: 'lentes',
        topStyle: 'blusa',
        bottomStyle: 'falda',
      },
    },
    baseLines: [
      '¡Hola! Soy la maestra Jesi.',
      'Con la maestra Vale jugamos con los números en 2.º B.',
      'El rincón de números está lleno de retos.',
    ],
    audioIds: ['voz-jesi-saludo', 'dialogo-jesi-numeros', 'dialogo-jesi-retos'],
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
    audioIds: ['voz-aranza-saludo', 'dialogo-aranza-artes', 'dialogo-aranza-mural'],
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
    audioIds: ['voz-julia-saludo', 'dialogo-julia-manualidades', 'dialogo-julia-imaginar'],
  },
  carlitos: {
    id: 'carlitos',
    name: 'Carlitos',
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
    audioIds: [
      'dialogo-carlitos-bienvenida',
      'dialogo-carlitos-controles',
      'dialogo-carlitos-interaccion',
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
    baseLines: [
      '¡Hola! Soy Sofía. Estoy pintando un arcoíris.',
      'El salón de artes es mi lugar favorito de la escuela.',
      '¿Quieres pintar conmigo?',
    ],
    audioIds: [
      'dialogo-alumno-1-saludo',
      'dialogo-alumno-1-artes',
      'dialogo-alumno-1-pintar',
    ],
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
    baseLines: [
      '¡Hola! Soy Diego. Estoy jugando con mis amigos.',
      'En el patio siempre encontramos algo divertido que hacer.',
      '¿Jugamos a contar estrellas?',
    ],
    audioIds: [
      'dialogo-alumno-2-saludo',
      'dialogo-alumno-2-patio',
      'dialogo-alumno-2-estrellas',
    ],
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
      bottomStyle: 'falda',
    }),
    baseLines: [
      '¡Hola! Soy Valeria. Estoy leyendo un cuento de animales.',
      'Me gusta aprender palabras nuevas en el rincón de lectura.',
      '¿Me ayudas a buscar la letra A?',
    ],
    audioIds: [
      'dialogo-alumno-3-saludo',
      'dialogo-alumno-3-lectura',
      'dialogo-alumno-3-letra',
    ],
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
      topStyle: 'playera',
      bottomStyle: 'short',
    }),
    baseLines: [
      '¡Hola! Soy Mateo. Hoy aprendí a contar hasta diez.',
      'Los números son como un juego de tesoros.',
      '¿Cuántos objetos ves tú?',
    ],
    audioIds: [
      'dialogo-alumno-4-saludo',
      'dialogo-alumno-4-numeros',
      'dialogo-alumno-4-objetos',
    ],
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
    baseLines: [
      '¡Hola! Soy Camila. Estoy dibujando una flor para mi maestra.',
      'El arte nos ayuda a imaginar cosas bonitas.',
      '¿Qué te gusta dibujar a ti?',
    ],
    audioIds: [
      'dialogo-alumno-5-saludo',
      'dialogo-alumno-5-arte',
      'dialogo-alumno-5-dibujar',
    ],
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
      bottomStyle: 'short',
    }),
    baseLines: [
      '¡Hola! Soy Leo. Estoy buscando la letra de mi nombre.',
      'Me encanta cuando la maestra nos cuenta cuentos.',
      '¿Quieres escuchar uno conmigo?',
    ],
    audioIds: [
      'dialogo-alumno-6-saludo',
      'dialogo-alumno-6-cuentos',
      'dialogo-alumno-6-escuchar',
    ],
  },
};

export interface StoryCompanion {
  id: string;
  name: string;
  role: string;
  icon: UiIconId;
  look: CharacterLook;
}

/** Alumnos que pueden acompañar al protagonista en los cuentos. */
export const STORY_COMPANIONS: StoryCompanion[] = [
  { id: 'alumno-1', name: 'Sofía', role: 'Alumna', icon: 'palette', look: NPCS['alumno-1'].look },
  { id: 'alumno-2', name: 'Diego', role: 'Alumno', icon: 'toy', look: NPCS['alumno-2'].look },
  { id: 'alumno-3', name: 'Valeria', role: 'Alumna', icon: 'math', look: NPCS['alumno-3'].look },
  { id: 'alumno-4', name: 'Mateo', role: 'Alumno', icon: 'book', look: NPCS['alumno-4'].look },
  { id: 'alumno-5', name: 'Camila', role: 'Alumna', icon: 'palette', look: NPCS['alumno-5'].look },
  { id: 'alumno-6', name: 'Leo', role: 'Alumno', icon: 'sprout', look: NPCS['alumno-6'].look },
];

export function storyCompanionById(id: string | null): StoryCompanion | undefined {
  if (!id) return undefined;
  return STORY_COMPANIONS.find((companion) => companion.id === id);
}
