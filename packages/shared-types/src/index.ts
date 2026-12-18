import { z } from 'zod';

export const AreaSchema = z.enum(['lectura', 'matematicas', 'ingles']);
export type Area = z.infer<typeof AreaSchema>;

export const MinigameAreaSchema = z.enum(['lectura', 'matematicas', 'ingles', 'recreacion']);
export type MinigameArea = z.infer<typeof MinigameAreaSchema>;

export const AREA_LABELS: Record<Area, string> = {
  lectura: 'Lectura',
  matematicas: 'Matemáticas',
  ingles: 'Inglés',
};

export const SkillStatusSchema = z.enum([
  'no-explorada',
  'introducida',
  'practica',
  'consolidacion',
  'dominada',
]);
export type SkillStatus = z.infer<typeof SkillStatusSchema>;

export const SKILL_STATUS_LABELS: Record<SkillStatus, string> = {
  'no-explorada': 'No explorada',
  introducida: 'Introducida',
  practica: 'En práctica',
  consolidacion: 'En consolidación',
  dominada: 'Dominada',
};

/**
 * Los datos anteriores usaban tres estados (descubrir/practica/dominada).
 * Se traducen en lectura: con intentos previos la habilidad ya fue introducida.
 */
export function repairSkillStatus(value: unknown, attempts: number): SkillStatus {
  const parsed = SkillStatusSchema.safeParse(value);
  if (parsed.success) return parsed.data;
  return attempts > 0 ? 'introducida' : 'no-explorada';
}

export const MAX_DIFFICULTY = 4;

/**
 * Iconos de interfaz: ids semánticos que se resuelven a `icons/ui/<id>.svg`.
 * Las emociones de contenido de las preguntas (abeja, casa, etc.) no son iconos
 * de interfaz y permanecen como emoji didácticos.
 */
export const UiIconIdSchema = z.enum([
  'letters',
  'ear',
  'book',
  'image',
  'toy',
  'math',
  'scale',
  'palette',
  'paw',
  'chat',
  'compass',
  'clock',
  'hand',
  'school',
  'sign',
  'sprout',
  'globe',
  'star',
  'home',
  'map',
  'journal',
  'edit',
  'bubble',
  'run',
  'ball',
  'hopscotch',
  'tower',
  'search',
]);
export type UiIconId = z.infer<typeof UiIconIdSchema>;

export const SkillSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  area: AreaSchema,
  description: z.string(),
  icon: UiIconIdSchema,
  sortOrder: z.number().int().min(0),
});
export type Skill = z.infer<typeof SkillSchema>;

export const HairStyleSchema = z.enum(['corto', 'coleta', 'trenzas', 'fleco', 'dos-coletas', 'rizos']);
export type HairStyle = z.infer<typeof HairStyleSchema>;

export const HairColorIdSchema = z.enum(['castano', 'negro', 'rubio', 'rojo', 'azul', 'violeta', 'rosa']);
export type HairColorId = z.infer<typeof HairColorIdSchema>;

// El uniforme escolar es institucional: solo azul y blanco.
export const ShirtColorIdSchema = z.enum(['blanco', 'azul']);
export type ShirtColorId = z.infer<typeof ShirtColorIdSchema>;

export const TopStyleSchema = z.enum(['blusa', 'playera']);
export type TopStyle = z.infer<typeof TopStyleSchema>;

export const BottomStyleSchema = z.enum(['falda', 'short', 'pantalon']);
export type BottomStyle = z.infer<typeof BottomStyleSchema>;

export const SkinToneSchema = z.enum(['clara', 'media', 'morena', 'bronce']);
export type SkinTone = z.infer<typeof SkinToneSchema>;

export const AccessorySchema = z.enum(['ninguno', 'gorra', 'lentes', 'mono', 'corona']);
export type Accessory = z.infer<typeof AccessorySchema>;

export const CharacterIdSchema = z.enum(['nina', 'nino']);
export type CharacterId = z.infer<typeof CharacterIdSchema>;

// Los perfiles y respaldos anteriores guardaban los nombres de los personajes de
// ejemplo ('lua' y 'teo'). Ahora los personajes base son genéricos y se
// personalizan al generar a los protagonistas.
const LEGACY_CHARACTER_IDS: Record<string, CharacterId> = { lua: 'nina', teo: 'nino' };

