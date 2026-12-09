import {
  ActivityAttemptSchema,
  PlayerInventorySchema,
  PlayerMissionSchema,
  PlayerProfileSchema,
  SkillProgressSchema,
  type SkillProgress,
} from '@aventura/shared-types';
import {
  FamilyCreateResponseSchema,
  FamilyLeaveResponseSchema,
  FamilyLinkResponseSchema,
  FamilyRotateResponseSchema,
  StoryRecordSchema,
  SyncPullResponseSchema,
  SyncPushResponseSchema,
  familyCodeHash,
  generateFamilyCode,
  isFamilyCode,
  normalizeFamilyCode,
  type SyncEntity,
  type SyncRecord,
} from '@aventura/story-contracts';
import {
  enqueueSyncRecord,
  getDb,
  newId,
  normalizeSkillProgress,
  type AventuraDB,
  type LocalSyncState,
} from './db';

const PUSH_BATCH = 200;
const PULL_LIMIT = 500;
const PULL_PAGES = 50;
const PBKDF2_ITERATIONS = 120_000;

// Se puede sobreescribir con VITE_AVENTURA_API_URL al compilar.
const DEFAULT_API_URL = 'https://aventura-api.lopezapp.workers.dev';

export type SyncErrorCode =
  | 'unlinked'
  | 'network'
  | 'unauthorized'
  | 'invalid'
  | 'server'
  | 'decrypt';

export class SyncError extends Error {
  readonly code: SyncErrorCode;

  constructor(code: SyncErrorCode, message: string) {
    super(message);
    this.name = 'SyncError';
    this.code = code;
  }
}

export interface SyncStatus {
  linked: boolean;
  familyId: string | null;
  code: string | null;
  deviceId: string;
  lastPulledAt: number;
  lastPullCheckAt: number;
  lastPushedAt: number;
  pending: number;
}

export interface SyncResult {
  pushed: number;
  pulled: number;
  at: number;
}

function apiBase(): string {
  const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env;
  return (env?.VITE_AVENTURA_API_URL ?? DEFAULT_API_URL).replace(/\/+$/, '');
}

async function getSyncState(): Promise<LocalSyncState> {
  const db = getDb();
  const existing = await db.syncState.get('family');
  if (existing) return { ...existing, lastPullCheckAt: existing.lastPullCheckAt ?? 0 };
  const state: LocalSyncState = {
    id: 'family',
    familyId: null,
    deviceId: newId(),
    deviceToken: null,
    code: null,
    codeHash: null,
    lastPulledAt: 0,
    lastPullCheckAt: 0,
    lastPushedAt: 0,
  };
  await db.syncState.put(state);
  return state;
}

async function saveState(patch: Partial<LocalSyncState>): Promise<LocalSyncState> {
  const db = getDb();
  const current = await getSyncState();
  const next = { ...current, ...patch };
  await db.syncState.put(next);
  return next;
}

export async function getSyncStatus(): Promise<SyncStatus> {
  const state = await getSyncState();
  const pending = await getDb().syncQueue.count();
  return {
    linked: Boolean(state.familyId && state.deviceToken && state.code),
    familyId: state.familyId,
    code: state.code,
    deviceId: state.deviceId,
    lastPulledAt: state.lastPulledAt,
    lastPullCheckAt: state.lastPullCheckAt ?? 0,
    lastPushedAt: state.lastPushedAt,
    pending,
  };
}

// ---------- Cifrado ----------

const keyCache = new Map<string, CryptoKey>();

async function deriveFamilyKey(code: string): Promise<CryptoKey> {
  const normalized = normalizeFamilyCode(code);
  const cached = keyCache.get(normalized);
  if (cached) return cached;

  const encoder = new TextEncoder();
  const material = await crypto.subtle.importKey(
    'raw',
    encoder.encode(normalized),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  const key = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: encoder.encode('aventura-family-v1'),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
  keyCache.set(normalized, key);
  return key;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

export async function encryptRecord(key: CryptoKey, value: unknown): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(JSON.stringify(value));
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain),
  );
  const combined = new Uint8Array(iv.length + cipher.length);
  combined.set(iv, 0);
  combined.set(cipher, iv.length);
  return bytesToBase64(combined);
}

