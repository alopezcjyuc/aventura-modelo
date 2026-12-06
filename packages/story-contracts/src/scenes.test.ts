import { describe, expect, it } from 'vitest';
import { STORY_THEMES } from './themes';
import { SCENES_BY_THEME, STORY_SCENES, StorySceneSchema } from './scenes';

describe('banco de escenas de cuento', () => {
  it('tiene 30 escenas únicas, cinco por tema', () => {
    expect(STORY_SCENES).toHaveLength(30);
    expect(new Set(STORY_SCENES.map((scene) => scene.id)).size).toBe(30);
    for (const theme of STORY_THEMES) {
      expect(SCENES_BY_THEME[theme]).toHaveLength(5);
    }
  });

  it('valida todas las escenas con el contrato', () => {
    for (const scene of STORY_SCENES) {
      expect(StorySceneSchema.safeParse(scene).success).toBe(true);
    }
  });

  it('prepara ilustraciones sin texto ni personas y con zona segura', () => {
    for (const scene of STORY_SCENES) {
      expect(scene.prompt).toMatch(/no text/i);
      expect(scene.prompt).toMatch(/no letters/i);
      expect(scene.prompt).toMatch(/no people/i);
      expect(scene.safeArea.x).toBeGreaterThanOrEqual(0);
      expect(scene.safeArea.y).toBeGreaterThanOrEqual(0);
      expect(scene.safeArea.x + scene.safeArea.width).toBeLessThanOrEqual(1);
      expect(scene.safeArea.y + scene.safeArea.height).toBeLessThanOrEqual(1);
    }
  });
});
