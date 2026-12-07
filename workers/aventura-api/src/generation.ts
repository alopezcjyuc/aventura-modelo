import {
  GeneratedStorySchema,
  STORY_PAGE_COUNT,
  STORY_SYSTEM_PROMPT,
  buildStoryUserPrompt,
  getScene,
  pagesForLength,
  templatesForTheme,
  validateGeneratedStory,
  type GenerateStoryRequest,
  type GeneratedStory,
  type StoryScene,
} from '@aventura/story-contracts';
import { textProviderChain, type ProviderConfig } from './config';
import type { Env } from './types';

interface GeminiResponse {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
}

interface ChatCompletionResponse {
  choices?: Array<{ message?: { content?: string } }>;
}

const GEMINI_TIMEOUT_MS = 40_000;
const FALLBACK_TIMEOUT_MS = 40_000;
// Gemini 4 y 3.8 piensan por defecto en nivel alto; para un cuento corto eso solo
// agrega latencia y consume el presupuesto de salida (los tokens de pensamiento
// cuentan dentro de maxOutputTokens).
const GEMINI_THINKING_CONFIG = { thinkingLevel: 'low' } as const;

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function geminiEndpoint(model: string): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
}

async function callGemini(env: Env, model: string, userPrompt: string): Promise<string> {
  const response = await fetchWithTimeout(
    geminiEndpoint(model),
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': env.GEMINI_API_KEY ?? '',
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: STORY_SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.95,
          maxOutputTokens: 8192,
          responseMimeType: 'application/json',
          thinkingConfig: GEMINI_THINKING_CONFIG,
        },
      }),
    },
    GEMINI_TIMEOUT_MS,
  );
  if (!response.ok) throw new Error(`gemini_${response.status}`);
  const payload = (await response.json()) as GeminiResponse;
  const text = payload.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? '')
    .join('')
    .trim();
  if (!text) throw new Error('gemini_empty');
  return text;
}

async function callCloudflare(env: Env, model: string, userPrompt: string): Promise<string> {
  if (!env.AI) throw new Error('cloudflare_unconfigured');
  const ai = env.AI as unknown as {
    run: (model: string, input: unknown) => Promise<unknown>;
  };
  const result = (await ai.run(model, {
    messages: [
      { role: 'system', content: STORY_SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    max_tokens: 4096,
    temperature: 0.95,
  })) as { response?: unknown; choices?: Array<{ message?: { content?: unknown } }> };

  const direct = typeof result.response === 'string' ? result.response : null;
  const chat = result.choices?.[0]?.message?.content;
  const text = direct ?? (typeof chat === 'string' ? chat : JSON.stringify(result.response ?? chat));
  if (!text || text === 'undefined') throw new Error('cloudflare_empty');
  return text;
}

async function callGroq(env: Env, model: string, userPrompt: string): Promise<string> {
  const response = await fetchWithTimeout(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.GROQ_API_KEY ?? ''}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: STORY_SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.95,
        max_tokens: 4096,
      }),
    },
    FALLBACK_TIMEOUT_MS,
  );
  if (!response.ok) throw new Error(`groq_${response.status}`);
  const payload = (await response.json()) as ChatCompletionResponse;
  const text = payload.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('groq_empty');
  return text;
}

function extractJson(text: string): unknown {
  const trimmed = text
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim();
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(trimmed.slice(start, end + 1));
  } catch {
    return null;
  }
}

function parseStory(text: string): GeneratedStory | null {
  const parsed = GeneratedStorySchema.safeParse(extractJson(text));
  return parsed.success ? parsed.data : null;
}

async function attemptProvider(
  env: Env,
  provider: ProviderConfig,
  userPrompt: string,
): Promise<string> {
  if (provider.id === 'gemini') return callGemini(env, provider.model, userPrompt);
  if (provider.id === 'groq') return callGroq(env, provider.model, userPrompt);
  return callCloudflare(env, provider.model, userPrompt);
}

export function resolveScenes(sceneIds: readonly string[]): StoryScene[] | null {
  const scenes = sceneIds.map((id) => getScene(id));
  if (scenes.some((scene) => scene === undefined)) return null;
  return scenes as StoryScene[];
}

export interface AiComposition {
  story: GeneratedStory;
  provider: string;
  model: string;
}

/**
 * Prueba la cadena configurada y devuelve el primer cuento que pasa la
 * validación de longitud, escenas, marcadores y contenido seguro.
 */
export async function composeStory(
  env: Env,
  body: GenerateStoryRequest,
  scenes: StoryScene[],
): Promise<AiComposition | null> {
  const userPrompt = buildStoryUserPrompt({
    theme: body.theme,
    lesson: body.lesson,
    length: body.length,
    protagonist: body.protagonist,
    hasCompanion: body.companionId !== null,
    scenes,
  });
  const hasCompanion = body.companionId !== null;

  for (const provider of textProviderChain(env)) {
    if (!provider.configured) continue;
    const startedAt = Date.now();
    try {
      const raw = await attemptProvider(env, provider, userPrompt);
      const story = parseStory(raw);
      if (!story) {
        console.warn('story_provider_invalid_json', provider.id, provider.model, Date.now() - startedAt);
        continue;
      }
      const issues = validateGeneratedStory(story, {
        length: body.length,
        sceneIds: body.sceneIds,
        hasCompanion,
      });
      if (issues.length > 0) {
        console.warn(
          'story_provider_invalid_story',
          provider.id,
          provider.model,
          issues.map((issue) => issue.code).join(','),
          Date.now() - startedAt,
        );
        continue;
      }
      console.log('story_provider_ok', provider.id, provider.model, Date.now() - startedAt);
      return { story, provider: provider.id, model: provider.model };
    } catch (error) {
      console.warn(
        'story_provider_failed',
        provider.id,
        provider.model,
        error instanceof Error ? error.message : 'unknown',
        Date.now() - startedAt,
      );
    }
  }
  return null;
}

/**
 * Respaldo local: usa una plantilla larga del tema y conserva las escenas
 * elegidas por el cliente para que las ilustraciones sigan teniendo sentido.
 */
export function buildFallbackStory(body: GenerateStoryRequest): GeneratedStory {
  const templates = templatesForTheme(body.theme);
  const template = templates[0];
  const pages = pagesForLength(template, body.length);
  const expected = STORY_PAGE_COUNT[body.length];
  return {
    title: template.title,
    pages: pages.slice(0, expected).map((page, index) => ({
      index,
      text: page.text,
      sceneId: body.sceneIds[index] ?? page.sceneId,
    })),
  };
}
