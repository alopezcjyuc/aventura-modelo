import { COVER_MAX_BASE64, MascotRequestSchema } from '@aventura/story-contracts';
import { hasMascotProvider } from './config';
import { json, problem, readJson } from './http';
import type { Env } from './types';

interface PixelLabPayload {
  image?: { base64?: string };
}

const MASCOT_TIMEOUT_MS = 75_000;
const PIXEL_SIZE = 192;

export async function handleMascot(
  request: Request,
  env: Env,
  origin: string | null,
): Promise<Response> {
  const parsed = await readJson(request, MascotRequestSchema, {
    maxBytes: 20_000,
    origin,
  });
  if (!parsed.ok) return parsed.response;

  if (!hasMascotProvider(env)) {
    return problem(
      'provider_not_configured',
      'La mascota mágica todavía no está configurada.',
      503,
      undefined,
      origin,
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), MASCOT_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch('https://api.pixellab.ai/v1/generate-image-pixflux', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.PIXELLAB_API_KEY ?? ''}`,
      },
      body: JSON.stringify({
        description: parsed.data.description.slice(0, 600),
        image_size: { width: PIXEL_SIZE, height: PIXEL_SIZE },
        no_background: true,
        text_guidance_scale: 8,
      }),
      signal: controller.signal,
    });
  } catch {
    return problem('provider_unreachable', 'No pudimos dibujar la mascota.', 502, undefined, origin);
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    return problem('provider_error', 'El estudio de mascotas no respondió.', 502, undefined, origin);
  }

  let payload: PixelLabPayload;
  try {
    payload = (await response.json()) as PixelLabPayload;
  } catch {
    return problem('provider_invalid', 'La mascota llegó incompleta.', 502, undefined, origin);
  }

  const raw = payload.image?.base64 ?? '';
  const image = raw.startsWith('data:') ? raw.slice(raw.indexOf(',') + 1) : raw;
  if (image.length < 100 || image.length > COVER_MAX_BASE64) {
    return problem('provider_invalid', 'La mascota llegó incompleta.', 502, undefined, origin);
  }

  return json(
    {
      image,
      mime: 'image/png',
      model: env.PIXELLAB_MODEL ?? 'pixellab-pixflux',
    },
    { origin },
  );
}
