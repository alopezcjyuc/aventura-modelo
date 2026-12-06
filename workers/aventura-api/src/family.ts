import {
  FamilyCreateRequestSchema,
  FamilyLinkRequestSchema,
  FamilyRotateRequestSchema,
} from '@aventura/story-contracts';
import { authenticate, createDeviceToken, hashDeviceToken } from './auth';
import { json, problem, readJson } from './http';
import type { Env } from './types';

const SMALL_LIMIT = 10_000;

function newFamilyId(): string {
  return `family-${crypto.randomUUID()}`;
}

function newDeviceId(): string {
  return `device-${crypto.randomUUID()}`;
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Error && /UNIQUE constraint failed/i.test(error.message);
}

export async function handleFamilyCreate(
  request: Request,
  env: Env,
  origin: string | null,
): Promise<Response> {
  const parsed = await readJson(request, FamilyCreateRequestSchema, {
    maxBytes: SMALL_LIMIT,
    origin,
  });
  if (!parsed.ok) return parsed.response;
  if (!env.DB) {
    return problem(
      'storage_not_configured',
      'La sincronización familiar todavía no está configurada.',
      503,
      undefined,
      origin,
    );
  }

  const deviceId = parsed.data.deviceId ?? newDeviceId();
  const deviceToken = createDeviceToken();
  const familyId = newFamilyId();
  const now = Date.now();

  try {
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO families (id, code_hash, created_at, updated_at)
         VALUES (?, ?, ?, ?)`,
      ).bind(familyId, parsed.data.codeHash, now, now),
      env.DB.prepare(
        `INSERT INTO family_devices (family_id, device_id, token_hash, created_at, last_seen_at)
         VALUES (?, ?, ?, ?, ?)`,
      ).bind(familyId, deviceId, await hashDeviceToken(deviceToken), now, now),
    ]);
  } catch (error) {
    if (isUniqueViolation(error)) {
      return problem(
        'code_taken',
        'Ese código familiar ya existe. Genera otro.',
        409,
        undefined,
        origin,
      );
    }
    throw error;
  }

  return json({ familyId, deviceId, deviceToken }, { origin });
}

export async function handleFamilyLink(
  request: Request,
  env: Env,
  origin: string | null,
): Promise<Response> {
  const parsed = await readJson(request, FamilyLinkRequestSchema, {
    maxBytes: SMALL_LIMIT,
    origin,
  });
  if (!parsed.ok) return parsed.response;
  if (!env.DB) {
    return problem(
      'storage_not_configured',
      'La sincronización familiar todavía no está configurada.',
      503,
      undefined,
      origin,
    );
  }

  const family = await env.DB.prepare(
    `SELECT id FROM families WHERE code_hash = ? AND revoked_at IS NULL`,
  )
    .bind(parsed.data.codeHash)
    .first<{ id: string }>();

  if (!family) {
    return problem(
      'family_not_found',
      'No encontramos una familia con ese código. Revísalo e inténtalo de nuevo.',
      404,
      undefined,
      origin,
    );
  }

  const deviceToken = createDeviceToken();
  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO family_devices (family_id, device_id, token_hash, created_at, last_seen_at, revoked_at)
     VALUES (?, ?, ?, ?, ?, NULL)
     ON CONFLICT(family_id, device_id) DO UPDATE SET
       token_hash = excluded.token_hash,
       last_seen_at = excluded.last_seen_at,
       revoked_at = NULL`,
  )
    .bind(
      family.id,
      parsed.data.deviceId,
      await hashDeviceToken(deviceToken),
      now,
      now,
    )
    .run();

  return json(
    { familyId: family.id, deviceId: parsed.data.deviceId, deviceToken },
    { origin },
  );
}

export async function handleFamilyRotate(
  request: Request,
  env: Env,
  origin: string | null,
): Promise<Response> {
  const auth = await authenticate(request, env, origin);
  if (!auth.ok) return auth.response;

  const parsed = await readJson(request, FamilyRotateRequestSchema, {
    maxBytes: SMALL_LIMIT,
    origin,
  });
  if (!parsed.ok) return parsed.response;

  const rotatedAt = Date.now();
  try {
    await env.DB!.prepare(
      `UPDATE families SET code_hash = ?, updated_at = ? WHERE id = ?`,
    )
      .bind(parsed.data.codeHash, rotatedAt, auth.auth.familyId)
      .run();
  } catch (error) {
    if (isUniqueViolation(error)) {
      return problem(
        'code_taken',
        'Ese código familiar ya existe. Genera otro.',
        409,
        undefined,
        origin,
      );
    }
    throw error;
  }

  return json({ rotatedAt }, { origin });
}

export async function handleFamilyLeave(
  request: Request,
  env: Env,
  origin: string | null,
): Promise<Response> {
  const auth = await authenticate(request, env, origin);
  if (!auth.ok) return auth.response;

  const releasedAt = Date.now();
  await env.DB!.prepare(
    `UPDATE family_devices SET revoked_at = ?
      WHERE family_id = ? AND device_id = ?`,
  )
    .bind(releasedAt, auth.auth.familyId, auth.auth.deviceId)
    .run();

  return json({ releasedAt }, { origin });
}
