import { afterEach, describe, expect, it, vi } from 'vitest';
import { scenesForTheme } from '@aventura/story-contracts';
import { composeStory, resolveScenes } from './generation';
import type { Env } from './types';

const scenes = scenesForTheme('animales');
const sceneIds = scenes.slice(0, 5).map((scene) => scene.id);
const pageText =
  '{{protagonist}} camina despacio por el jardín y saluda a {{companion}} con una sonrisa. ' +
  'Las mariposas vuelan entre las flores amarillas mientras el sol calienta las hojas verdes. ' +
  'Un pajarito canta desde la rama más alta y el aire huele a hierba fresca y a lluvia.';

const requestBody = {
  theme: 'animales' as const,
  lesson: 'letras' as const,
  companionId: 'alumno-1',
  protagonist: 'nina' as const,
  length: 'corta' as const,
  sceneIds,
  profileKey: 'a'.repeat(32),
  familyId: null,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('generación de cuentos', () => {
  it('acepta el primer proveedor que entrega un cuento válido', async () => {
    const story = {
      title: 'La tarde del jardín',
      pages: sceneIds.map((sceneId, index) => ({ index, text: pageText, sceneId })),
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            candidates: [{ content: { parts: [{ text: JSON.stringify(story) }] } }],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
      ),
    );

    const env = { GEMINI_API_KEY: 'test-key' } as Env;
    const resolved = resolveScenes(sceneIds);
    expect(resolved).not.toBeNull();
    const result = await composeStory(env, requestBody, resolved!);
    expect(result).toMatchObject({
      provider: 'gemini',
      model: 'gemini-4-hydrogen',
      story: { title: 'La tarde del jardín' },
    });
    expect(result?.story.pages).toHaveLength(5);
  });

  it('descarta la respuesta si no respeta las escenas o la longitud', async () => {
    const story = {
      title: 'Cuento incompleto',
      pages: sceneIds.map((sceneId, index) => ({
        index,
        text: 'Muy corto.',
        sceneId,
      })),
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            candidates: [{ content: { parts: [{ text: JSON.stringify(story) }] } }],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
      ),
    );

    const env = { GEMINI_API_KEY: 'test-key' } as Env;
    const resolved = resolveScenes(sceneIds);
    await expect(composeStory(env, requestBody, resolved!)).resolves.toBeNull();
  });

  it('rechaza escenas que no existen', () => {
    expect(resolveScenes(['escena-inventada'])).toBeNull();
  });
});
