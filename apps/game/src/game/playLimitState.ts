export const PLAY_LIMIT_STORAGE_KEY = 'aventura-modelo-play-limit';
export const PLAY_LIMIT_PRESETS = [5, 10, 30] as const;
export const MIN_PLAY_LIMIT_MINUTES = 1;
export const MAX_PLAY_LIMIT_MINUTES = 240;

export interface PlayLimitState {
  limitMinutes: number;
  remainingMs: number;
  locked: boolean;
  updatedAt: number;
}

export function normalizePlayLimitMinutes(value: number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return Math.min(MAX_PLAY_LIMIT_MINUTES, Math.max(MIN_PLAY_LIMIT_MINUTES, Math.round(value)));
}

export function createPlayLimitState(limitMinutes: number, now = Date.now()): PlayLimitState {
  const limit = normalizePlayLimitMinutes(limitMinutes) ?? MIN_PLAY_LIMIT_MINUTES;
  return {
    limitMinutes: limit,
    remainingMs: limit * 60_000,
    locked: false,
    updatedAt: now,
  };
}

export function tickPlayLimit(
  state: PlayLimitState,
  elapsedMs: number,
  now = Date.now(),
): PlayLimitState {
  if (state.locked || !Number.isFinite(elapsedMs) || elapsedMs <= 0) return state;
  const remainingMs = Math.max(0, state.remainingMs - elapsedMs);
  return {
    ...state,
    remainingMs,
    locked: remainingMs <= 0,
    updatedAt: now,
  };
}

export function syncPlayLimitState(
  state: PlayLimitState | null,
  limitMinutes: number | null | undefined,
  now = Date.now(),
): PlayLimitState | null {
  const limit = normalizePlayLimitMinutes(limitMinutes);
  if (limit === null) return null;
  if (!state || state.limitMinutes !== limit) return createPlayLimitState(limit, now);
  return state;
}

export function parsePlayLimitState(raw: string | null): PlayLimitState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PlayLimitState>;
    const limitMinutes = normalizePlayLimitMinutes(parsed.limitMinutes);
    if (limitMinutes === null || typeof parsed.remainingMs !== 'number') return null;
    if (!Number.isFinite(parsed.remainingMs)) return null;
    const maxMs = limitMinutes * 60_000;
    const remainingMs = Math.min(maxMs, Math.max(0, parsed.remainingMs));
    return {
      limitMinutes,
      remainingMs,
      locked: parsed.locked === true || remainingMs <= 0,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function readPlayLimitState(): PlayLimitState | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    return parsePlayLimitState(localStorage.getItem(PLAY_LIMIT_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function writePlayLimitState(state: PlayLimitState | null): void {
  if (typeof localStorage === 'undefined') return;
  try {
    if (state === null) localStorage.removeItem(PLAY_LIMIT_STORAGE_KEY);
    else localStorage.setItem(PLAY_LIMIT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Sin almacenamiento auxiliar el temporizador sigue funcionando en memoria.
  }
}

/** Reinicia el contador al límite completo y quita el bloqueo (o lo desactiva). */
export function resetPlayLimitState(
  limitMinutes: number | null | undefined,
  now = Date.now(),
): PlayLimitState | null {
  const limit = normalizePlayLimitMinutes(limitMinutes);
  if (limit === null) {
    writePlayLimitState(null);
    return null;
  }
  const state = createPlayLimitState(limit, now);
  writePlayLimitState(state);
  return state;
}

export function formatRemainingMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