export function repairCharacterId(raw: unknown): CharacterId {
  if (typeof raw === 'string' && Object.prototype.hasOwnProperty.call(LEGACY_CHARACTER_IDS, raw)) {
    return LEGACY_CHARACTER_IDS[raw]!;
  }
  const parsed = CharacterIdSchema.safeParse(raw);
  return parsed.success ? parsed.data : 'nina';
}

export const CustomizationSchema = z.object({
  hairStyle: HairStyleSchema,
  hairColor: HairColorIdSchema,
  shirtColor: ShirtColorIdSchema,
  skinTone: SkinToneSchema,
  accessory: AccessorySchema,
  topStyle: TopStyleSchema.default('playera'),
  bottomStyle: BottomStyleSchema.default('short'),
});
export type Customization = z.infer<typeof CustomizationSchema>;

// Perfiles guardados con versiones anteriores pueden traer colores u opciones ya inválidas.
export function repairCustomization(raw: Partial<Customization> | undefined): Customization {
  const value = raw ?? {};
  const pick = <T>(schema: z.ZodType<T>, candidate: unknown, fallback: T): T => {
    const result = schema.safeParse(candidate);
    return result.success ? result.data : fallback;
  };
  return {
    hairStyle: pick(HairStyleSchema, value.hairStyle, 'corto'),
    hairColor: pick(HairColorIdSchema, value.hairColor, 'negro'),
    shirtColor: pick(ShirtColorIdSchema, value.shirtColor, 'azul'),
    skinTone: pick(SkinToneSchema, value.skinTone, 'media'),
    accessory: pick(AccessorySchema, value.accessory, 'ninguno'),
    topStyle: pick(TopStyleSchema, value.topStyle, 'playera'),
    bottomStyle: pick(BottomStyleSchema, value.bottomStyle, 'short'),
  };
}

export const ProfileFlagsSchema = z.object({
  evaluationCompleted: z.boolean(),
});
export type ProfileFlags = z.infer<typeof ProfileFlagsSchema>;

export const MASCOT_IMAGE_MAX = 1_500_000;

const MascotImageSchema = z
  .string()
  .max(MASCOT_IMAGE_MAX)
  .regex(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/)
  .nullable()
  .optional();

export const PlayerProfileSchema = z.object({
  id: z.string().min(1),
  nickname: z.string().min(1).max(14),
  characterId: CharacterIdSchema,
  customization: CustomizationSchema,
  mascotImage: MascotImageSchema,
  stars: z.number().int().min(0),
  playSeconds: z.number().int().min(0),
  createdAt: z.number(),
  updatedAt: z.number(),
  flags: ProfileFlagsSchema,
});
export type PlayerProfile = z.infer<typeof PlayerProfileSchema>;

export const RecentAttemptSchema = z.object({
  correct: z.boolean(),
  hintsUsed: z.number().int().min(0),
  difficulty: z.number().int().min(1).max(MAX_DIFFICULTY),
  at: z.number(),
  // Permite exigir variedad de actividades para dominar una habilidad.
  activityId: z.string().min(1).max(80).optional(),
});
export type RecentAttempt = z.infer<typeof RecentAttemptSchema>;

export const SkillProgressSchema = z.object({
  id: z.string(),
  playerId: z.string(),
  skillId: z.string(),
  status: SkillStatusSchema,
  difficulty: z.number().int().min(1).max(MAX_DIFFICULTY),
  masteryScore: z.number().min(0).max(1),
  attempts: z.number().int().min(0),
  correct: z.number().int().min(0),
  hints: z.number().int().min(0),
  streak: z.number().int().min(0),
  lastPracticedAt: z.number().nullable(),
  nextReviewAt: z.number().nullable(),
  sessionDates: z.array(z.string()).max(90),
  recentAttempts: z.array(RecentAttemptSchema).max(10),
});
export type SkillProgress = z.infer<typeof SkillProgressSchema>;

