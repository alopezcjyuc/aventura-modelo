import { afterEach, describe, expect, it, vi } from 'vitest';
import { scenesForTheme } from '@aventura/story-contracts';
import { buildCoverPrompt, handleCover } from './covers';
import type { Env } from './types';

const sceneId = scenesForTheme('animales')[0].id;

const body = {
  storyId: 'story-1',
  theme: 'animales',
  sceneId,
  mascotRef: 'A'.repeat(200),
};

const coverRequest = (payload: unknown = body) =>
  new Request('https://api.test/v1/story/cover', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

const pngPayload = (data: string) =>
  new Response(
    JSON.stringify({
      candidates: [
        { content: { parts: [{ inlineData: { mimeType: 'image/png', data } }] } },
      ],
    }),
    { status: 200, headers: { 'content-type': 'application/json' } },
  );

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('portadas de cuento', () => {
  it('pide la escena sin textos y con el personaje de referencia', () => {
    const prompt = buildCoverPrompt('animales', sceneId);
    expect(prompt).toContain('gouache');
    expect(prompt).toContain('reference image');
    expect(prompt.toLowerCase()).not.toContain('no people');
  });

  it('entrega la imagen del primer proveedor configurado (FLUX.2)', async () => {
    const run = vi.fn(async () => ({ image: `iVBOR${'B'.repeat(200)}` }));
    const response = await handleCover(
      coverRequest(),
      { AI: { run } as unknown as Ai } as Env,
      null,
    );
    expect(response.status).toBe(200);
    const result = (await response.json()) as { image: string; mime: string; model: string };
    expect(result).toMatchObject({
      image: `iVBOR${'B'.repeat(200)}`,
      mime: 'image/png',
      model: '@cf/black-forest-labs/flux-2-dev',
    });
  });

  it('cae a Gemini si Cloudflare falla', async () => {
    const image = `iVBOR${'D'.repeat(200)}`;
    vi.stubGlobal('fetch', vi.fn(async () => pngPayload(image)));
    const run = vi.fn(async () => {
      throw new Error('ai down');
    });
    const response = await handleCover(
      coverRequest(),
      { GEMINI_API_KEY: 'test-key', AI: { run } as unknown as Ai } as Env,
      null,
    );
    expect(response.status).toBe(200);
    const result = (await response.json()) as { image: string; model: string };
    expect(result.image).toBe(image);
    expect(result.model).toBe('gemini-nano-banana-2.1');
  });

  it('rechaza escenas que no existen', async () => {
    const response = await handleCover(
      coverRequest({ ...body, sceneId: 'escena-inventada' }),
      { GEMINI_API_KEY: 'test-key' } as Env,
      null,
    );
    expect(response.status).toBe(400);
    const result = (await response.json()) as { error: { code: string } };
    expect(result.error.code).toBe('invalid_scene');
  });

  it('exige un proveedor de imagen configurado', async () => {
    const response = await handleCover(coverRequest(), {} as Env, null);
    expect(response.status).toBe(503);
  });
});
