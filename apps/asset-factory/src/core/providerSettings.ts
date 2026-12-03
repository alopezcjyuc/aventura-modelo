export interface ElevenLabsSettings {
  apiKey: string;
  voiceId: string;
  modelId: string;
}

export interface GeminiSettings {
  apiKey: string;
  modelId: string;
}

export interface PixelLabSettings {
  apiToken: string;
  style: 'pixflux' | 'bitforge';
}

export interface ScenarioSettings {
  apiKey: string;
  apiSecret: string;
  modelId: string;
}

export interface PiperSettings {
  voiceId: string;
  englishVoiceId: string;
}

export interface PollinationsSettings {
  apiKey: string;
  modelId: string;
}

export interface CloudflareSettings {
  proxyUrl: string;
  proxyToken: string;
  modelId: string;
}

export interface ProviderSettings {
  elevenlabs: ElevenLabsSettings;
  gemini: GeminiSettings;
  pixellab: PixelLabSettings;
  scenario: ScenarioSettings;
  piper: PiperSettings;
  pollinations: PollinationsSettings;
  cloudflare: CloudflareSettings;
}

export const ELEVENLABS_FREE_VOICES = [
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah', style: 'Femenina · suave, joven' },
  { id: 'Xb7hH8MSUJpSbSDYk0k2', name: 'Alice', style: 'Femenina · segura, británica' },
  { id: 'XrExE9yKIg1WjnnlVkGX', name: 'Matilda', style: 'Femenina · cálida, amigable' },
  { id: 'pFZP5JQG7iQjIQuC4Bku', name: 'Lily', style: 'Femenina · cálida, británica' },
  { id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam', style: 'Masculina · grave, profesional' },
  { id: 'pqHfZKP75CvOlQylNhV4', name: 'Bill', style: 'Masculina · confiable, americana' },
  { id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George', style: 'Masculina · cálida, británica' },
  { id: 'onwK4e9ZLuTAKqWW03F9', name: 'Daniel', style: 'Masculina · autoritaria, británica' },
  { id: 'IKne3meq5aSn9XLyUdCD', name: 'Charlie', style: 'Masculina · casual, australiana' },
  { id: 'TX3LPaxmHKxFdv7VOQHJ', name: 'Liam', style: 'Masculina · joven, articulada' },
] as const;

export interface SpanishVoicePreset {
  id: string;
  name: string;
  accent: string;
  gender: 'Femenina' | 'Masculina';
  style: string;
}

export const ELEVENLABS_SPANISH_VOICES: ReadonlyArray<SpanishVoicePreset> = [
  { id: 'spPXlKT5a4JMfbhPRAzA', name: 'Camila', accent: 'Mexicana', gender: 'Femenina', style: 'Cálida, rica y cercana · narrativa' },
  { id: 'dvIBbCEt41yUyHBRbI5A', name: 'Lorena', accent: 'Mexicana', gender: 'Femenina', style: 'Clara y vibrante · anuncios' },
  { id: 'vPrtQbTwtAoP87VnQmID', name: 'Mateo Aragón', accent: 'Mexicana', gender: 'Masculina', style: 'Cálido, claro y pulido · narrativa' },
  { id: 'MbMvLOFbicjtQwgx0j2r', name: 'Michelle', accent: 'Latinoamericana (es-AR)', gender: 'Femenina', style: 'Modulada y conversacional' },
  { id: 'EYBbN7OENxAX5QX56IiW', name: 'Kate 1', accent: 'Latinoamericana (es-AR)', gender: 'Femenina', style: 'Cálida y natural · narrativa' },
  { id: 'YM9MbhkdpZ8JR7EP49hA', name: 'Marcela (suave)', accent: 'Latinoamericana', gender: 'Femenina', style: 'Dulce y amable · narrativa' },
  { id: '86V9x9hrQds83qf7zaGn', name: 'Marcela (juvenil)', accent: 'Colombiana', gender: 'Femenina', style: 'Juvenil, suave y natural' },
  { id: 'KoIf2KgeJA8uoGcgKIao', name: 'Marcela (alegre)', accent: 'Colombiana', gender: 'Femenina', style: 'Vibrante, alegre y melódica' },
  { id: 'ENa0148iCjajK1XmNChy', name: 'Camila (vibrante)', accent: 'Latinoamericana', gender: 'Femenina', style: 'Vibrante y sentida · anuncios' },
  { id: 'EDitztUwd7lban76PAZs', name: 'Jhenny', accent: 'Latinoamericana', gender: 'Femenina', style: 'Acogedora, tierna y encantadora' },
  { id: 'zl7szWVBXnpgrJmAalgz', name: 'Lily', accent: 'Latinoamericana', gender: 'Femenina', style: 'Narradora en español · cuentos' },
  { id: 'htFfPSZGJwjBv1CL0aMD', name: 'Antonio', accent: 'Latinoamericana', gender: 'Masculina', style: 'Seguro, gentil y claro' },
  { id: 'zDMHo7CPscBTgfDtPOWl', name: 'Claus Encant', accent: 'Latinoamericana', gender: 'Masculina', style: 'Motivador y enérgico · anuncios' },
] as const;

const ELEVENLABS_FREE_SAFE_CATEGORIES = ['premade', 'generated', 'cloned'] as const;

export function isElevenLabsFreeSafe(category: string): boolean {
  return (ELEVENLABS_FREE_SAFE_CATEGORIES as ReadonlyArray<string>).includes(category);
}

export const ELEVENLABS_DEFAULT_VOICE_ID = ELEVENLABS_FREE_VOICES[0].id;
export const ELEVENLABS_LEGACY_DEFAULT_VOICE_ID = '21m00Tcm4TlvDq8ikWAM';

export const PIPER_VOICES = [
  { id: 'es_MX-claude-high', label: 'Claude · español de México (alta)', language: 'es' },
  { id: 'es_MX-ald-medium', label: 'Ald · español de México (media)', language: 'es' },
  { id: 'es_ES-sharvard-medium', label: 'Sharvard · español de España (media)', language: 'es' },
  { id: 'es_ES-davefx-medium', label: 'Davefx · español de España (media)', language: 'es' },
  { id: 'en_US-hfc_female-medium', label: 'HFC femenina · inglés EE. UU. (media)', language: 'en' },
  { id: 'en_US-lessac-high', label: 'Lessac · inglés EE. UU. (alta)', language: 'en' },
  { id: 'en_US-amy-medium', label: 'Amy · inglés EE. UU. (media)', language: 'en' },
  { id: 'en_GB-alba-medium', label: 'Alba · inglés británico (media)', language: 'en' },
] as const;

export const PIPER_SPANISH_VOICES = PIPER_VOICES.filter((voice) => voice.language === 'es');
export const PIPER_ENGLISH_VOICES = PIPER_VOICES.filter((voice) => voice.language === 'en');
export const PIPER_DEFAULT_VOICE_ID = 'es_MX-claude-high';
export const PIPER_DEFAULT_ENGLISH_VOICE_ID = 'en_US-hfc_female-medium';

export const ELEVENLABS_MODELS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'eleven_multilingual_v2', label: 'Multilingual v2 · detecta el idioma' },
  { id: 'eleven_turbo_v2_5', label: 'Turbo v2.5 · fuerza language_code' },
  { id: 'eleven_flash_v2_5', label: 'Flash v2.5 · fuerza language_code' },
];

