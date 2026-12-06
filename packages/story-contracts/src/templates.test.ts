import { describe, expect, it } from 'vitest';
import {
  STORY_LEARNING_PHRASES,
  STORY_LENGTHS,
  STORY_LESSONS,
  STORY_PAGE_COUNT,
  STORY_PAGE_WORDS,
  STORY_TEMPLATES,
  STORY_THEMES,
  STORY_TOTAL_WORDS,
  pagesForLength,
  resolveStoryText,
} from './index';
import { isStorySceneId } from './scenes';

function words(text: string): number {
  return text.trim().split(/\s+/u).filter(Boolean).length;
}

const context = {
  protagonist: 'Ana',
  companion: 'Diego',
  lesson: 'letras' as const,
};

describe('plantillas de cuentos', () => {
  it('tiene dos plantillas por tema y todas usan escenas válidas', () => {
    expect(STORY_TEMPLATES).toHaveLength(12);
    for (const theme of STORY_THEMES) {
      expect(STORY_TEMPLATES.filter((template) => template.theme === theme)).toHaveLength(2);
    }
    for (const template of STORY_TEMPLATES) {
      expect(template.pages).toHaveLength(7);
      expect(template.shortPages).toHaveLength(5);
      const ids = template.pages.map((page) => page.sceneId);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) expect(isStorySceneId(id)).toBe(true);
      for (const index of template.shortPages) {
        expect(index).toBeGreaterThanOrEqual(0);
        expect(index).toBeLessThan(7);
      }
    }
  });

  it('las páginas respetan el vocabulario del contrato', () => {
    for (const length of STORY_LENGTHS) {
      for (const lesson of STORY_LESSONS) {
        for (const template of STORY_TEMPLATES) {
          const pages = pagesForLength(template, length);
          expect(pages).toHaveLength(STORY_PAGE_COUNT[length]);
          let total = 0;
          pages.forEach((page, index) => {
            const text = resolveStoryText(page.text, {
              protagonist: 'Ana',
              companion: 'Diego',
              lesson,
            });
            const count = words(text);
            total += count;
            expect(
              count,
              `${template.id} ${length} p${index}: ${count} palabras`,
            ).toBeGreaterThanOrEqual(STORY_PAGE_WORDS.min);
            expect(
              count,
              `${template.id} ${length} p${index}: ${count} palabras`,
            ).toBeLessThanOrEqual(STORY_PAGE_WORDS.max);
          });
          expect(total, `${template.id} ${length}: ${total} palabras`).toBeGreaterThanOrEqual(
            STORY_TOTAL_WORDS.min,
          );
          expect(total, `${template.id} ${length}: ${total} palabras`).toBeLessThanOrEqual(
            STORY_TOTAL_WORDS.max,
          );
        }
      }
    }
  });

  it('menciona protagonista, compañero y lección', () => {
    for (const template of STORY_TEMPLATES) {
      const all = template.pages.map((page) => page.text).join(' ');
      expect(all).toContain('{{protagonist}}');
      expect(all).toContain('{{companion}}');
      expect(all).toContain('{{learning}}');
      const short = pagesForLength(template, 'corta')
        .map((page) => page.text)
        .join(' ');
      expect(short).toContain('{{protagonist}}');
      expect(short).toContain('{{companion}}');
      expect(short).toContain('{{learning}}');
    }
  });

  it('resuelve marcadores y compañero ausente', () => {
    expect(resolveStoryText('{{protagonist}} y {{companion}}', context)).toBe('Ana y Diego');
    expect(
      resolveStoryText('Con {{companion}}, {{protagonist}} aprende {{learning}}.', {
        ...context,
        companion: null,
      }),
    ).toBe('Con alguien especial, Ana aprende la letra A.');
    expect(STORY_LEARNING_PHRASES.ninguna).toContain('imaginar');
  });
});
