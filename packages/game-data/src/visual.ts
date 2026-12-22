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

// El uniforme escolar es institucional: solo azul y blanco.
export const SHIRT_COLORS: Record<ShirtColorId, Swatch> = {
  blanco: { name: 'Blanco', hex: '#f8fbff', dark: '#d7e4f0' },
  azul: { name: 'Azul', hex: '#3f7edb', dark: '#2f5fa8' },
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
  { id: 'rizos', name: 'Rizos' },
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

export const BOY_HAIR_STYLES: ReadonlyArray<HairStyle> = ['corto', 'fleco', 'rizos'];

export function hairStylesFor(characterId: CharacterId): HairStyle[] {
  return characterId === 'nino' ? [...BOY_HAIR_STYLES] : HAIR_STYLES.map((style) => style.id);
}

export function topStylesFor(characterId: CharacterId): TopStyle[] {
  return characterId === 'nino' ? ['playera'] : TOP_STYLES.map((style) => style.id);
}

export function bottomStylesFor(characterId: CharacterId): BottomStyle[] {
  return characterId === 'nino' ? ['short', 'pantalon'] : ['falda', 'short'];
}

export function shirtColorsFor(characterId: CharacterId, bottomStyle: BottomStyle): ShirtColorId[] {
  if (characterId === 'nino' && bottomStyle === 'pantalon') return ['blanco'];
  return ['blanco', 'azul'];
}

/** Corrige combinaciones fuera de las reglas de uniforme del personaje. */
export function normalizeUniformCustomization(
  characterId: CharacterId,
  customization: Customization,
): Customization {
  const next = { ...customization };
  if (characterId === 'nino') {
    if (!BOY_HAIR_STYLES.includes(next.hairStyle)) next.hairStyle = 'corto';
    next.topStyle = 'playera';
    if (next.bottomStyle === 'falda') next.bottomStyle = 'short';
    if (next.bottomStyle === 'pantalon' && next.shirtColor !== 'blanco') next.shirtColor = 'blanco';
  } else if (next.bottomStyle === 'pantalon') {
    next.bottomStyle = 'falda';
  }
  return next;
}

export function uniformRuleViolations(
  characterId: CharacterId,
  customization: Customization,
): string[] {
  const violations: string[] = [];
  if (!['blanco', 'azul'].includes(customization.shirtColor)) {
    violations.push('color de ropa fuera de blanco o azul');
  }
  if (characterId === 'nino') {
    if (!BOY_HAIR_STYLES.includes(customization.hairStyle)) {
      violations.push('niño sin coletas: solo corto, flequillo o rizos');
    }
    if (customization.topStyle !== 'playera') violations.push('niño solo con playera');
    if (!['short', 'pantalon'].includes(customization.bottomStyle)) {
      violations.push('niño solo con short o pantalón azul');
    }
    if (customization.bottomStyle === 'pantalon' && customization.shirtColor !== 'blanco') {
      violations.push('pantalón azul requiere playera blanca');
    }
  } else {
    if (customization.bottomStyle === 'pantalon') {
      violations.push('niñas solo falda o short azul');
    } else if (!['falda', 'short'].includes(customization.bottomStyle)) {
      violations.push('niñas solo falda o short azul');
    }
    if (!['blusa', 'playera'].includes(customization.topStyle)) {
      violations.push('prenda superior no permitida');
    }
  }
  return violations;
}

/** Reglas de uniforme para la galería y el personalizador (2026-12-21). */
export interface CharacterLook {
  customization: Customization;
  outfit: 'uniform' | 'dress';
  adult: boolean;
}

const LOOK_KEYS = [
  'hairStyle',
  'hairColor',
  'shirtColor',
  'skinTone',
  'accessory',
  'topStyle',
  'bottomStyle',
] as const;

export function sameLook(left: CharacterLook, right: CharacterLook): boolean {
  if (left.outfit !== right.outfit || left.adult !== right.adult) return false;
  return LOOK_KEYS.every((key) => left.customization[key] === right.customization[key]);
}

export const GALLERY_AVATAR_IDS = [
  'gal-coletas',
  'gal-trenzas',
  'gal-corona',
  'gal-rizos',
  'gal-coletas-doradas',
  'gal-coletas-negras',
  'gal-coletas-azules',
  'gal-trenzas-claras',
  'gal-trenzas-blancas',
  'gal-princesa',
  'gal-corona-roja',
  'gal-reina',
  'gal-rizos-dorados',
  'gal-rizos-azules',
  'gal-rizos-castanos',
  'gal-ondas',
  'gal-mono',
  'gal-cinta',
  'gal-trenzas-altas',
  'gal-bucles',
  'gal-coletas-rojas',
  'gal-reina-azul',
  'gal-melena',
  'gal-chispas',
  'gal-dorada',
  'gal-fleco',
  'gal-gorra',
  'gal-oscuro',
  'gal-crespo',
  'gal-fleco-rubio',
  'gal-fleco-rojo',
  'gal-fleco-oscuro',
  'gal-gorra-roja',
  'gal-gorra-amarilla',
  'gal-oscuro-claro',
  'gal-oscuro-moreno',
  'gal-crespo-rubio',
  'gal-crespo-oscuro',
  'gal-crespo-rojo',
  'gal-crespo-azul',
  'gal-rizo-corto',
  'gal-rubio',
  'gal-rizos-cortos',
  'gal-lentes-rojos',
  'gal-gorra-azul',
  'gal-corto-azul',
  'gal-ondulado',
  'gal-rizos-oscuros',
  'gal-rey',
  'gal-flequillo-claro',
] as const;
export type GalleryAvatarId = (typeof GALLERY_AVATAR_IDS)[number];

/**
 * Looks completos dibujados con IA para la galería del personalizador. Cada id
 * corresponde a una hoja en assets/characters/<id>.png y es estático: elegirlo
 * aplica toda la personalización, y cambiar cualquier opción vuelve al dibujo
 * por procedimiento.
 */
export interface GalleryAvatar {
  id: GalleryAvatarId;
  name: string;
  characterId: CharacterId;
  customization: Customization;
}

export const GALLERY_AVATARS: GalleryAvatar[] = [
  {
    id: 'gal-coletas',
    name: 'Coletas',
    characterId: 'nina',
    customization: {
      hairStyle: 'dos-coletas',
      hairColor: 'castano',
      shirtColor: 'blanco',
      skinTone: 'media',
      accessory: 'ninguno',
      topStyle: 'blusa',
      bottomStyle: 'falda',
    },
  },
  {
    id: 'gal-trenzas',
    name: 'Trenzas',
    characterId: 'nina',
    customization: {
      hairStyle: 'trenzas',
      hairColor: 'negro',
      shirtColor: 'azul',
      skinTone: 'morena',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'short',
    },
  },
  {
    id: 'gal-corona',
    name: 'Corona',
    characterId: 'nina',
    customization: {
      hairStyle: 'fleco',
      hairColor: 'violeta',
      shirtColor: 'azul',
      skinTone: 'media',
      accessory: 'corona',
      topStyle: 'playera',
      bottomStyle: 'falda',
    },
  },
  {
    id: 'gal-rizos',
    name: 'Rizos',
    characterId: 'nina',
    customization: {
      hairStyle: 'rizos',
      hairColor: 'negro',
      shirtColor: 'blanco',
      skinTone: 'bronce',
      accessory: 'mono',
      topStyle: 'blusa',
      bottomStyle: 'falda',
    },
  },
  {
    id: 'gal-coletas-doradas',
    name: 'Coletas doradas',
    characterId: 'nina',
    customization: {
      hairStyle: 'dos-coletas',
      hairColor: 'rubio',
      shirtColor: 'blanco',
      skinTone: 'media',
      accessory: 'ninguno',
      topStyle: 'blusa',
      bottomStyle: 'falda',
    },
  },
  {
    id: 'gal-coletas-negras',
    name: 'Coletas negras',
    characterId: 'nina',
    customization: {
      hairStyle: 'dos-coletas',
      hairColor: 'negro',
      shirtColor: 'blanco',
      skinTone: 'morena',
      accessory: 'ninguno',
      topStyle: 'blusa',
      bottomStyle: 'falda',
    },
  },
  {
    id: 'gal-coletas-azules',
    name: 'Coletas azules',
    characterId: 'nina',
    customization: {
      hairStyle: 'dos-coletas',
      hairColor: 'castano',
      shirtColor: 'azul',
      skinTone: 'media',
      accessory: 'ninguno',
      topStyle: 'blusa',
      bottomStyle: 'falda',
    },
  },
  {
    id: 'gal-trenzas-claras',
    name: 'Trenzas claras',
    characterId: 'nina',
    customization: {
      hairStyle: 'trenzas',
      hairColor: 'negro',
      shirtColor: 'azul',
      skinTone: 'clara',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'short',
    },
  },
  {
    id: 'gal-trenzas-blancas',
    name: 'Trenzas blancas',
    characterId: 'nina',
    customization: {
      hairStyle: 'trenzas',
      hairColor: 'negro',
      shirtColor: 'blanco',
      skinTone: 'bronce',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'short',
    },
  },
  {
    id: 'gal-princesa',
    name: 'Princesa',
    characterId: 'nina',
    customization: {
      hairStyle: 'coleta',
      hairColor: 'rubio',
      shirtColor: 'azul',
      skinTone: 'clara',
      accessory: 'corona',
      topStyle: 'playera',
      bottomStyle: 'falda',
    },
  },
  {
    id: 'gal-corona-roja',
    name: 'Corona roja',
    characterId: 'nina',
    customization: {
      hairStyle: 'coleta',
      hairColor: 'rojo',
      shirtColor: 'azul',
      skinTone: 'media',
      accessory: 'corona',
      topStyle: 'playera',
      bottomStyle: 'falda',
    },
  },
  {
    id: 'gal-reina',
    name: 'Reina',
    characterId: 'nina',
    customization: {
      hairStyle: 'coleta',
      hairColor: 'negro',
      shirtColor: 'blanco',
      skinTone: 'morena',
      accessory: 'corona',
      topStyle: 'playera',
      bottomStyle: 'falda',
    },
  },
  {
    id: 'gal-rizos-dorados',
    name: 'Rizos dorados',
    characterId: 'nina',
    customization: {
      hairStyle: 'rizos',
      hairColor: 'rubio',
      shirtColor: 'blanco',
      skinTone: 'media',
      accessory: 'mono',
      topStyle: 'blusa',
      bottomStyle: 'falda',
    },
  },
  {
    id: 'gal-rizos-azules',
    name: 'Rizos azules',
    characterId: 'nina',
    customization: {
      hairStyle: 'rizos',
      hairColor: 'azul',
      shirtColor: 'blanco',
      skinTone: 'media',
      accessory: 'mono',
      topStyle: 'blusa',
      bottomStyle: 'falda',
    },
  },
  {
    id: 'gal-rizos-castanos',
    name: 'Rizos castaños',
    characterId: 'nina',
    customization: {
      hairStyle: 'rizos',
      hairColor: 'castano',
      shirtColor: 'blanco',
      skinTone: 'morena',
      accessory: 'mono',
      topStyle: 'blusa',
      bottomStyle: 'falda',
    },
  },
  {
    id: 'gal-ondas',
    name: 'Ondas',
    characterId: 'nina',
    customization: {
      hairStyle: 'coleta',
      hairColor: 'castano',
      shirtColor: 'blanco',
      skinTone: 'media',
      accessory: 'ninguno',
      topStyle: 'blusa',
      bottomStyle: 'falda',
    },
  },
  {
    id: 'gal-mono',
    name: 'Moño',
    characterId: 'nina',
    customization: {
      hairStyle: 'coleta',
      hairColor: 'negro',
      shirtColor: 'blanco',
      skinTone: 'morena',
      accessory: 'mono',
      topStyle: 'blusa',
      bottomStyle: 'falda',
    },
  },
  {
    id: 'gal-cinta',
    name: 'Cinta',
    characterId: 'nina',
    customization: {
      hairStyle: 'fleco',
      hairColor: 'rojo',
      shirtColor: 'blanco',
      skinTone: 'clara',
      accessory: 'ninguno',
      topStyle: 'blusa',
      bottomStyle: 'falda',
    },
  },
  {
    id: 'gal-trenzas-altas',
    name: 'Trenzas altas',
    characterId: 'nina',
    customization: {
      hairStyle: 'trenzas',
      hairColor: 'negro',
      shirtColor: 'azul',
      skinTone: 'bronce',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'short',
    },
  },
  {
    id: 'gal-bucles',
    name: 'Bucles',
    characterId: 'nina',
    customization: {
      hairStyle: 'rizos',
      hairColor: 'rubio',
      shirtColor: 'blanco',
      skinTone: 'clara',
      accessory: 'ninguno',
      topStyle: 'blusa',
      bottomStyle: 'falda',
    },
  },
  {
    id: 'gal-coletas-rojas',
    name: 'Coletas rojas',
    characterId: 'nina',
    customization: {
      hairStyle: 'dos-coletas',
      hairColor: 'rojo',
      shirtColor: 'blanco',
      skinTone: 'media',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'short',
    },
  },
  {
    id: 'gal-reina-azul',
    name: 'Reina azul',
    characterId: 'nina',
    customization: {
      hairStyle: 'coleta',
      hairColor: 'castano',
      shirtColor: 'azul',
      skinTone: 'clara',
      accessory: 'corona',
      topStyle: 'playera',
      bottomStyle: 'falda',
    },
  },
  {
    id: 'gal-melena',
    name: 'Melena',
    characterId: 'nina',
    customization: {
      hairStyle: 'coleta',
      hairColor: 'negro',
      shirtColor: 'blanco',
      skinTone: 'bronce',
      accessory: 'lentes',
      topStyle: 'blusa',
      bottomStyle: 'falda',
    },
  },
  {
    id: 'gal-chispas',
    name: 'Chispas',
    characterId: 'nina',
    customization: {
      hairStyle: 'fleco',
      hairColor: 'rubio',
      shirtColor: 'azul',
      skinTone: 'clara',
      accessory: 'mono',
      topStyle: 'playera',
      bottomStyle: 'short',
    },
  },
  {
    id: 'gal-dorada',
    name: 'Dorada',
    characterId: 'nina',
    customization: {
      hairStyle: 'dos-coletas',
      hairColor: 'castano',
      shirtColor: 'blanco',
      skinTone: 'morena',
      accessory: 'ninguno',
      topStyle: 'blusa',
      bottomStyle: 'falda',
    },
  },
  {
    id: 'gal-fleco',
    name: 'Flequillo',
    characterId: 'nino',
    customization: {
      hairStyle: 'fleco',
      hairColor: 'castano',
      shirtColor: 'blanco',
      skinTone: 'media',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'pantalon',
    },
  },
  {
    id: 'gal-gorra',
    name: 'Gorra',
    characterId: 'nino',
    customization: {
      hairStyle: 'corto',
      hairColor: 'azul',
      shirtColor: 'blanco',
      skinTone: 'clara',
      accessory: 'gorra',
      topStyle: 'playera',
      bottomStyle: 'short',
    },
  },
  {
    id: 'gal-oscuro',
    name: 'Lentes negros',
    characterId: 'nino',
    customization: {
      hairStyle: 'corto',
      hairColor: 'negro',
      shirtColor: 'blanco',
      skinTone: 'clara',
      accessory: 'lentes',
      topStyle: 'playera',
      bottomStyle: 'pantalon',
    },
  },
  {
    id: 'gal-crespo',
    name: 'Crespo',
    characterId: 'nino',
    customization: {
      hairStyle: 'rizos',
      hairColor: 'castano',
      shirtColor: 'blanco',
      skinTone: 'bronce',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'short',
    },
  },
  {
    id: 'gal-fleco-rubio',
    name: 'Flequillo rubio',
    characterId: 'nino',
    customization: {
      hairStyle: 'fleco',
      hairColor: 'rubio',
      shirtColor: 'blanco',
      skinTone: 'media',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'pantalon',
    },
  },
  {
    id: 'gal-fleco-rojo',
    name: 'Flequillo rojo',
    characterId: 'nino',
    customization: {
      hairStyle: 'fleco',
      hairColor: 'rojo',
      shirtColor: 'blanco',
      skinTone: 'clara',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'pantalon',
    },
  },
  {
    id: 'gal-fleco-oscuro',
    name: 'Flequillo oscuro',
    characterId: 'nino',
    customization: {
      hairStyle: 'fleco',
      hairColor: 'negro',
      shirtColor: 'blanco',
      skinTone: 'morena',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'pantalon',
    },
  },
  {
    id: 'gal-gorra-roja',
    name: 'Gorra roja',
    characterId: 'nino',
    customization: {
      hairStyle: 'corto',
      hairColor: 'rojo',
      shirtColor: 'blanco',
      skinTone: 'morena',
      accessory: 'gorra',
      topStyle: 'playera',
      bottomStyle: 'short',
    },
  },
  {
    id: 'gal-gorra-amarilla',
    name: 'Gorra amarilla',
    characterId: 'nino',
    customization: {
      hairStyle: 'corto',
      hairColor: 'rubio',
      shirtColor: 'blanco',
      skinTone: 'clara',
      accessory: 'gorra',
      topStyle: 'playera',
      bottomStyle: 'short',
    },
  },
  {
    id: 'gal-oscuro-claro',
    name: 'Lentes claros',
    characterId: 'nino',
    customization: {
      hairStyle: 'corto',
      hairColor: 'negro',
      shirtColor: 'blanco',
      skinTone: 'media',
      accessory: 'lentes',
      topStyle: 'playera',
      bottomStyle: 'pantalon',
    },
  },
  {
    id: 'gal-oscuro-moreno',
    name: 'Lentes morenos',
    characterId: 'nino',
    customization: {
      hairStyle: 'corto',
      hairColor: 'negro',
      shirtColor: 'blanco',
      skinTone: 'morena',
      accessory: 'lentes',
      topStyle: 'playera',
      bottomStyle: 'pantalon',
    },
  },
  {
    id: 'gal-crespo-rubio',
    name: 'Crespo rubio',
    characterId: 'nino',
    customization: {
      hairStyle: 'rizos',
      hairColor: 'rubio',
      shirtColor: 'blanco',
      skinTone: 'media',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'short',
    },
  },
  {
    id: 'gal-crespo-oscuro',
    name: 'Crespo oscuro',
    characterId: 'nino',
    customization: {
      hairStyle: 'rizos',
      hairColor: 'negro',
      shirtColor: 'blanco',
      skinTone: 'morena',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'short',
    },
  },
  {
    id: 'gal-crespo-rojo',
    name: 'Crespo rojo',
    characterId: 'nino',
    customization: {
      hairStyle: 'rizos',
      hairColor: 'rojo',
      shirtColor: 'blanco',
      skinTone: 'media',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'short',
    },
  },
  {
    id: 'gal-crespo-azul',
    name: 'Crespo azul',
    characterId: 'nino',
    customization: {
      hairStyle: 'rizos',
      hairColor: 'castano',
      shirtColor: 'azul',
      skinTone: 'bronce',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'short',
    },
  },
  {
    id: 'gal-rizo-corto',
    name: 'Rizo corto',
    characterId: 'nino',
    customization: {
      hairStyle: 'rizos',
      hairColor: 'castano',
      shirtColor: 'blanco',
      skinTone: 'clara',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'pantalon',
    },
  },
  {
    id: 'gal-rubio',
    name: 'Rubio',
    characterId: 'nino',
    customization: {
      hairStyle: 'corto',
      hairColor: 'rubio',
      shirtColor: 'blanco',
      skinTone: 'clara',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'short',
    },
  },
  {
    id: 'gal-rizos-cortos',
    name: 'Rizos cortos',
    characterId: 'nino',
    customization: {
      hairStyle: 'rizos',
      hairColor: 'negro',
      shirtColor: 'blanco',
      skinTone: 'bronce',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'pantalon',
    },
  },
  {
    id: 'gal-lentes-rojos',
    name: 'Lentes rojos',
    characterId: 'nino',
    customization: {
      hairStyle: 'corto',
      hairColor: 'rojo',
      shirtColor: 'blanco',
      skinTone: 'clara',
      accessory: 'lentes',
      topStyle: 'playera',
      bottomStyle: 'short',
    },
  },
  {
    id: 'gal-gorra-azul',
    name: 'Gorra azul',
    characterId: 'nino',
    customization: {
      hairStyle: 'corto',
      hairColor: 'negro',
      shirtColor: 'blanco',
      skinTone: 'morena',
      accessory: 'gorra',
      topStyle: 'playera',
      bottomStyle: 'pantalon',
    },
  },
  {
    id: 'gal-corto-azul',
    name: 'Corto azul',
    characterId: 'nino',
    customization: {
      hairStyle: 'corto',
      hairColor: 'negro',
      shirtColor: 'azul',
      skinTone: 'media',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'short',
    },
  },
  {
    id: 'gal-ondulado',
    name: 'Ondulado',
    characterId: 'nino',
    customization: {
      hairStyle: 'fleco',
      hairColor: 'castano',
      shirtColor: 'blanco',
      skinTone: 'media',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'short',
    },
  },
  {
    id: 'gal-rizos-oscuros',
    name: 'Rizos oscuros',
    characterId: 'nino',
    customization: {
      hairStyle: 'rizos',
      hairColor: 'negro',
      shirtColor: 'azul',
      skinTone: 'bronce',
      accessory: 'lentes',
      topStyle: 'playera',
      bottomStyle: 'short',
    },
  },
  {
    id: 'gal-rey',
    name: 'Rey',
    characterId: 'nino',
    customization: {
      hairStyle: 'corto',
      hairColor: 'castano',
      shirtColor: 'blanco',
      skinTone: 'morena',
      accessory: 'corona',
      topStyle: 'playera',
      bottomStyle: 'pantalon',
    },
  },
  {
    id: 'gal-flequillo-claro',
    name: 'Flequillo claro',
    characterId: 'nino',
    customization: {
      hairStyle: 'fleco',
      hairColor: 'castano',
      shirtColor: 'blanco',
      skinTone: 'morena',
      accessory: 'ninguno',
      topStyle: 'playera',
      bottomStyle: 'pantalon',
    },
  },
];

export function galleryLook(avatar: GalleryAvatar): CharacterLook {
  return { customization: avatar.customization, outfit: 'uniform', adult: false };
}

export function galleryAvatarsFor(characterId: CharacterId): GalleryAvatar[] {
  return GALLERY_AVATARS.filter((avatar) => avatar.characterId === characterId);
}

export function galleryAvatarById(id: string): GalleryAvatar | undefined {
  return GALLERY_AVATARS.find((avatar) => avatar.id === id);
}

export function matchGalleryAvatar(look: CharacterLook): GalleryAvatar | undefined {
  return GALLERY_AVATARS.find((avatar) => sameLook(look, galleryLook(avatar)));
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
  rigo: {
    id: 'rigo',
    name: 'Maestro Rigo',
    role: 'Maestro de educación física',
    icon: 'toy',
    look: {
      outfit: 'uniform',
      adult: true,
      customization: {
        hairStyle: 'corto',
        hairColor: 'negro',
        shirtColor: 'azul',
        skinTone: 'morena',
        accessory: 'gorra',
        topStyle: 'playera',
        bottomStyle: 'short',
      },
    },
    baseLines: [
      '¡Hola! Soy el maestro Rigo, tu maestro de educación física.',
      'En la cancha corremos, saltamos y seguimos caminos con flechas.',
      'Toca la estrella del Mapa matemático para descubrir a dónde lleva el recorrido.',
    ],
    audioIds: ['dialogo-rigo-saludo', 'dialogo-rigo-cancha', 'dialogo-rigo-mapa'],
  },
  betty: {
    id: 'betty',
    name: 'Maestra Betty',
    role: 'Maestra de bienvenida',
    icon: 'hand',
    look: {
      outfit: 'uniform',
      adult: true,
      customization: {
        hairStyle: 'coleta',
        hairColor: 'castano',
        shirtColor: 'blanco',
        skinTone: 'clara',
        accessory: 'ninguno',
        topStyle: 'blusa',
        bottomStyle: 'pantalon',
      },
    },
    baseLines: [
      '¡Hola! Soy la maestra Betty. Te doy la bienvenida a la escuela.',
      'La entrada principal es la puerta azul; a la izquierda está la cancha de deportes.',
      'Si buscas a alguien o necesitas ayuda, pregúntame con confianza.',
    ],
    audioIds: ['dialogo-betty-saludo', 'dialogo-betty-entrada', 'dialogo-betty-ayuda'],
  },
  'alumno-7': {
    id: 'alumno-7',
    name: '',
    role: 'Alumna',
    icon: 'toy',
    look: studentLook({
      hairStyle: 'dos-coletas',
      hairColor: 'castano',
      shirtColor: 'azul',
      skinTone: 'morena',
      accessory: 'mono',
      topStyle: 'playera',
      bottomStyle: 'falda',
    }),
    baseLines: [
      '¡Hola! Soy Renata. Estoy practicando tiros a la portería.',
      'La cancha es mi lugar favorito para correr y saltar.',
      '¿Me ayudas a seguir el mapa hasta la meta?',
    ],
    audioIds: [
      'dialogo-alumno-7-saludo',
      'dialogo-alumno-7-cancha',
      'dialogo-alumno-7-mapa',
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