export const ActivityAttemptSchema = z.object({
  id: z.number().int().optional(),
  playerId: z.string(),
  activityId: z.string(),
  questionKind: z.string(),
  area: AreaSchema,
  skillIds: z.array(z.string()),
  difficulty: z.number().int().min(1).max(MAX_DIFFICULTY),
  correct: z.boolean(),
  hintsUsed: z.number().int().min(0),
  durationMs: z.number().int().min(0),
  isEvaluation: z.boolean(),
  completedAt: z.number(),
});
export type ActivityAttempt = z.infer<typeof ActivityAttemptSchema>;
export type ActivityAttemptInput = Omit<ActivityAttempt, 'id'>;

export const MissionObjectiveSchema = z.object({
  kind: z.enum(['complete-activities', 'talk']),
  area: AreaSchema.optional(),
  npcId: z.string().optional(),
  count: z.number().int().min(1),
});
export type MissionObjective = z.infer<typeof MissionObjectiveSchema>;

export const MissionDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  icon: UiIconIdSchema,
  objectives: z.array(MissionObjectiveSchema).min(1),
  rewards: z.object({
    stars: z.number().int().min(0),
    itemId: z.string().optional(),
  }),
});
export type MissionDefinition = z.infer<typeof MissionDefinitionSchema>;

export const PlayerMissionSchema = z.object({
  id: z.string(),
  playerId: z.string(),
  missionId: z.string(),
  status: z.enum(['active', 'completed']),
  progress: z.number().int().min(0),
  completedAt: z.number().nullable(),
});
export type PlayerMission = z.infer<typeof PlayerMissionSchema>;

export const ItemDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.enum(['badge', 'accessory', 'decor']),
  icon: UiIconIdSchema,
  description: z.string(),
});
export type ItemDefinition = z.infer<typeof ItemDefinitionSchema>;

export const PlayerInventorySchema = z.object({
  id: z.string(),
  playerId: z.string(),
  itemId: z.string(),
  quantity: z.number().int().min(1),
  unlockedAt: z.number(),
});
export type PlayerInventory = z.infer<typeof PlayerInventorySchema>;

export const SettingsSchema = z.object({
  id: z.literal('global'),
  volume: z.number().min(0).max(1),
  musicVolume: z.number().min(0).max(1),
  muted: z.boolean(),
  speechEnabled: z.boolean(),
  // Temporal mientras se generan todos los audios: usa la voz del navegador
  // cuando no existe clip grabado para una frase.
  browserVoiceFallback: z.boolean().default(true),
  reducedMotion: z.boolean().default(false),
  // Límite de juego en minutos configurado por padres; null = sin límite.
  playLimitMinutes: z.number().int().min(1).max(240).nullable().default(null),
});
export type Settings = z.infer<typeof SettingsSchema>;

export const DEFAULT_SETTINGS: Settings = {
  id: 'global',
  volume: 0.8,
  musicVolume: 0.2,
  muted: false,
  speechEnabled: true,
  browserVoiceFallback: true,
  reducedMotion: false,
  playLimitMinutes: null,
};

export const ParentAuthSchema = z.object({
  id: z.literal('pin'),
  salt: z.string(),
  hash: z.string(),
  iterations: z.number().int().min(10000),
  createdAt: z.number(),
});
export type ParentAuth = z.infer<typeof ParentAuthSchema>;

export const AssetRecordSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string(),
  filePath: z.string(),
  provider: z.string(),
  model: z.string().optional(),
  prompt: z.string().optional(),
  license: z.string(),
  version: z.number().int().min(1),
  status: z.enum([
    'pendiente',
    'en-generacion',
    'generado',
    'en-revision',
    'aprobado',
    'rechazado',
    'publicado',
    'archivado',
  ]),
  metadata: z.record(z.string(), z.unknown()),
  createdAt: z.number(),
});
export type AssetRecord = z.infer<typeof AssetRecordSchema>;

export const MinigameSessionSchema = z.object({
  id: z.number().int().optional(),
  playerId: z.string().min(1),
  gameId: z.string().min(1),
  area: MinigameAreaSchema,
  rounds: z.number().int().min(1),
  correct: z.number().int().min(0),
  hints: z.number().int().min(0),
  stars: z.number().int().min(0),
  durationMs: z.number().int().min(0),
  completedAt: z.number(),
});
export type MinigameSession = z.infer<typeof MinigameSessionSchema>;

