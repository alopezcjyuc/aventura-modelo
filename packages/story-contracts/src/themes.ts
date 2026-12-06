import { z } from 'zod';

export const STORY_THEMES = ['animales', 'espacio', 'mar', 'selva', 'escuela', 'emociones'] as const;
export type StoryTheme = (typeof STORY_THEMES)[number];
export const StoryThemeSchema = z.enum(STORY_THEMES);

export const STORY_LESSONS = ['letras', 'numeros', 'colores', 'ingles', 'ninguna'] as const;
export type StoryLesson = (typeof STORY_LESSONS)[number];
export const StoryLessonSchema = z.enum(STORY_LESSONS);

export const STORY_LENGTHS = ['corta', 'larga'] as const;
export type StoryLength = (typeof STORY_LENGTHS)[number];
export const StoryLengthSchema = z.enum(STORY_LENGTHS);

export const ProtagonistSchema = z.enum(['nina', 'nino']);
export type Protagonist = z.infer<typeof ProtagonistSchema>;

export const STORY_PAGE_COUNT: Record<StoryLength, number> = {
  corta: 5,
  larga: 7,
};

/**
 * Los cuentos son de lectura compartida: cada página lleva suficiente texto
 * para que la historia se sienta completa, sin dejar de ser ágil para 4-6 años.
 */
export const STORY_PAGE_WORDS = { min: 30, max: 75 } as const;
export const STORY_TOTAL_WORDS = { min: 150, max: 550 } as const;
export const STORY_TITLE_MAX = 80;
