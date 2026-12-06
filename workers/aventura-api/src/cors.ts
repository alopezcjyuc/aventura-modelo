import type { Env } from './types';

export interface OriginDecision {
  allowed: boolean;
  origin: string | null;
}

export function resolveRequestOrigin(request: Request, env: Env): OriginDecision {
  const origin = request.headers.get('Origin');
  if (!origin) return { allowed: true, origin: null };
  const configured = (env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  if (configured.length === 0) return { allowed: true, origin: '*' };
  if (configured.includes(origin)) return { allowed: true, origin };
  return { allowed: false, origin: null };
}

export function corsHeaders(origin: string | null): Headers {
  const headers = new Headers();
  if (origin) {
    headers.set('Access-Control-Allow-Origin', origin);
    if (origin !== '*') headers.set('Vary', 'Origin');
  }
  headers.set('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  headers.set(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Family-Id, X-Device-Id',
  );
  headers.set('Access-Control-Max-Age', '86400');
  return headers;
}

export function applyCors(response: Response, origin: string | null): Response {
  const headers = corsHeaders(origin);
  for (const [key, value] of headers) response.headers.set(key, value);
  return response;
}

export function preflight(origin: string | null): Response {
  return new Response(null, { status: 204, headers: corsHeaders(origin) });
}
