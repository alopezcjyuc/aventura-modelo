import {
  COVER_MAX_BASE64,
  CoverRequestSchema,
  STORY_THEME_LABELS,
  getScene,
  type StoryTheme,
} from '@aventura/story-contracts';
import { coverProviderChain, hasCoverProvider, type ProviderConfig } from './config';
import { json, problem, readJson } from './http';
import type { Env } from './types';

interface GeminiImageResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ inlineData?: { mimeType?: string; data?: string } }>;
    };
  }>;
}

const COVER_LIMIT = COVER_MAX_BASE64 + 100_000;
const COVER_TIMEOUT_MS = 45_000;

// La portada se pide en 16:9 para que llene la pantalla del lector.
const COVER_ASPECT = '16:9';

function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

function cleanScenePrompt(prompt: string): string {
  return prompt
    .replace(/no text[^.]*\./gi, '')
    .replace(/no people\.?/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/,\s*$/, '');
}

export function buildCoverPrompt(theme: StoryTheme, sceneId: string): string {
  const scene = getScene(sceneId);
  const themeLabel = STORY_THEME_LABELS[theme];
  const setting = scene
    ? cleanScenePrompt(scene.prompt)
    : `a warm Mexican kindergarten scene about ${themeLabel.toLowerCase()}`;
  return [
    "Children's storybook cover illustration.",
    'Soft gouache painting with visible paper grain, rounded friendly shapes, warm and cheerful palette, gentle golden light.',
    `Setting: ${setting}.`,
    'The child in the reference image is the protagonist: keep their face, skin tone, hair and outfit, redraw them in the same gouache style, standing happily in the clear central area of the scene.',
    `Theme: ${themeLabel}.`,
    'Composition: horizontal 16:9 cover, centered protagonist, uncluttered sky or background space at the top.',
    'No text, no letters, no logos, no watermark, no scary elements.',
  ].join(' ');
}

async function callGeminiImage(
  env: Env,
  model: string,
  prompt: string,
  mascotBase64: string,
): Promise<string> {
  const response = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': env.GEMINI_API_KEY ?? '',
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              { inlineData: { mimeType: 'image/png', data: mascotBase64 } },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ['IMAGE'],
          imageConfig: { aspectRatio: COVER_ASPECT },
        },
      }),
    },
    COVER_TIMEOUT_MS,
  );
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 160);
    throw new Error(`gemini_${response.status}:${detail}`);
  }
  const payload = (await response.json()) as GeminiImageResponse;
  const image = payload.candidates?.[0]?.content?.parts?.find((part) => part.inlineData?.data)
    ?.inlineData;
  if (!image?.data || image.mimeType !== 'image/png') throw new Error('gemini_no_image');
  return image.data;
}

async function callCloudflareImage(
  env: Env,
  model: string,
  prompt: string,
  mascotBase64: string,
): Promise<string> {
  if (!env.AI) throw new Error('cloudflare_unconfigured');
  // Los modelos flux-2 exigen multipart; un JSON simple devuelve el error 5006.
  // La imagen de referencia viaja como input_image_0 para conservar al personaje.
  const form = new FormData();
  form.append('prompt', prompt);
  form.append('width', '1024');
  form.append('height', '576');
  const bytes = Uint8Array.from(atob(mascotBase64), (char) => char.charCodeAt(0));
  form.append('input_image_0', new Blob([bytes], { type: 'image/png' }), 'mascot.png');
  const serialized = new Response(form);
  const contentType = serialized.headers.get('content-type') ?? 'multipart/form-data';
  const ai = env.AI as unknown as {
    run: (model: string, input: unknown) => Promise<unknown>;
  };
  const result = (await ai.run(model, {
    multipart: { body: serialized.body, contentType },
  })) as { image?: string };
  const raw = result.image ?? '';
  const image = raw.startsWith('data:') ? raw.slice(raw.indexOf(',') + 1) : raw;
  if (!image) throw new Error('cloudflare_no_image');
  return image;
}

async function attemptProvider(
  env: Env,
  provider: ProviderConfig,
  prompt: string,
  mascotBase64: string,
): Promise<string> {
  if (provider.id === 'gemini') return callGeminiImage(env, provider.model, prompt, mascotBase64);
  return callCloudflareImage(env, provider.model, prompt, mascotBase64);
}

export async function handleCover(
  request: Request,
  env: Env,
  origin: string | null,
): Promise<Response> {
  const parsed = await readJson(request, CoverRequestSchema, {
    maxBytes: COVER_LIMIT,
    origin,
  });
  if (!parsed.ok) return parsed.response;
  if (!hasCoverProvider(env)) {
    return problem(
      'provider_not_configured',
      'La generación de portadas todavía no está configurada.',
      503,
      undefined,
      origin,
    );
  }

  const body = parsed.data;
  if (!getScene(body.sceneId)) {
    return problem('invalid_scene', 'La escena de la portada no existe.', 400, undefined, origin);
  }

  const prompt = buildCoverPrompt(body.theme, body.sceneId);
  for (const provider of coverProviderChain(env)) {
    if (!provider.configured) continue;
    const startedAt = Date.now();
    try {
      const image = await attemptProvider(env, provider, prompt, body.mascotRef);
      if (image.length < 100 || image.length > COVER_MAX_BASE64) {
        console.warn('cover_provider_invalid', provider.id, provider.model, Date.now() - startedAt);
        continue;
      }
      const mime = image.startsWith('iVBOR')
        ? 'image/png'
        : image.startsWith('/9j/')
          ? 'image/jpeg'
          : null;
      if (!mime) {
        console.warn('cover_provider_invalid', provider.id, provider.model, Date.now() - startedAt);
        continue;
      }
      console.log('cover_provider_ok', provider.id, provider.model, Date.now() - startedAt);
      return json({ image, mime, model: provider.model }, { origin });
    } catch (error) {
      console.warn(
        'cover_provider_failed',
        provider.id,
        provider.model,
        error instanceof Error ? error.message : 'unknown',
        Date.now() - startedAt,
      );
    }
  }

  return problem(
    'provider_error',
    'No pudimos pintar la portada del cuento.',
    502,
    undefined,
    origin,
  );
}
