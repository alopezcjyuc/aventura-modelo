import type { Env } from './types';

export const DEFAULT_MODELS = {
  geminiText: 'gemini-4-hydrogen',
  geminiTextFallback: 'gemini-3.8-flash',
  cloudflareText: '@cf/meta/llama-4-scout-17b-16e-instruct',
  groqText: 'openai/gpt-oss-120b',
  geminiImage: 'gemini-nano-banana-2.1',
  geminiImageFallback: 'gemini-3.1-flash-image',
  cloudflareImage: '@cf/black-forest-labs/flux-2-dev',
  elevenLabs: 'eleven_multilingual_v2',
  pixelLab: 'pixellab-pixflux',
} as const;

export type ProviderRole = 'primary' | 'secondary' | 'fallback';

export interface ProviderConfig {
  id: 'gemini' | 'cloudflare' | 'groq';
  model: string;
  role: ProviderRole;
  configured: boolean;
}

export function textProviderChain(env: Env): ProviderConfig[] {
  return [
    {
      id: 'gemini',
      model: env.GEMINI_TEXT_MODEL ?? DEFAULT_MODELS.geminiText,
      role: 'primary',
      configured: Boolean(env.GEMINI_API_KEY),
    },
    {
      id: 'gemini',
      model: env.GEMINI_TEXT_FALLBACK_MODEL ?? DEFAULT_MODELS.geminiTextFallback,
      role: 'secondary',
      configured: Boolean(env.GEMINI_API_KEY),
    },
    {
      id: 'cloudflare',
      model: env.CLOUDFLARE_TEXT_MODEL ?? DEFAULT_MODELS.cloudflareText,
      role: 'fallback',
      configured: Boolean(env.AI),
    },
    {
      id: 'groq',
      model: env.GROQ_TEXT_MODEL ?? DEFAULT_MODELS.groqText,
      role: 'fallback',
      configured: Boolean(env.GROQ_API_KEY),
    },
  ];
}

export function coverProviderChain(env: Env): ProviderConfig[] {
  return [
    {
      id: 'gemini',
      model: env.GEMINI_IMAGE_MODEL ?? DEFAULT_MODELS.geminiImage,
      role: 'primary',
      configured: Boolean(env.GEMINI_API_KEY),
    },
    {
      id: 'gemini',
      model: env.GEMINI_IMAGE_FALLBACK_MODEL ?? DEFAULT_MODELS.geminiImageFallback,
      role: 'secondary',
      configured: Boolean(env.GEMINI_API_KEY),
    },
    {
      id: 'cloudflare',
      model: env.CLOUDFLARE_IMAGE_MODEL ?? DEFAULT_MODELS.cloudflareImage,
      role: 'fallback',
      configured: Boolean(env.AI),
    },
  ];
}

export function hasTextProvider(env: Env): boolean {
  return textProviderChain(env).some((provider) => provider.configured);
}

export function hasCoverProvider(env: Env): boolean {
  return coverProviderChain(env).some((provider) => provider.configured);
}

export function hasTtsProvider(env: Env): boolean {
  return Boolean(env.ELEVENLABS_API_KEY);
}

export function ttsConfig(env: Env) {
  return {
    model: env.ELEVENLABS_MODEL ?? DEFAULT_MODELS.elevenLabs,
    configured: hasTtsProvider(env),
  };
}

export function hasMascotProvider(env: Env): boolean {
  return Boolean(env.PIXELLAB_API_KEY);
}

export function mascotConfig(env: Env) {
  return {
    provider: 'pixellab',
    model: env.PIXELLAB_MODEL ?? DEFAULT_MODELS.pixelLab,
    configured: hasMascotProvider(env),
  };
}
