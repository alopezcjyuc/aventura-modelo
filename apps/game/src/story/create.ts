import type { PlayerProfile } from '@aventura/shared-types';
import type {
  ClassicBook,
  GeneratedStory,
  StoryLength,
  StoryLesson,
  StoryRecord,
  StoryTheme,
  StoryTemplate,
} from '@aventura/story-contracts';
import {
  CoverResponseSchema,
  GenerateStoryResponseSchema,
  STORY_PAGE_COUNT,
  STORY_SCENES,
  StoryRecordSchema,
  findUnsafeContent,
  pagesForLength,
  scenesForTheme,
  templatesForTheme,
  validateGeneratedStory,
} from '@aventura/story-contracts';
import { newId } from '@aventura/data-store';
import { storyCompanionById } from '@aventura/game-data';

const FALLBACK_API_URL = 'https://aventura-api.lopezapp.workers.dev';
const AI_TIMEOUT_MS = 65_000;
const COVER_TIMEOUT_MS = 50_000;

export interface StoryChoice {
  theme: StoryTheme;
  lesson: StoryLesson;
  companionId: string | null;
  length: StoryLength;
}

export type AiStoryErrorReason = 'quota' | 'network' | 'provider' | 'invalid';

export class AiStoryError extends Error {
  readonly reason: AiStoryErrorReason;
  readonly nextAvailableAt: number | null;

  constructor(reason: AiStoryErrorReason, message: string, nextAvailableAt: number | null = null) {
    super(message);
    this.name = 'AiStoryError';
    this.reason = reason;
    this.nextAvailableAt = nextAvailableAt;
  }
}

export function pickTemplate(
  theme: StoryTheme,
  random: () => number = Math.random,
): StoryTemplate {
  const options = templatesForTheme(theme);
  const index = Math.min(options.length - 1, Math.floor(random() * options.length));
  return options[index];
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

/** Las escenas del tema primero; si falta alguna para 7 páginas, se completan sin repetir. */
export function pickSceneIds(
  theme: StoryTheme,
  length: StoryLength,
  random: () => number = Math.random,
): string[] {
  const needed = STORY_PAGE_COUNT[length];
  const themeScenes = shuffled(scenesForTheme(theme), random);
  const extras = shuffled(
    STORY_SCENES.filter((scene) => scene.theme !== theme),
    random,
  );
  return [...themeScenes, ...extras].slice(0, needed).map((scene) => scene.id);
}

/**
 * Arma un cuento local con una plantilla. El texto guarda los marcadores
 * {{protagonist}} y {{companion}}; el nombre real nunca se persiste.
 */
export function buildTemplateStory(
  profile: PlayerProfile,
  choice: StoryChoice,
  now: number = Date.now(),
  random: () => number = Math.random,
): StoryRecord {
  const template = pickTemplate(choice.theme, random);
  const companion = storyCompanionById(choice.companionId);
  const pages = pagesForLength(template, choice.length).map((page, index) => ({
    index,
    text: page.text,
    sceneId: page.sceneId,
    audioKey: null,
  }));

  return StoryRecordSchema.parse({
    id: `story-${newId()}`,
    profileId: profile.id,
    title: template.title,
    theme: choice.theme,
    lesson: choice.lesson,
    companionId: companion?.id ?? null,
    protagonist: profile.characterId,
    mascot: {
      characterId: profile.characterId,
      customization: profile.customization,
    },
    pages,
    coverKey: null,
    source: 'template',
    model: null,
    moderation: 'ok',
    createdAt: now,
    updatedAt: now,
  });
}

export function classicStoryId(profileId: string, bookId: string): string {
  return `classic-${bookId}-${profileId}`.slice(0, 64);
}

/** Los clásicos no llevan marcadores ni avatar: son lectura compartida. */
export function buildClassicStory(
  profile: PlayerProfile,
  book: ClassicBook,
  now: number = Date.now(),
): StoryRecord {
  return StoryRecordSchema.parse({
    id: classicStoryId(profile.id, book.id),
    profileId: profile.id,
    title: book.title,
    theme: book.theme,
    lesson: 'ninguna',
    companionId: null,
    protagonist: profile.characterId,
    mascot: {
      characterId: profile.characterId,
      customization: profile.customization,
    },
    pages: book.pages.map((page, index) => ({
      index,
      text: page.text,
      sceneId: page.sceneId,
      audioKey: null,
    })),
    coverKey: null,
    source: 'classic',
    model: null,
    moderation: 'ok',
    createdAt: now,
    updatedAt: now,
  });
}

export function storyApiUrl(): string {
  const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env;
  return (env?.VITE_AVENTURA_API_URL ?? FALLBACK_API_URL).replace(/\/+$/, '');
}

/** Clave aleatoria por perfil y dispositivo; el nombre real nunca viaja al Worker. */
export function profileKeyFor(profileId: string): string {
  const storageKey = `aventura:story-key:${profileId}`;
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (stored && /^[A-Za-z0-9_-]{16,128}$/.test(stored)) return stored;
    const created = crypto.randomUUID();
    window.localStorage.setItem(storageKey, created);
    return created;
  } catch {
    return crypto.randomUUID();
  }
}

