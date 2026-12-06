import {
  SyncPullQuerySchema,
  SyncPushRequestSchema,
  type SyncRecord,
} from '@aventura/story-contracts';
import { authenticate } from './auth';
import { json, problem, queryIssues, readJson } from './http';
import type { Env } from './types';

const SYNC_LIMIT = 8_000_000;

interface SyncRow {
  entity: SyncRecord['entity'];
  record_id: string;
  updated_at: number;
  deleted: number;
  ciphertext: string;
  server_at: number;
}

export async function handleSyncPush(
  request: Request,
  env: Env,
  origin: string | null,
): Promise<Response> {
  const auth = await authenticate(request, env, origin);
  if (!auth.ok) return auth.response;

  const parsed = await readJson(request, SyncPushRequestSchema, {
    maxBytes: SYNC_LIMIT,
    origin,
  });
  if (!parsed.ok) return parsed.response;

  const body = parsed.data;
  if (body.familyId !== auth.auth.familyId || body.deviceId !== auth.auth.deviceId) {
    return problem(
      'family_mismatch',
      'El token no corresponde a esa familia o dispositivo.',
      403,
      undefined,
      origin,
    );
  }

  const count = body.records.length;
  const sequence = await env.DB!.prepare(
    `UPDATE families SET sync_seq = sync_seq + ?, updated_at = ?
      WHERE id = ?
      RETURNING sync_seq`,
  )
    .bind(count, Date.now(), auth.auth.familyId)
    .all<{ sync_seq: number }>();

  const seq = Number(sequence.results?.[0]?.sync_seq ?? count);
  const first = Math.max(1, seq - count + 1);
  const now = Date.now();

  const statements = body.records.map((record, index) =>
    env.DB!.prepare(
      `INSERT INTO sync_records
         (family_id, entity, record_id, device_id, updated_at, deleted, ciphertext, created_at, server_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(family_id, entity, record_id) DO UPDATE SET
         device_id = excluded.device_id,
         updated_at = excluded.updated_at,
         deleted = excluded.deleted,
         ciphertext = excluded.ciphertext,
         server_at = excluded.server_at
       WHERE excluded.updated_at >= sync_records.updated_at`,
    ).bind(
      auth.auth.familyId,
      record.entity,
      record.id,
      auth.auth.deviceId,
      record.updatedAt,
      record.deleted ? 1 : 0,
      record.ciphertext,
      now,
      first + index,
    ),
  );

  const results = await env.DB!.batch(statements);
  const accepted = results.reduce((sum, result) => sum + (result.meta?.changes ?? 0), 0);

  return json({ accepted, serverTime: first + count - 1 }, { origin });
}

export async function handleSyncPull(
  request: Request,
  env: Env,
  origin: string | null,
): Promise<Response> {
  const auth = await authenticate(request, env, origin);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const parsed = SyncPullQuerySchema.safeParse(Object.fromEntries(url.searchParams));
  if (!parsed.success) {
    return problem(
      'invalid_request',
      'Los parámetros de sincronización no son válidos.',
      400,
      { issues: queryIssues(parsed.error) },
      origin,
    );
  }

  const { since, limit } = parsed.data;
  const result = await env.DB!.prepare(
    `SELECT entity, record_id, updated_at, deleted, ciphertext, server_at
       FROM sync_records
      WHERE family_id = ? AND server_at > ?
      ORDER BY server_at ASC
      LIMIT ?`,
  )
    .bind(auth.auth.familyId, since, limit + 1)
    .all<SyncRow>();

  const rows = result.results ?? [];
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const records: SyncRecord[] = page.map((row) => ({
    entity: row.entity,
    id: row.record_id,
    updatedAt: Number(row.updated_at),
    deleted: Number(row.deleted) === 1,
    ciphertext: row.ciphertext,
  }));
  const serverTime = page.length > 0 ? Number(page[page.length - 1]!.server_at) : since;

  return json({ records, serverTime, hasMore }, { origin });
}