export const BackupSchema = z.object({
  app: z.literal('aventura-modelo'),
  version: z.literal(1),
  exportedAt: z.number(),
  profiles: z.array(PlayerProfileSchema),
  skillProgress: z.array(SkillProgressSchema),
  attempts: z.array(ActivityAttemptSchema),
  playerMissions: z.array(PlayerMissionSchema),
  playerInventory: z.array(PlayerInventorySchema),
  settings: z.array(SettingsSchema),
  // Los cuentos se validan en data-store para no acoplar shared-types.
  stories: z.array(z.unknown()).optional(),
  storyMedia: z.array(z.unknown()).optional(),
  storyEvents: z.array(z.unknown()).optional(),
  minigameSessions: z.array(MinigameSessionSchema).optional(),
});
export type Backup = z.infer<typeof BackupSchema>;

export type RestoreSummary = {
  profiles: number;
  skillProgress: number;
  attempts: number;
  playerMissions: number;
  playerInventory: number;
};

export const ACTIVITY_KINDS = [
  'find-letter',
  'initial-sound',
  'image-word',
  'count-objects',
  'number-quantity',
  'compare-groups',
  'finish-pattern',
  'find-shape',
  'sum-objects',
  'sub-objects',
  'classify-odd',
  'compare-height',
  'find-color',
  'count-animals',
  'match-word',
  'greeting-choice',
  'follow-instruction',
  'number-word',
  'rhyme-pair',
  'syllable-next',
  'letter-next',
  'story-order',
  'message-choice',
  'message-compose',
  'market-serve',
  'map-route',
  'routine-order',
] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

export const SHAPE_IDS = ['circle', 'square', 'triangle', 'rectangle', 'star'] as const;
export type ShapeId = (typeof SHAPE_IDS)[number];

export interface ActivityDefinition {
  id: string;
  name: string;
  area: Area;
  icon: UiIconId;
  description: string;
  kind: ActivityKind;
  skills: string[];
}

export const ROUTE_DIRECTIONS = ['up', 'down', 'left', 'right'] as const;
export type RouteDirection = (typeof ROUTE_DIRECTIONS)[number];

export interface RouteCell {
  x: number;
  y: number;
  /** Flecha que sale de la celda hacia la siguiente; la meta no lleva flecha. */
  dir?: RouteDirection;
}

export interface QuestionOption {
  id: string;
  label?: string;
  sublabel?: string;
  emoji?: string;
  color?: string;
  count?: number;
  shape?: ShapeId;
  bars?: number;
  /** Ruta a una ilustración, relativa a la base de la app (`packs/cuentos/story/<id>.webp` o `assets/english/...`). */
  image?: string;
  /** MT-07: altura relativa para dibujar la opción a escala. */
  size?: number;
  /** MT-07: nivel de llenado (0-100) para dibujar el recipiente de la opción. */
  fill?: number;
  /** MT-08: dirección para dibujar la opción como flecha de recorrido. */
  dir?: RouteDirection;
  /** MT-09: dibuja la opción como una canasta de clasificación. */
  basket?: BasketInfo;
}

/** MT-09: contenido de muestra de una canasta de clasificación. */
export interface BasketInfo {
  /** Emoji de muestra dentro de la canasta (criterio grupo). */
  emoji?: string;
  /** Figura de muestra dentro de la canasta (criterio forma). */
  shape?: ShapeId;
  /** Color de la canasta (criterio color). */
  color?: string;
}

/** MT-09: pieza que llega por la banda de la fábrica y hay que colocar en una canasta. */
export interface SortItem {
  emoji?: string;
  shape?: ShapeId;
  /** Color de la figura (criterios color y forma). */
  color?: string;
}

/** MT-10: momento del día que ambienta cada paso de la rutina. */
export type RoutinePeriod = 'manana' | 'tarde' | 'noche';

export interface RoutineStep {
  /** Hora en minutos desde la medianoche (420 = 7:00). */
  minutes: number;
  /** Hora legible de 12 horas para la tarjeta («7:00»). */
  time: string;
  period: RoutinePeriod;
  emoji: string;
  label: string;
}

export interface MeasureItem {
  id: string;
  emoji?: string;
  label: string;
  /** Valor relativo: altura en unidades, peso o porcentaje de llenado. */
  value: number;
  color?: string;
}