export async function decryptRecord<T>(key: CryptoKey, ciphertext: string): Promise<T> {
  const combined = base64ToBytes(ciphertext);
  const iv = combined.subarray(0, 12);
  const cipher = combined.subarray(12);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    cipher as BufferSource,
  );
  return JSON.parse(new TextDecoder().decode(plain)) as T;
}

// ---------- HTTP ----------

async function parseError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: { message?: string } };
    return body.error?.message ?? 'No se pudo completar la sincronización.';
  } catch {
    return 'No se pudo completar la sincronización.';
  }
}

async function apiFetch(
  path: string,
  init: RequestInit,
  token?: string | null,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  let response: Response;
  try {
    response = await fetch(`${apiBase()}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init.headers ?? {}),
      },
      signal: controller.signal,
    });
  } catch {
    throw new SyncError(
      'network',
      'No hay conexión con el servidor de sincronización. Se reintentará después.',
    );
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 401) {
    throw new SyncError(
      'unauthorized',
      'El enlace de este dispositivo ya no es válido. Vuelve a enlazarlo.',
    );
  }
  if (response.status === 503) {
    throw new SyncError(
      'server',
      'La sincronización todavía no está disponible en el servidor.',
    );
  }
  if (!response.ok) {
    throw new SyncError('server', await parseError(response));
  }
  return response;
}

async function readJson<T>(response: Response, schema: { parse: (value: unknown) => T }): Promise<T> {
  const raw = (await response.json()) as unknown;
  try {
    return schema.parse(raw);
  } catch {
    throw new SyncError('server', 'El servidor devolvió una respuesta inesperada.');
  }
}

// ---------- Crear, enlazar y desvincular ----------

/**
 * Al enlazar un dispositivo que ya tenía progreso local, esos datos también
 * deben competir en la familia. Solo se encolan filas sin cambios pendientes.
 */
async function queueLocalSnapshot(): Promise<void> {
  const db = getDb();
  const now = Date.now();
  const [profiles, skills, attempts, missions, inventory, stories] = await Promise.all([
    db.profiles.toArray(),
    db.skillProgress.toArray(),
    db.attempts.toArray(),
    db.playerMissions.toArray(),
    db.playerInventory.toArray(),
    db.stories.toArray(),
  ]);

  for (const profile of profiles) {
    await enqueueSyncRecord(db, 'profiles', profile.id, profile.updatedAt ?? now);
  }
  for (const skill of skills) {
    await enqueueSyncRecord(db, 'skillProgress', skill.id, skill.lastPracticedAt ?? now);
  }
  for (const attempt of attempts) {
    await enqueueSyncRecord(db, 'attempts', String(attempt.id), attempt.completedAt);
  }
  for (const mission of missions) {
    await enqueueSyncRecord(db, 'playerMissions', mission.id, now);
  }
  for (const item of inventory) {
    await enqueueSyncRecord(db, 'playerInventory', item.id, now);
  }
  for (const story of stories) {
    await enqueueSyncRecord(db, 'stories', story.id, story.updatedAt ?? now);
  }
}

export async function createFamily(): Promise<{ code: string; familyId: string }> {
  const state = await getSyncState();
  const code = generateFamilyCode();
  const codeHash = await familyCodeHash(code);
  const response = await apiFetch('/v1/family/create', {
    method: 'POST',
    body: JSON.stringify({ codeHash, deviceId: state.deviceId }),
  });
  const data = await readJson(response, FamilyCreateResponseSchema);
  await saveState({
    familyId: data.familyId,
    deviceId: data.deviceId,
    deviceToken: data.deviceToken,
    code,
    codeHash,
    lastPulledAt: 0,
    lastPullCheckAt: 0,
    lastPushedAt: 0,
  });
  await queueLocalSnapshot();
  try {
    await syncNow();
  } catch {
    // La familia ya está creada; el primer envío puede esperar a la siguiente conexión.
  }
  return { code, familyId: data.familyId };
}

export async function linkFamily(input: string): Promise<{ familyId: string }> {
  const code = normalizeFamilyCode(input);
  if (!isFamilyCode(code)) {
    throw new SyncError(
      'invalid',
      'El código debe tener seis palabras y cuatro dígitos, por ejemplo: foca-luna-verde-sol-nube-paz-4821.',
    );
  }

  const state = await getSyncState();
  const codeHash = await familyCodeHash(code);
  const response = await apiFetch('/v1/family/link', {
    method: 'POST',
    body: JSON.stringify({ codeHash, deviceId: state.deviceId }),
  });
  const data = await readJson(response, FamilyLinkResponseSchema);
  await saveState({
    familyId: data.familyId,
    deviceId: data.deviceId,
    deviceToken: data.deviceToken,
    code,
    codeHash,
    lastPulledAt: 0,
    lastPullCheckAt: 0,
    lastPushedAt: 0,
  });
  await queueLocalSnapshot();
  await syncNow();
  return { familyId: data.familyId };
}

export async function unlinkDevice(): Promise<void> {
  const state = await getSyncState();
  if (state.familyId && state.deviceToken) {
    try {
      const response = await apiFetch(
        '/v1/family/leave',
        { method: 'POST', body: '{}' },
        state.deviceToken,
      );
      await readJson(response, FamilyLeaveResponseSchema);
    } catch (error) {
      // Aunque el servidor no responda, el dispositivo deja de usar la familia.
      if (error instanceof SyncError && error.code === 'unauthorized') {
        // El token ya no servía: igual limpiamos el estado local.
      } else if (error instanceof SyncError && error.code === 'network') {
        // Sin conexión: limpiamos igual; el servidor revocará al vencer el token.
      } else {
        throw error;
      }
    }
  }
  keyCache.clear();
  await saveState({
    familyId: null,
    deviceToken: null,
    code: null,
    codeHash: null,
    lastPulledAt: 0,
    lastPullCheckAt: 0,
    lastPushedAt: 0,
  });
}

// ---------- Sincronización ----------

interface TableRow {
  id?: string | number;
}

async function readRow(db: AventuraDB, entity: SyncEntity, recordId: string): Promise<unknown> {
  switch (entity) {
    case 'profiles':
      return db.profiles.get(recordId);
    case 'skillProgress':
      return db.skillProgress.get(recordId);
    case 'attempts': {
      const id = Number(recordId);
      return Number.isFinite(id) ? db.attempts.get(id) : undefined;
    }
    case 'playerMissions':
      return db.playerMissions.get(recordId);
    case 'playerInventory':
      return db.playerInventory.get(recordId);
    case 'stories':
      return db.stories.get(recordId);
  }
}

async function deleteRow(db: AventuraDB, entity: SyncEntity, recordId: string): Promise<void> {
  switch (entity) {
    case 'profiles':
      await db.profiles.delete(recordId);
      return;
    case 'skillProgress':
      await db.skillProgress.delete(recordId);
      return;
    case 'attempts': {
      const id = Number(recordId);
      if (Number.isFinite(id)) await db.attempts.delete(id);
      return;
    }
    case 'playerMissions':
      await db.playerMissions.delete(recordId);
      return;
    case 'playerInventory':
      await db.playerInventory.delete(recordId);
      return;
    case 'stories':
      await db.stories.delete(recordId);
      return;
  }
}

function intrinsicUpdatedAt(entity: SyncEntity, row: unknown): number | null {
  if (!row || typeof row !== 'object') return null;
  const value = row as Record<string, unknown>;
  if (entity === 'profiles' || entity === 'stories') {
    return typeof value.updatedAt === 'number' ? value.updatedAt : null;
  }
  if (entity === 'attempts') {
    return typeof value.completedAt === 'number' ? value.completedAt : null;
  }
  return null;
}

async function collectPendingRecords(
  db: AventuraDB,
  state: LocalSyncState,
  key: CryptoKey,
): Promise<{ entries: number[]; records: SyncRecord[] }> {
  const queue = await db.syncQueue.orderBy('at').limit(PUSH_BATCH).toArray();
  const entries: number[] = [];
  const records: SyncRecord[] = [];

  for (const item of queue) {
    const row = item.deleted ? undefined : await readRow(db, item.entity, item.recordId);
    const deleted = item.deleted || row === undefined;
    records.push({
      entity: item.entity,
      id: item.recordId,
      updatedAt: item.at,
      deleted,
      ciphertext: await encryptRecord(key, deleted ? null : row),
    });
    if (item.id !== undefined) entries.push(item.id);
  }

  return { entries, records };
}

async function pushPending(
  db: AventuraDB,
  state: LocalSyncState,
  key: CryptoKey,
): Promise<{ pushed: number; cursor: number }> {
  let pushed = 0;
  let cursor = state.lastPulledAt;

  for (let batch = 0; batch < 25; batch += 1) {
    const { entries, records } = await collectPendingRecords(db, state, key);
    if (records.length === 0) break;

    const response = await apiFetch(
      '/v1/sync/push',
      {
        method: 'POST',
        body: JSON.stringify({
          familyId: state.familyId,
          deviceId: state.deviceId,
          records,
        }),
      },
      state.deviceToken,
    );
    const data = await readJson(response, SyncPushResponseSchema);
    pushed += data.accepted;
    cursor = Math.max(cursor, data.serverTime);
    await db.syncQueue.bulkDelete(entries);
  }

  return { pushed, cursor };
}

async function putRow(entity: SyncEntity, value: unknown): Promise<void> {
  const db = getDb();
  switch (entity) {
    case 'profiles':
      await db.profiles.put(PlayerProfileSchema.parse(value));
      return;
    case 'skillProgress':
      await db.skillProgress.put(
        SkillProgressSchema.parse(normalizeSkillProgress(value as SkillProgress)),
      );
      return;
    case 'attempts':
      await db.attempts.put(ActivityAttemptSchema.parse(value));
      return;
    case 'playerMissions':
      await db.playerMissions.put(PlayerMissionSchema.parse(value));
      return;
    case 'playerInventory':
      await db.playerInventory.put(PlayerInventorySchema.parse(value));
      return;
    case 'stories':
      await db.stories.put(StoryRecordSchema.parse(value));
      return;
  }
}

async function applyRecord(
  db: AventuraDB,
  key: CryptoKey,
  record: SyncRecord,
): Promise<boolean> {
  const meta = await db.syncMeta.get([record.entity, record.id]);
  const local = await readRow(db, record.entity, record.id);
  const localAt = Math.max(
    meta?.updatedAt ?? 0,
    intrinsicUpdatedAt(record.entity, local) ?? 0,
  );

  if (record.updatedAt <= localAt) return false;

  if (record.deleted) {
    await deleteRow(db, record.entity, record.id);
    await db.syncMeta.put({
      entity: record.entity,
      recordId: record.id,
      updatedAt: record.updatedAt,
    });
    await db.syncQueue
      .where('[entity+recordId]')
      .equals([record.entity, record.id])
      .delete();
    return true;
  }

  let value: unknown;
  try {
    value = await decryptRecord(key, record.ciphertext);
  } catch {
    throw new SyncError(
      'decrypt',
      'No se pudieron leer los datos de la familia. Verifica que el código sea el actual.',
    );
  }

  await putRow(record.entity, value);
  await db.syncMeta.put({
    entity: record.entity,
    recordId: record.id,
    updatedAt: record.updatedAt,
  });
  await db.syncQueue
    .where('[entity+recordId]')
    .equals([record.entity, record.id])
    .delete();
  return true;
}

async function pullAll(
  db: AventuraDB,
  state: LocalSyncState,
  key: CryptoKey,
): Promise<{ pulled: number; cursor: number }> {
  let pulled = 0;
  let since = state.lastPulledAt;

  for (let page = 0; page < PULL_PAGES; page += 1) {
    const response = await apiFetch(
      `/v1/sync/pull?since=${since}&limit=${PULL_LIMIT}`,
      { method: 'GET' },
      state.deviceToken,
    );
    const data = await readJson(response, SyncPullResponseSchema);

    for (const record of data.records) {
      if (await applyRecord(db, key, record)) pulled += 1;
    }

    since = data.serverTime;
    await saveState({ lastPulledAt: since });
    if (!data.hasMore) break;
  }

  return { pulled, cursor: since };
}

export async function syncNow(): Promise<SyncResult> {
  const db = getDb();
  const state = await getSyncState();
  if (!state.familyId || !state.deviceToken || !state.code) {
    throw new SyncError('unlinked', 'Este dispositivo no está enlazado a una familia.');
  }

  const key = await deriveFamilyKey(state.code);
  const push = await pushPending(db, state, key);
  const pull = await pullAll(db, { ...state, lastPulledAt: Math.max(state.lastPulledAt, push.cursor) }, key);
  const at = Date.now();
  await saveState({ lastPushedAt: at, lastPullCheckAt: at });

  return { pushed: push.pushed, pulled: pull.pulled, at };
}

let lastAutoSync = 0;

/** Intento silencioso para arranques, vuelta a la app y reconexión. */
export async function autoSync(): Promise<void> {
  const state = await getSyncState();
  if (!state.familyId || !state.deviceToken || !state.code) return;
  if (Date.now() - lastAutoSync < 15_000) return;
  lastAutoSync = Date.now();
  try {
    await syncNow();
  } catch {
    // Sin red o token vencido: el panel parental muestra el estado cuando haga falta.
  }
}

/**
 * Genera un código nuevo, re-cifra todos los datos locales con la clave nueva,
 * los sube y recién entonces el servidor cambia el hash. Los demás dispositivos
 * deben volver a enlazarse con el código nuevo.
 */
export async function rotateFamily(): Promise<string> {
  const db = getDb();
  const state = await getSyncState();
  if (!state.familyId || !state.deviceToken) {
    throw new SyncError('unlinked', 'Este dispositivo no está enlazado a una familia.');
  }

  const code = generateFamilyCode();
  const key = await deriveFamilyKey(code);
  const now = Date.now();
  const rows: Array<{ entity: SyncEntity; id: string; value: unknown; at: number }> = [];

  const [profiles, skills, attempts, missions, inventory, stories] = await Promise.all([
    db.profiles.toArray(),
    db.skillProgress.toArray(),
    db.attempts.toArray(),
    db.playerMissions.toArray(),
    db.playerInventory.toArray(),
    db.stories.toArray(),
  ]);

  for (const profile of profiles) {
    rows.push({ entity: 'profiles', id: profile.id, value: profile, at: Math.max(now, profile.updatedAt) });
  }
  for (const skill of skills) {
    rows.push({
      entity: 'skillProgress',
      id: skill.id,
      value: skill,
      at: Math.max(now, skill.lastPracticedAt ?? 0),
    });
  }
  for (const attempt of attempts) {
    rows.push({
      entity: 'attempts',
      id: String(attempt.id),
      value: attempt,
      at: Math.max(now, attempt.completedAt),
    });
  }
  for (const mission of missions) {
    rows.push({ entity: 'playerMissions', id: mission.id, value: mission, at: now });
  }
  for (const item of inventory) {
    rows.push({ entity: 'playerInventory', id: item.id, value: item, at: now });
  }
  for (const story of stories) {
    rows.push({ entity: 'stories', id: story.id, value: story, at: Math.max(now, story.updatedAt) });
  }

  let cursor = state.lastPulledAt;
  for (let index = 0; index < rows.length; index += PUSH_BATCH) {
    const chunk = rows.slice(index, index + PUSH_BATCH);
    const records: SyncRecord[] = [];
    for (const row of chunk) {
      records.push({
        entity: row.entity,
        id: row.id,
        updatedAt: row.at,
        deleted: false,
        ciphertext: await encryptRecord(key, row.value),
      });
    }
    const response = await apiFetch(
      '/v1/sync/push',
      {
        method: 'POST',
        body: JSON.stringify({
          familyId: state.familyId,
          deviceId: state.deviceId,
          records,
        }),
      },
      state.deviceToken,
    );
    const data = await readJson(response, SyncPushResponseSchema);
    cursor = Math.max(cursor, data.serverTime);
  }

  const codeHash = await familyCodeHash(code);
  const response = await apiFetch(
    '/v1/family/rotate',
    { method: 'POST', body: JSON.stringify({ codeHash }) },
    state.deviceToken,
  );
  await readJson(response, FamilyRotateResponseSchema);

  await db.syncQueue.clear();
  await db.syncMeta.clear();
  await saveState({ code, codeHash, lastPulledAt: cursor });

  return code;
}