export const GEMINI_DEFAULT_MODEL = 'gemini-2.5-flash-image';

export const GEMINI_MODELS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'gemini-2.5-flash-image', label: 'Gemini 2.5 Flash Image · Nano Banana' },
  { id: 'gemini-3-pro-image-preview', label: 'Gemini 3 Pro Image · vista previa' },
];

export const SCENARIO_DEFAULT_MODEL = 'model_google-gemini-nano-banana-2-1';

export const POLLINATIONS_MODELS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'flux', label: 'Flux · rápido y equilibrado' },
  { id: 'z-image', label: 'Z-Image Turbo · estilizado' },
  { id: 'klein', label: 'Flux 2 Klein · más detalle' },
];

export const POLLINATIONS_DEFAULT_MODEL = 'flux';

export const CLOUDFLARE_MODELS: ReadonlyArray<{ id: string; label: string }> = [
  {
    id: '@cf/black-forest-labs/flux-1-schnell',
    label: 'FLUX.1 schnell · rápido · cuota diaria',
  },
  {
    id: '@cf/leonardo/lucid-origin',
    label: 'Lucid Origin · calidad Leonardo · partner de pago',
  },
  {
    id: '@cf/bytedance/stable-diffusion-xl-lightning',
    label: 'SDXL Lightning · rápido y estilizado',
  },
  {
    id: '@cf/lykon/dreamshaper-8-lcm',
    label: 'DreamShaper 8 LCM · ilustración',
  },
];

export const CLOUDFLARE_DEFAULT_MODEL = CLOUDFLARE_MODELS[0].id;

const STORAGE_KEY = 'aventura.asset-factory.providers.v1';
const listeners = new Set<() => void>();

