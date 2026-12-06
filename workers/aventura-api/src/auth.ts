import { sha256Hex } from '@aventura/story-contracts';
import { problem } from './http';
import type { Env } from './types';

export interface DeviceAuth {
  familyId: string;
  deviceId: string;
}

export type AuthResult =
  | { ok: true; auth: DeviceAuth }
  | { ok: false; response: Response };

export function createDeviceToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function hashDeviceToken(token: string): Promise<string> {
  return sha256Hex(token);
}

export async function authenticate(
  request: Request,
  env: Env,
  origin: string | null,
): Promise<AuthResult> {
  if (!env.DB) {
    return {
      ok: false,
      response: problem(
        'storage_not_configured',
        'La sincronización familiar todavía no está configurada.',
        503,
        undefined,
        origin,
      ),
    };
  }

  const header = request.headers.get('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    return {
      ok: false,
      response: problem(
        'unauthorized',
        'Falta el token del dispositivo.',
        401,
        undefined,
        origin,
      ),
    };
  }

  const row = await env.DB.prepare(
    `SELECT d.family_id AS familyId, d.device_id AS deviceId
       FROM family_devices d
       JOIN families f ON f.id = d.family_id
      WHERE d.token_hash = ? AND d.revoked_at IS NULL AND f.revoked_at IS NULL`,
  )
    .bind(await hashDeviceToken(token))
    .first<{ familyId: string; deviceId: string }>();

  if (!row) {
    return {
      ok: false,
      response: problem(
        'unauthorized',
        'El enlace de este dispositivo ya no es válido.',
        401,
        undefined,
        origin,
      ),
    };
  }

  const now = Date.now();
  await env.DB.prepare(
    `UPDATE family_devices SET last_seen_at = ?
      WHERE family_id = ? AND device_id = ?`,
  )
    .bind(now, row.familyId, row.deviceId)
    .run();

  return { ok: true, auth: { familyId: row.familyId, deviceId: row.deviceId } };
}
