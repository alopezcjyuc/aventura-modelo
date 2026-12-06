import {
  COVER_MAX_BASE64,
  CoverRequestSchema,
  GenerateStoryRequestSchema,
  STORY_QUOTA,
  TtsRequestSchema,
} from '@aventura/story-contracts';
import {
  handleFamilyCreate,
  handleFamilyLeave,
  handleFamilyLink,
  handleFamilyRotate,
} from './family';
import { handleSyncPull, handleSyncPush } from './sync';
import {
  coverProviderChain,
  hasCoverProvider,
  hasTextProvider,
  hasTtsProvider,
  mascotConfig,
  textProviderChain,
  ttsConfig,
} from './config';
import { preflight, resolveRequestOrigin } from './cors';
import { buildFallbackStory, composeStory, resolveScenes } from './generation';
import { json, problem, readJson } from './http';
import { handleMascot } from './mascot';
import { checkStoryQuota, recordStoryEvent } from './quota-store';
import type { Env } from './types';

export type { Env } from './types';

const SERVICE = 'aventura-api';
const VERSION = '0.1.0';
const PHASE = 4;

const JSON_LIMIT = 1_000_000;
const COVER_LIMIT = COVER_MAX_BASE64 + 100_000;

function health(env: Env, origin: string | null): Response {
  return json(
    {
      ok: true,
      service: SERVICE,
      version: VERSION,
      phase: PHASE,
      storage: Boolean(env.DB),
      media: Boolean(env.MEDIA),
      story: {
        textProviders: textProviderChain(env),
        coverProviders: coverProviderChain(env),
        tts: ttsConfig(env),
        mascot: mascotConfig(env),
        limits: STORY_QUOTA,
      },
    },
    { origin },
  );
}

async function handleGenerate(request: Request, env: Env, origin: string | null): Promise<Response> {
  const parsed = await readJson(request, GenerateStoryRequestSchema, {
    maxBytes: JSON_LIMIT,
    origin,
  });
  if (!parsed.ok) return parsed.response;

  const body = parsed.data;
  const quota = await checkStoryQuota(env, {
    familyId: body.familyId ?? 'local',
    profileKey: body.profileKey,
  });

  if (quota.enforced && !quota.decision.allowed) {
    const message =
      quota.decision.reason === 'weekly'
        ? 'Ya creaste los 5 cuentos de esta semana. Vuelve la próxima semana.'
        : 'Ya creaste el cuento de hoy. Vuelve mañana.';
    const response = problem('story_limit_reached', message, 429, { quota: quota.decision }, origin);
    if (quota.decision.nextAvailableAt) {
      const seconds = Math.max(
        1,
        Math.ceil((quota.decision.nextAvailableAt - Date.now()) / 1000),
      );
      response.headers.set('Retry-After', String(seconds));
    }
    return response;
  }

  if (!hasTextProvider(env)) {
    return problem(
      'provider_not_configured',
      'La generación de cuentos todavía no está configurada.',
      503,
      { quota: quota.decision, enforced: quota.enforced },
      origin,
    );
  }

  const scenes = resolveScenes(body.sceneIds);
  if (!scenes) {
    return problem(
      'invalid_scene',
      'Alguna escena del cuento no existe.',
      400,
      undefined,
      origin,
    );
  }

  const composed = await composeStory(env, body, scenes);
  const story = composed?.story ?? buildFallbackStory(body);
  const source = composed ? 'ai' : 'template';
  const model = composed?.model ?? 'template-fallback';
  const moderation = composed ? 'ok' : 'fallback';

  try {
    await recordStoryEvent(env, {
      familyId: body.familyId ?? 'local',
      profileKey: body.profileKey,
      provider: composed?.provider ?? 'template',
      model,
      status: composed ? 'success' : 'fallback',
    });
  } catch {
    // La telemetría de cuota nunca debe tumbar la entrega del cuento.
  }

  return json(
    {
      storyId: `story-${crypto.randomUUID()}`,
      title: story.title,
      pages: story.pages,
      model,
      source,
      moderation,
      quota: quota.decision,
    },
    { origin },
  );
}

async function handleCover(request: Request, env: Env, origin: string | null): Promise<Response> {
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
  return problem(
    'not_implemented',
    'La generación de portadas llegará en una próxima fase.',
    501,
    { phase: PHASE },
    origin,
  );
}

async function handleTts(request: Request, env: Env, origin: string | null): Promise<Response> {
  const parsed = await readJson(request, TtsRequestSchema, {
    maxBytes: 100_000,
    origin,
  });
  if (!parsed.ok) return parsed.response;
  if (!hasTtsProvider(env)) {
    return problem(
      'provider_not_configured',
      'La narración todavía no está configurada.',
      503,
      undefined,
      origin,
    );
  }
  return problem(
    'not_implemented',
    'La narración con voz del servidor aún no está disponible.',
    501,
    { phase: PHASE },
    origin,
  );
}

const worker = {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const originDecision = resolveRequestOrigin(request, env);
    if (!originDecision.allowed) {
      return problem('origin_not_allowed', 'Origen no permitido.', 403, undefined, null);
    }
    const origin = originDecision.origin;

    if (request.method === 'OPTIONS') return preflight(origin);

    const url = new URL(request.url);

    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/health')) {
      return health(env, origin);
    }
    if (request.method === 'POST' && url.pathname === '/v1/story/generate') {
      return handleGenerate(request, env, origin);
    }
    if (request.method === 'POST' && url.pathname === '/v1/story/cover') {
      return handleCover(request, env, origin);
    }
    if (request.method === 'POST' && url.pathname === '/v1/mascot/generate') {
      return handleMascot(request, env, origin);
    }
    if (request.method === 'POST' && url.pathname === '/v1/tts') {
      return handleTts(request, env, origin);
    }
    if (request.method === 'POST' && url.pathname === '/v1/family/create') {
      return handleFamilyCreate(request, env, origin);
    }
    if (request.method === 'POST' && url.pathname === '/v1/family/link') {
      return handleFamilyLink(request, env, origin);
    }
    if (request.method === 'POST' && url.pathname === '/v1/family/rotate') {
      return handleFamilyRotate(request, env, origin);
    }
    if (request.method === 'POST' && url.pathname === '/v1/family/leave') {
      return handleFamilyLeave(request, env, origin);
    }
    if (request.method === 'POST' && url.pathname === '/v1/sync/push') {
      return handleSyncPush(request, env, origin);
    }
    if (request.method === 'GET' && url.pathname === '/v1/sync/pull') {
      return handleSyncPull(request, env, origin);
    }

    return problem('not_found', 'Ruta no encontrada.', 404, undefined, origin);
  },
} satisfies ExportedHandler<Env>;

export default worker;