export type QuestionDisplay =
  | { type: 'text'; text: string; subtext?: string }
  | { type: 'emoji'; emoji: string; caption?: string; image?: string }
  | { type: 'group'; emoji: string; count: number; caption?: string; image?: string }
  | { type: 'color'; color: string; caption?: string }
  | { type: 'sequence'; items: (ShapeId | null)[]; caption?: string }
  | {
      type: 'construction';
      /** Nombre de la figura completa, con artículo («la casa»). */
      figure: string;
      /** Piezas de la figura; coordenadas relativas al centro de la tarjeta. */
      pieces: { shape: ShapeId; x: number; y: number; half: number }[];
      /** Índice de la pieza que falta y que el niño debe elegir. */
      missing: number;
      caption?: string;
    }
  | { type: 'syllables'; items: (string | null)[]; caption?: string; emoji?: string }
  | { type: 'letters'; items: (string | null)[]; caption?: string; emoji?: string }
  | {
      type: 'story';
      items: ({ image: string; caption?: string } | null)[];
      caption?: string;
    }
  | {
      type: 'message';
      speaker: string;
      emoji: string;
      text: string;
    }
  | {
      type: 'message-compose';
      header: string;
      words: ({ text: string; emoji?: string } | null)[];
    }
  | {
      type: 'market';
      customer: string;
      customerName: string;
      product: string;
      productName: string;
      count: number;
    }
  | { type: 'numeral'; value: number }
  | {
      type: 'math';
      emoji: string;
      left: number;
      op: '+' | '−';
      right: number;
      caption?: string;
      /** MT-03: el segundo grupo entra volando pieza por pieza. */
      animated?: boolean;
    }
  | { type: 'height'; caption?: string }
  | {
      type: 'measure';
      /** 'height' apila objetos sobre una base; 'weight' inclina un sube y baja; 'capacity' llena recipientes. */
      dimension: 'height' | 'weight' | 'capacity';
      items: MeasureItem[];
      caption?: string;
    }
  | {
      type: 'route';
      cols: number;
      rows: number;
      /** Celdas del camino en orden; la última es la meta. */
      cells: RouteCell[];
      /** Índice de la celda cuya flecha se oculta y hay que elegir. */
      missing: number;
    }
  | {
      type: 'sort';
      /** Criterio de clasificación: grupo de objetos, color o forma. */
      criterion: 'category' | 'color' | 'shape';
      item: SortItem;
      caption?: string;
    }
  | {
      type: 'routine';
      /** Pasos de la rutina en orden temporal; el paso `missing` se muestra como incógnita. */
      steps: RoutineStep[];
      missing: number;
      caption?: string;
    }
  | {
      type: 'compare';
      left: { emoji: string; count: number };
      right: { emoji: string; count: number };
    };

export type MinigameCategory = 'educational' | 'recreational';
export type MinigameRenderer = ActivityKind | 'scene';

export interface MinigameDefinition {
  id: string;
  title: string;
  category: MinigameCategory;
  area: MinigameArea;
  skills: string[];
  renderer: MinigameRenderer;
  sceneKey?: string;
  pack?: string;
  levels: 1 | 2 | 3 | 4;
  assets: string[];
  audio: string[];
}

export const PACK_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const PackManifestSchema = z.object({
  id: z.string().regex(PACK_ID_PATTERN),
  name: z.string().min(1),
  version: z.string().min(1),
  bytes: z.number().int().min(0),
  hash: z.string().regex(/^[a-f0-9]{16,64}$/),
  games: z.array(z.string().min(1)),
  assets: z.array(z.string().min(1)),
  audio: z.array(z.string().min(1)),
  licenses: z.array(z.string().min(1)),
  // Cada pack define su contenido; game-data valida el bloque que conoce.
  content: z.record(z.string(), z.unknown()).optional(),
});
export type PackManifest = z.infer<typeof PackManifestSchema>;

export const PackStateSchema = z.object({
  id: z.string().min(1),
  version: z.string().min(1),
  bytes: z.number().int().min(0),
  hash: z.string().min(1),
  downloadedAt: z.number(),
});
export type PackState = z.infer<typeof PackStateSchema>;

export interface Question {
  id: string;
  kind: ActivityKind;
  instruction: string;
  speechEs?: string;
  speechEn?: string;
  display: QuestionDisplay;
  options: QuestionOption[];
  correctOptionId: string;
  skillIds: string[];
  difficulty: number;
}
