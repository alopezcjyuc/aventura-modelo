import { describe, expect, it } from 'vitest';
import { scenesForTheme } from '@aventura/story-contracts';
import worker, { type Env } from './index';

const sceneIds = scenesForTheme('animales').map((scene) => scene.id);

const validStoryRequest = {
  theme: 'animales',
  lesson: 'letras',
  companionId: 'alumno-1',
  protagonist: 'nina',
  length: 'corta',
  sceneIds,
  profileKey: 'a'.repeat(32),
  familyId: null,
};

const env = (overrides: Partial<Env> = {}): Env =>
  ({ ALLOWED_ORIGINS: '', ...overrides }) as Env;

const request = (path: string, init?: RequestInit) =>
  new Request(`https://api.test${path}`, init);

const post = (path: string, body: unknown) =>
  request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

const fakeQuotaDb = {
  prepare: () => ({
    bind: () => ({
      all: async () => ({ results: [{ created_at: Date.now() - 1000 }] }),
    }),
  }),
} as unknown as D1Database;

describe('aventura-api', () => {
  it('publica salud con la cadena de proveedores y los límites', async () => {
    const response = await worker.fetch(request('/health'), env(), {} as ExecutionContext);
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      ok: boolean;
      phase: number;
      story: {
        textProviders: { model: string; configured: boolean }[];
        limits: { perDay: number; perWeek: number };
      };
    };
    expect(body.ok).toBe(true);
    expect(body.phase).toBe(4);
    expect(body.story.limits).toMatchObject({ perDay: 1, perWeek: 5 });
    expect(body.story.textProviders.map((provider) => provider.model)).toEqual([
      'gemini-4-hydrogen',
      'gemini-3.8-flash',
      '@cf/meta/llama-4-scout-17b-16e-instruct',
      'openai/gpt-oss-120b',
    ]);
  });

  it('valida el cuerpo de generación', async () => {
    const response = await worker.fetch(
      post('/v1/story/generate', { theme: 'animales' }),
      env(),
      {} as ExecutionContext,
    );
    expect(response.status).toBe(400);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe('invalid_request');
  });

  it('exige un proveedor de texto configurado', async () => {
    const response = await worker.fetch(
      post('/v1/story/generate', validStoryRequest),
      env(),
      {} as ExecutionContext,
    );
    expect(response.status).toBe(503);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe('provider_not_configured');
  });

  it('entrega una plantilla larga si todos los proveedores fallan', async () => {
    const response = await worker.fetch(
      post('/v1/story/generate', validStoryRequest),
      env({ AI: {} as Ai }),
      {} as ExecutionContext,
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      source: string;
      model: string;
      pages: { index: number; text: string; sceneId: string }[];
    };
    expect(body.source).toBe('template');
    expect(body.model).toBe('template-fallback');
    expect(body.pages).toHaveLength(5);
    expect(body.pages.map((page) => page.sceneId)).toEqual(sceneIds.slice(0, 5));
    expect(body.pages.every((page) => page.text.split(/\s+/).length >= 30)).toBe(true);
  });

  it('rechaza escenas desconocidas', async () => {
    const response = await worker.fetch(
      post('/v1/story/generate', {
        ...validStoryRequest,
        sceneIds: [...sceneIds.slice(0, 4), 'escena-inventada'],
      }),
      env({ AI: {} as Ai }),
      {} as ExecutionContext,
    );
    expect(response.status).toBe(400);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe('invalid_scene');
  });

  it('exige PixelLab para generar la mascota', async () => {
    const response = await worker.fetch(
      post('/v1/mascot/generate', {
        characterId: 'nina',
        description: 'Niña con coleta y uniforme escolar, fondo transparente.',
      }),
      env(),
      {} as ExecutionContext,
    );
    expect(response.status).toBe(503);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe('provider_not_configured');
  });

  it('valida el cuerpo de la mascota antes de llamar a PixelLab', async () => {
    const response = await worker.fetch(
      post('/v1/mascot/generate', { characterId: 'nina' }),
      env({ PIXELLAB_API_KEY: 'test' }),
      {} as ExecutionContext,
    );
    expect(response.status).toBe(400);
  });

  it('aplica la cuota diaria antes de generar', async () => {
    const response = await worker.fetch(
      post('/v1/story/generate', validStoryRequest),
      env({ DB: fakeQuotaDb, AI: {} as Ai }),
      {} as ExecutionContext,
    );
    expect(response.status).toBe(429);
    const body = (await response.json()) as {
      error: { code: string; details: { quota: { reason: string; nextAvailableAt: number } } };
    };
    expect(body.error.code).toBe('story_limit_reached');
    expect(body.error.details.quota.reason).toBe('daily');
    expect(body.error.details.quota.nextAvailableAt).toBeGreaterThan(Date.now());
    expect(response.headers.get('Retry-After')).toMatch(/^\d+$/);
  });

  it('aplica CORS al origen permitido y rechaza el resto', async () => {
    const allowed = await worker.fetch(
      request('/health', { headers: { Origin: 'https://game.test' } }),
      env({ ALLOWED_ORIGINS: 'https://game.test' }),
      {} as ExecutionContext,
    );
    expect(allowed.headers.get('Access-Control-Allow-Origin')).toBe('https://game.test');

    const denied = await worker.fetch(
      request('/health', { headers: { Origin: 'https://bad.test' } }),
      env({ ALLOWED_ORIGINS: 'https://game.test' }),
      {} as ExecutionContext,
    );
    expect(denied.status).toBe(403);
  });

  it('responde el preflight', async () => {
    const response = await worker.fetch(
      request('/v1/story/generate', {
        method: 'OPTIONS',
        headers: {
          Origin: 'https://game.test',
          'Access-Control-Request-Method': 'POST',
        },
      }),
      env({ ALLOWED_ORIGINS: 'https://game.test' }),
      {} as ExecutionContext,
    );
    expect(response.status).toBe(204);
    expect(response.headers.get('Access-Control-Allow-Methods')).toContain('POST');
  });

  it('valida portada, narración, familia y sincronización', async () => {
    const cover = await worker.fetch(
      post('/v1/story/cover', {
        storyId: 'story-1',
        theme: 'animales',
        sceneId: sceneIds[0],
        mascotRef: 'A'.repeat(200),
      }),
      env(),
      {} as ExecutionContext,
    );
    expect(cover.status).toBe(503);

    const tts = await worker.fetch(
      post('/v1/tts', {
        text: 'Hola, vamos a leer.',
        voiceId: 'pFZP5JQG7iQjIQuC4Bku',
        lang: 'es-MX',
      }),
      env(),
      {} as ExecutionContext,
    );
    expect(tts.status).toBe(503);

    const family = await worker.fetch(
      post('/v1/family/create', { codeHash: 'a'.repeat(64) }),
      env(),
      {} as ExecutionContext,
    );
    expect(family.status).toBe(503);

    const invalidFamily = await worker.fetch(
      post('/v1/family/create', {}),
      env(),
      {} as ExecutionContext,
    );
    expect(invalidFamily.status).toBe(400);

    const sync = await worker.fetch(
      post('/v1/sync/push', {
        familyId: 'family-1',
        deviceId: 'device-1',
        records: [
          { entity: 'profiles', id: 'p1', updatedAt: 10, deleted: false, ciphertext: 'abc' },
        ],
      }),
      env(),
      {} as ExecutionContext,
    );
    expect(sync.status).toBe(503);

    const pull = await worker.fetch(
      request('/v1/sync/pull?since=10&limit=50'),
      env(),
      {} as ExecutionContext,
    );
    expect(pull.status).toBe(503);
  });

  it('rechaza un código familiar mal formado', async () => {
    const response = await worker.fetch(
      post('/v1/family/link', { code: 'corta', deviceId: 'd'.repeat(16) }),
      env(),
      {} as ExecutionContext,
    );
    expect(response.status).toBe(400);
  });

  it('devuelve 404 en rutas desconocidas', async () => {
    const response = await worker.fetch(
      request('/v1/desconocido'),
      env(),
      {} as ExecutionContext,
    );
    expect(response.status).toBe(404);
  });
});