export function defaultProviderSettings(): ProviderSettings {
  return {
    elevenlabs: {
      apiKey: '',
      voiceId: ELEVENLABS_DEFAULT_VOICE_ID,
      modelId: 'eleven_turbo_v2_5',
    },
    gemini: {
      apiKey: '',
      modelId: GEMINI_DEFAULT_MODEL,
    },
    pixellab: {
      apiToken: '',
      style: 'pixflux',
    },
    scenario: {
      apiKey: '',
      apiSecret: '',
      modelId: SCENARIO_DEFAULT_MODEL,
    },
    piper: {
      voiceId: PIPER_DEFAULT_VOICE_ID,
      englishVoiceId: PIPER_DEFAULT_ENGLISH_VOICE_ID,
    },
    pollinations: {
      apiKey: '',
      modelId: POLLINATIONS_DEFAULT_MODEL,
    },
    cloudflare: {
      proxyUrl: '',
      proxyToken: '',
      modelId: CLOUDFLARE_DEFAULT_MODEL,
    },
  };
}

function readString(candidate: unknown, fallback: string): string {
  return typeof candidate === 'string' ? candidate : fallback;
}

function readTrimmed(candidate: unknown, fallback: string): string {
  return readString(candidate, fallback).trim() || fallback;
}

function readPiperVoice(candidate: unknown, fallback: string): string {
  const id = readTrimmed(candidate, fallback);
  return PIPER_VOICES.some((voice) => voice.id === id) ? id : fallback;
}

function readElevenLabsVoice(candidate: unknown, fallback: string): string {
  const id = readTrimmed(candidate, fallback);
  return id === ELEVENLABS_LEGACY_DEFAULT_VOICE_ID ? fallback : id;
}

function sanitize(value: unknown): ProviderSettings {
  const base = defaultProviderSettings();
  if (!value || typeof value !== 'object') return base;
  const raw = value as Partial<Record<keyof ProviderSettings, Record<string, unknown>>>;
  const elevenlabs = raw.elevenlabs ?? {};
  const gemini = raw.gemini ?? {};
  const pixellab = raw.pixellab ?? {};
  const scenario = raw.scenario ?? {};
  const piper = raw.piper ?? {};
  const pollinations = raw.pollinations ?? {};
  const cloudflare = raw.cloudflare ?? {};
  return {
    elevenlabs: {
      apiKey: readString(elevenlabs.apiKey, ''),
      voiceId: readElevenLabsVoice(elevenlabs.voiceId, base.elevenlabs.voiceId),
      modelId: readTrimmed(elevenlabs.modelId, base.elevenlabs.modelId),
    },
    gemini: {
      apiKey: readString(gemini.apiKey, ''),
      modelId: readTrimmed(gemini.modelId, base.gemini.modelId),
    },
    pixellab: {
      apiToken: readString(pixellab.apiToken, ''),
      style: pixellab.style === 'bitforge' ? 'bitforge' : 'pixflux',
    },
    scenario: {
      apiKey: readString(scenario.apiKey, ''),
      apiSecret: readString(scenario.apiSecret, ''),
      modelId: readTrimmed(scenario.modelId, base.scenario.modelId),
    },
    piper: {
      voiceId: readPiperVoice(piper.voiceId, base.piper.voiceId),
      englishVoiceId: readPiperVoice(piper.englishVoiceId, base.piper.englishVoiceId),
    },
    pollinations: {
      apiKey: readString(pollinations.apiKey, ''),
      modelId: POLLINATIONS_MODELS.some((model) => model.id === pollinations.modelId)
        ? (pollinations.modelId as string)
        : base.pollinations.modelId,
    },
    cloudflare: {
      proxyUrl: readString(cloudflare.proxyUrl, ''),
      proxyToken: readString(cloudflare.proxyToken, ''),
      modelId: CLOUDFLARE_MODELS.some((model) => model.id === cloudflare.modelId)
        ? (cloudflare.modelId as string)
        : base.cloudflare.modelId,
    },
  };
}

let cached: ProviderSettings | null = null;

export function getProviderSettings(): ProviderSettings {
  if (cached) return cached;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    cached = raw ? sanitize(JSON.parse(raw)) : defaultProviderSettings();
  } catch {
    cached = defaultProviderSettings();
  }
  return cached;
}

export function persistProviderSettings(settings: ProviderSettings): ProviderSettings {
  const next = sanitize(settings);
  cached = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // El almacenamiento local puede estar bloqueado; la configuración vive solo en memoria.
  }
  listeners.forEach((listener) => listener());
  return next;
}

export function subscribeProviderSettings(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function hasElevenLabsKey(): boolean {
  return getProviderSettings().elevenlabs.apiKey.trim().length > 0;
}

export function configuredProviderCount(settings: ProviderSettings): number {
  return [
    settings.elevenlabs.apiKey,
    settings.gemini.apiKey,
    settings.pixellab.apiToken,
    settings.scenario.apiKey && settings.scenario.apiSecret,
    settings.pollinations.apiKey,
    settings.cloudflare.proxyUrl,
  ].filter(Boolean).length;
}
