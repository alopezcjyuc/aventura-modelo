const ALLOWED_MODELS = new Set([
  'flux-1-schnell',
  'lucid-origin',
  'stable-diffusion-xl-lightning',
  'dreamshaper-8-lcm',
]);

const MODEL_PATHS = {
  'flux-1-schnell': '@cf/black-forest-labs/flux-1-schnell',
  'lucid-origin': '@cf/leonardo/lucid-origin',
  'stable-diffusion-xl-lightning': '@cf/bytedance/stable-diffusion-xl-lightning',
  'dreamshaper-8-lcm': '@cf/lykon/dreamshaper-8-lcm',
};

function normalizeModel(value) {
  const model = String(value || 'flux-1-schnell');
  if (ALLOWED_MODELS.has(model)) return model;
  const match = Object.entries(MODEL_PATHS).find(([, path]) => path === model);
  return match ? match[0] : model;
}

const MAX_PROMPT = 2000;
const MAX_BODY_BYTES = 8192;

const CORS_HEADERS = {
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
};

function corsHeaders(request, env) {
  const configured = (env.ALLOWED_ORIGIN || '').trim();
  const origin = configured || request.headers.get('Origin') || '*';
  return {
    ...CORS_HEADERS,
    'Access-Control-Allow-Origin': origin,
    Vary: 'Origin',
  };
}

function json(data, status, request, env) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders(request, env) },
  });
}

function clampDimension(value, fallback = 1024) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  const clamped = Math.min(1536, Math.max(256, Math.round(number / 8) * 8));
  return clamped;
}

function buildInput(model, body) {
  const prompt = String(body.prompt).slice(0, MAX_PROMPT);
  const width = clampDimension(body.width);
  const height = clampDimension(body.height);
  const seed = Number.isFinite(Number(body.seed)) ? Number(body.seed) : undefined;

  if (model === 'flux-1-schnell') {
    // flux-1-schnell genera 1024x1024 fijo; solo acepta prompt y steps.
    return { prompt, steps: 6 };
  }

  if (model === 'lucid-origin') {
    return {
      prompt,
      guidance: 4.5,
      num_steps: 22,
      width,
      height,
      ...(seed === undefined ? {} : { seed }),
    };
  }

  // stable-diffusion-xl-lightning y dreamshaper-8-lcm comparten esquema.
  return {
    prompt,
    negative_prompt: 'text, watermark, letters, logo, low quality, blurry',
    width,
    height,
    num_steps: model === 'dreamshaper-8-lcm' ? 8 : 4,
    guidance: model === 'dreamshaper-8-lcm' ? 2 : 1,
    ...(seed === undefined ? {} : { seed }),
  };
}

function unauthorized(request, env) {
  const expected = (env.PROXY_TOKEN || '').trim();
  if (!expected) return false;
  const header = request.headers.get('Authorization') || '';
  return header !== `Bearer ${expected}`;
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    if (request.method === 'GET') {
      return json({ ok: true, models: [...ALLOWED_MODELS] }, 200, request, env);
    }

    if (request.method !== 'POST') {
      return json({ error: 'Usa POST para generar una imagen.' }, 405, request, env);
    }

    const declaredLength = Number(request.headers.get('Content-Length') || 0);
    if (declaredLength > MAX_BODY_BYTES) {
      return json({ error: 'Solicitud demasiado grande.' }, 413, request, env);
    }

    if (unauthorized(request, env)) {
      return json({ error: 'Token del proxy inválido.' }, 401, request, env);
    }

    let body;
    try {
      const text = await request.text();
      if (text.length > MAX_BODY_BYTES) {
        return json({ error: 'Solicitud demasiado grande.' }, 413, request, env);
      }
      body = JSON.parse(text);
    } catch {
      return json({ error: 'Cuerpo JSON inválido.' }, 400, request, env);
    }

    if (!body || typeof body.prompt !== 'string' || body.prompt.trim().length < 4) {
      return json({ error: 'Falta el prompt.' }, 400, request, env);
    }

    const model = normalizeModel(body.model);
    if (!ALLOWED_MODELS.has(model)) {
      return json(
        { error: `Modelo no permitido. Usa: ${[...ALLOWED_MODELS].join(', ')}.` },
        400,
        request,
        env,
      );
    }

    try {
      const result = await env.AI.run(MODEL_PATHS[model], buildInput(model, body));
      const image = result?.image;
      if (!image) {
        return json({ error: 'Cloudflare no devolvió imagen.', model }, 502, request, env);
      }
      return json({ image, model }, 200, request, env);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const status = /quota|allocation|limit|exceed/i.test(message) ? 429 : 502;
      return json({ error: `Workers AI: ${message}`, model }, status, request, env);
    }
  },
};
