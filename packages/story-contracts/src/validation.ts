import type { GeneratedStory } from './contracts';
import { findUnsafeContent } from './prompts';
import {
  STORY_PAGE_COUNT,
  STORY_PAGE_WORDS,
  STORY_TOTAL_WORDS,
  type StoryLength,
} from './themes';

export interface StoryValidationOptions {
  length: StoryLength;
  sceneIds: readonly string[];
  hasCompanion: boolean;
}

export interface StoryValidationIssue {
  code: string;
  message: string;
  page?: number;
}

const PLACEHOLDER_PATTERN = /\{\{([^{}]*)\}\}/g;

function countWords(text: string): number {
  return text.trim().split(/\s+/u).filter(Boolean).length;
}

function checkPlaceholders(
  text: string,
  issues: StoryValidationIssue[],
  page?: number,
): { protagonist: number; companion: number } {
  const matches = [...text.matchAll(PLACEHOLDER_PATTERN)];
  let protagonist = 0;
  let companion = 0;
  for (const match of matches) {
    const name = match[1];
    if (name === 'protagonist') protagonist += 1;
    else if (name === 'companion') companion += 1;
    else {
      issues.push({
        code: 'unknown_placeholder',
        message: `Marcador no permitido: {{${name}}}.`,
        page,
      });
    }
  }
  const withoutPlaceholders = text.replace(PLACEHOLDER_PATTERN, '');
  if (withoutPlaceholders.includes('{{') || withoutPlaceholders.includes('}}')) {
    issues.push({
      code: 'malformed_placeholder',
      message: 'Hay llaves de marcador mal formadas.',
      page,
    });
  }
  return { protagonist, companion };
}

export function validateGeneratedStory(
  story: GeneratedStory,
  options: StoryValidationOptions,
): StoryValidationIssue[] {
  const issues: StoryValidationIssue[] = [];
  const expectedPages = STORY_PAGE_COUNT[options.length];

  if (story.pages.length !== expectedPages) {
    issues.push({
      code: 'page_count',
      message: `Se esperaban ${expectedPages} páginas y llegaron ${story.pages.length}.`,
    });
  }
  if (story.pages.length !== options.sceneIds.length) {
    issues.push({
      code: 'scene_count',
      message: 'La cantidad de escenas no coincide con la cantidad de páginas.',
    });
  }

  const titleUnsafe = findUnsafeContent(story.title);
  for (const reason of titleUnsafe) {
    issues.push({ code: 'unsafe_title', message: `Título no permitido: ${reason}.` });
  }
  checkPlaceholders(story.title, issues);

  let totalWords = 0;
  let protagonistMentions = 0;
  let companionMentions = 0;

  story.pages.forEach((page, index) => {
    if (page.index !== index) {
      issues.push({
        code: 'page_index',
        message: `La página ${index + 1} tiene índice ${page.index}.`,
        page: index,
      });
    }
    const expectedScene = options.sceneIds[index];
    if (expectedScene && page.sceneId !== expectedScene) {
      issues.push({
        code: 'scene_order',
        message: `La página ${index + 1} debe usar la escena ${expectedScene}.`,
        page: index,
      });
    }
    const words = countWords(page.text);
    totalWords += words;
    if (words < STORY_PAGE_WORDS.min || words > STORY_PAGE_WORDS.max) {
      issues.push({
        code: 'page_words',
        message: `La página ${index + 1} tiene ${words} palabras; debe tener entre ${STORY_PAGE_WORDS.min} y ${STORY_PAGE_WORDS.max}.`,
        page: index,
      });
    }
    for (const reason of findUnsafeContent(page.text)) {
      issues.push({
        code: 'unsafe_page',
        message: `La página ${index + 1} contiene contenido no permitido: ${reason}.`,
        page: index,
      });
    }
    const mentions = checkPlaceholders(page.text, issues, index);
    protagonistMentions += mentions.protagonist;
    companionMentions += mentions.companion;
  });

  if (totalWords < STORY_TOTAL_WORDS.min || totalWords > STORY_TOTAL_WORDS.max) {
    issues.push({
      code: 'total_words',
      message: `El cuento tiene ${totalWords} palabras; debe tener entre ${STORY_TOTAL_WORDS.min} y ${STORY_TOTAL_WORDS.max}.`,
    });
  }
  if (protagonistMentions === 0) {
    issues.push({
      code: 'missing_protagonist',
      message: 'El cuento debe mencionar a {{protagonist}} al menos una vez.',
    });
  }
  if (options.hasCompanion && companionMentions === 0) {
    issues.push({
      code: 'missing_companion',
      message: 'El cuento debe mencionar a {{companion}} al menos una vez.',
    });
  }
  if (!options.hasCompanion && companionMentions > 0) {
    issues.push({
      code: 'unexpected_companion',
      message: 'El cuento no debe mencionar a {{companion}} cuando no hay compañero.',
    });
  }

  return issues;
}
