import { describe, expect, it } from 'vitest';
import {
  createPlayLimitState,
  formatRemainingMs,
  normalizePlayLimitMinutes,
  parsePlayLimitState,
  syncPlayLimitState,
  tickPlayLimit,
} from './playLimitState';

describe('límite de tiempo de juego', () => {
  it('normaliza minutos válidos y rechaza valores inválidos', () => {
    expect(normalizePlayLimitMinutes(null)).toBeNull();
    expect(normalizePlayLimitMinutes(undefined)).toBeNull();
    expect(normalizePlayLimitMinutes(Number.NaN)).toBeNull();
    expect(normalizePlayLimitMinutes(5)).toBe(5);
    expect(normalizePlayLimitMinutes(10.4)).toBe(10);
    expect(normalizePlayLimitMinutes(0)).toBe(1);
    expect(normalizePlayLimitMinutes(-7)).toBe(1);
    expect(normalizePlayLimitMinutes(9999)).toBe(240);
  });

  it('crea el estado con el límite completo y lo descuenta hasta bloquear', () => {
    const start = createPlayLimitState(5, 1000);
    expect(start).toEqual({
      limitMinutes: 5,
      remainingMs: 300_000,
      locked: false,
      updatedAt: 1000,
    });
    const mid = tickPlayLimit(start, 120_000, 2000);
    expect(mid.remainingMs).toBe(180_000);
    expect(mid.locked).toBe(false);
    const locked = tickPlayLimit(mid, 180_000, 3000);
    expect(locked.remainingMs).toBe(0);
    expect(locked.locked).toBe(true);
    const extra = tickPlayLimit(locked, 50_000, 4000);
    expect(extra).toBe(locked);
    expect(tickPlayLimit(start, 0).remainingMs).toBe(300_000);
  });

  it('reinicia solo cuando cambia el límite configurado', () => {
    const state = tickPlayLimit(createPlayLimitState(10, 1000), 240_000, 2000);
    expect(syncPlayLimitState(state, 10)).toBe(state);
    expect(syncPlayLimitState(state, 30)).toMatchObject({
      limitMinutes: 30,
      remainingMs: 1_800_000,
      locked: false,
    });
    expect(syncPlayLimitState(state, null)).toBeNull();
  });

  it('sanea el estado almacenado y formatea el tiempo restante', () => {
    expect(
      parsePlayLimitState(
        JSON.stringify({ limitMinutes: 5, remainingMs: 999_999, locked: false, updatedAt: 10 }),
      ),
    ).toMatchObject({ limitMinutes: 5, remainingMs: 300_000, locked: false });
    expect(parsePlayLimitState(JSON.stringify({ limitMinutes: 5, remainingMs: 0 }))?.locked).toBe(
      true,
    );
    expect(parsePlayLimitState('no-es-json')).toBeNull();
    expect(parsePlayLimitState(null)).toBeNull();
    expect(formatRemainingMs(0)).toBe('0:00');
    expect(formatRemainingMs(59_100)).toBe('1:00');
    expect(formatRemainingMs(59_000)).toBe('0:59');
    expect(formatRemainingMs(600_000)).toBe('10:00');
  });
});
