import type { PlayerProfile } from '@aventura/shared-types';
import type {
  StoryLength,
  StoryLesson,
  StoryRecord,
  StoryTheme,
  StoryTemplate,
} from '@aventura/story-contracts';
import {
  StoryRecordSchema,
  pagesForLength,
  templatesForTheme,
} from '@aventura/story-contracts';
import { newId } from '@aventura/data-store';
import { storyCompanionById } from '@aventura/game-data';

export interface StoryChoice {
  theme: StoryTheme;
  lesson: StoryLesson;
  companionId: string | null;
  length: StoryLength;
}

export function pickTemplate(
  theme: StoryTheme,
  random: () => number = Math.random,
): StoryTemplate {
  const options = templatesForTheme(theme);
  const index = Math.min(options.length - 1, Math.floor(random() * options.length));
  return options[index];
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