function validateAiPages(
  story: GeneratedStory,
  choice: StoryChoice,
  sceneIds: readonly string[],
): boolean {
  if (findUnsafeContent(story.title).length > 0) return false;
  return (
    validateGeneratedStory(story, {
      length: choice.length,
      sceneIds,
      hasCompanion: choice.companionId !== null,
    }).length === 0
  );
}

export async function requestAiStory(
  profile: PlayerProfile,
  choice: StoryChoice,
  familyId: string | null,
  random: () => number = Math.random,
): Promise<StoryRecord> {
  const sceneIds = pickSceneIds(choice.theme, choice.length, random);
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${storyApiUrl()}/v1/story/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        theme: choice.theme,
        lesson: choice.lesson,
        companionId: choice.companionId,
        protagonist: profile.characterId,
        length: choice.length,
        sceneIds,
        profileKey: profileKeyFor(profile.id),
        familyId,
      }),
      signal: controller.signal,
    });
  } catch {
    throw new AiStoryError('network', 'No pudimos conectar con el taller de cuentos.');
  } finally {
    window.clearTimeout(timer);
  }

  if (response.status === 429) {
    let nextAvailableAt: number | null = null;
    try {
      const body = (await response.json()) as {
        error?: { message?: string; details?: { quota?: { nextAvailableAt?: number } } };
      };
      nextAvailableAt = body.error?.details?.quota?.nextAvailableAt ?? null;
      throw new AiStoryError(
        'quota',
        body.error?.message ?? 'Ya creaste el cuento de hoy.',
        nextAvailableAt,
      );
    } catch (error) {
      if (error instanceof AiStoryError) throw error;
      throw new AiStoryError('quota', 'Ya creaste el cuento de hoy.', null);
    }
  }
  if (!response.ok) {
    throw new AiStoryError('provider', 'El taller de cuentos no está disponible ahora.');
  }

  const data = GenerateStoryResponseSchema.parse(await response.json());
  const generated: GeneratedStory = { title: data.title, pages: data.pages };
  if (data.source === 'ai' && !validateAiPages(generated, choice, sceneIds)) {
    throw new AiStoryError('invalid', 'El cuento llegó incompleto.');
  }

  const companion = storyCompanionById(choice.companionId);
  const now = Date.now();
  return StoryRecordSchema.parse({
    id: `story-${newId()}`,
    profileId: profile.id,
    title: data.title,
    theme: choice.theme,
    lesson: choice.lesson,
    companionId: companion?.id ?? null,
    protagonist: profile.characterId,
    mascot: {
      characterId: profile.characterId,
      customization: profile.customization,
    },
    pages: data.pages.map((page, index) => ({
      index,
      text: page.text,
      sceneId: page.sceneId,
      audioKey: null,
    })),
    coverKey: null,
    source: data.source,
    model: data.model,
    moderation: data.moderation,
    createdAt: now,
    updatedAt: now,
  });
}

/**
 * Pide la portada ilustrada al Worker. Es opcional: si falla, el lector
 * conserva la portada compuesta con la escena y el avatar.
 */
export async function requestStoryCover(
  story: StoryRecord,
  mascotSrc: string,
): Promise<string | null> {
  if (story.source === 'classic') return null;
  const prefix = 'data:image/png;base64,';
  if (!mascotSrc.startsWith(prefix)) return null;
  const mascotRef = mascotSrc.slice(prefix.length);
  if (mascotRef.length < 100) return null;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), COVER_TIMEOUT_MS);
  try {
    const response = await fetch(`${storyApiUrl()}/v1/story/cover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storyId: story.id,
        theme: story.theme,
        sceneId: story.pages[0]?.sceneId ?? 'jardin-flores',
        mascotRef,
      }),
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const data = CoverResponseSchema.parse(await response.json());
    return `data:${data.mime};base64,${data.image}`;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}
