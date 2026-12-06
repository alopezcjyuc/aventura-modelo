import type { ZodType } from 'zod';
import { applyCors } from './cors';

export interface JsonOptions {
  origin: string | null;
  status?: number;
  headers?: Record<string, string>;
}

export function json(data: unknown, options: JsonOptions): Response {
  const response = new Response(JSON.stringify(data), {
    status: options.status ?? 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...options.headers,
    },
  });
  return applyCors(response, options.origin);
}

export function problem(
  code: string,
  message: string,
  status: number,
  details: Record<string, unknown> | undefined,
  origin: string | null,
  headers: Record<string, string> = {},
): Response {
  return json(
    {
      error: {
        code,
        message,
        ...(details ? { details } : {}),
      },
    },
    { status, origin, headers },
  );
}

export interface ReadJsonOptions {
  maxBytes: number;
  origin: string | null;
}

export type ReadJsonResult<T> =
  | { ok: true; data: T }
  | { ok: false; response: Response };

export async function readJson<T>(
  request: Request,
  schema: ZodType<T>,
  options: ReadJsonOptions,
): Promise<ReadJsonResult<T>> {
  const contentType = request.headers.get('Content-Type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return {
      ok: false,
      response: problem(
        'unsupported_media_type',
        'El cuerpo debe enviarse como application/json.',
        415,
        undefined,
        options.origin,
      ),
    };
  }

  const contentLength = Number(request.headers.get('Content-Length') ?? '0');
  if (Number.isFinite(contentLength) && contentLength > options.maxBytes) {
    return {
      ok: false,
      response: problem('payload_too_large', 'El cuerpo es demasiado grande.', 413, undefined, options.origin),
    };
  }

  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > options.maxBytes) {
    return {
      ok: false,
      response: problem('payload_too_large', 'El cuerpo es demasiado grande.', 413, undefined, options.origin),
    };
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return {
      ok: false,
      response: problem('invalid_json', 'El cuerpo no es JSON válido.', 400, undefined, options.origin),
    };
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      response: problem(
        'invalid_request',
        'La solicitud no es válida.',
        400,
        {
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        },
        options.origin,
      ),
    };
  }

  return { ok: true, data: parsed.data };
}

export function queryIssues(error: { issues: readonly { path: PropertyKey[]; message: string }[] }) {
  return error.issues.map((issue) => ({
    path: issue.path.map(String).join('.'),
    message: issue.message,
  }));
}
