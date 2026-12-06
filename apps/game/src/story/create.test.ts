import { describe, expect, it } from 'vitest';
import type { PlayerProfile } from '@aventura/shared-types';
import { STORY_PAGE_COUNT, StoryRecordSchema } from '@aventura/story-contracts';
import { buildTemplateStory, pickTemplate } from './create';

const profile: PlayerProfile = {
  id: 'perfil-de-prueba',
  nickname: 'Ana',
  characterId: 'nina',
  customization: {
    hairStyle: 'coleta',
    hairColor: 'castano',
    shirtColor: 'blanco',
    skinTone: 'media',
    accessory: 'mono',
    topStyle: 'blusa',
    bottomStyle: 'falda',
  },
  stars: 0,
  playSeconds: 0,
  createdAt: 1,
  updatedAt: 1,
  flags: { evaluationCompleted: true },
};

describe('creación de cuentos con plantilla', () => {
  it('elige una plantilla del tema pedido', () => {
    const template = pickTemplate('mar', () => 0.99);
    expect(template.theme).toBe('mar');
  });

  it('genera un cuento corto válido con cinco páginas únicas', () => {
    const story = buildTemplateStory(
      profile,
      { theme: 'animales', lesson: 'colores', companionId: 'alumno-1', length: 'corta' },
      1000,
      () => 0,
    );
    expect(story.pages).toHaveLength(STORY_PAGE_COUNT.corta);
    expect(new Set(story.pages.map((page) => page.sceneId)).size).toBe(story.pages.length);
    expect(story.profileId).toBe(profile.id);
    expect(story.companionId).toBe('alumno-1');
    expect(story.source).toBe('template');
    expect(story.pages.some((page) => page.text.includes('{{protagonist}}'))).toBe(true);
    expect(story.pages.some((page) => page.text.includes('{{learning}}'))).toBe(true);
    expect(() => StoryRecordSchema.parse(story)).not.toThrow();
  });

  it('genera un cuento largo con siete páginas y compañero opcional', () => {
    const story = buildTemplateStory(
      profile,
      { theme: 'escuela', lesson: 'numeros', companionId: null, length: 'larga' },
      2000,
      () => 0.5,
    );
    expect(story.pages).toHaveLength(STORY_PAGE_COUNT.larga);
    expect(story.companionId).toBeNull();
    expect(new Set(story.pages.map((page) => page.sceneId)).size).toBe(7);
    story.pages.forEach((page, index) => expect(page.index).toBe(index));
  });
});
