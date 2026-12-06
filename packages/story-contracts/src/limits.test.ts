import { describe, expect, it } from 'vitest';
import {
  evaluateStoryQuota,
  localDateKey,
  localWeekKey,
  nextLocalMidnight,
  nextLocalWeekStart,
} from './limits';

const TZ = 'America/Mexico_City';
const at = (month: number, day: number, hour: number, minute = 0) =>
  Date.UTC(2026, month - 1, day, hour, minute);

describe('calendario local de la cuota de cuentos', () => {
  it('usa la fecha local de Ciudad de México', () => {
    expect(localDateKey(Date.UTC(2026, 11, 5, 12), TZ)).toBe('2026-12-05');
    expect(localDateKey(Date.UTC(2026, 11, 6, 5, 30), TZ)).toBe('2026-12-05');
    expect(localDateKey(Date.UTC(2026, 11, 6, 6, 30), TZ)).toBe('2026-12-06');
    expect(localWeekKey(Date.UTC(2026, 11, 5, 12), TZ)).toBe('2026-11-30');
  });

  it('calcula el siguiente inicio de día y de semana', () => {
    expect(nextLocalMidnight(Date.UTC(2026, 11, 5, 12), TZ)).toBe(Date.UTC(2026, 11, 6, 6));
    expect(nextLocalMidnight(Date.UTC(2026, 11, 6, 5, 59), TZ)).toBe(Date.UTC(2026, 11, 6, 6));
    expect(nextLocalWeekStart(Date.UTC(2026, 11, 5, 12), TZ)).toBe(Date.UTC(2026, 11, 7, 6));
    expect(nextLocalWeekStart(Date.UTC(2026, 11, 6, 23), TZ)).toBe(Date.UTC(2026, 11, 7, 6));
  });
});

describe('cuota de un cuento por día y cinco por semana', () => {
  it('permite crear cuando no hay cuentos', () => {
    const decision = evaluateStoryQuota([], at(12, 5, 18), { timeZone: TZ });
    expect(decision.allowed).toBe(true);
    expect(decision.reason).toBe('ok');
    expect(decision.nextAvailableAt).toBeNull();
  });

  it('bloquea el segundo cuento del día y da la hora de reinicio', () => {
    const decision = evaluateStoryQuota([at(12, 5, 18)], at(12, 5, 20), { timeZone: TZ });
    expect(decision.allowed).toBe(false);
    expect(decision.reason).toBe('daily');
    expect(decision.today).toBe(1);
    expect(decision.week).toBe(1);
    expect(decision.nextAvailableAt).toBe(at(12, 6, 6));
  });

  it('bloquea el sexto cuento de la semana aunque no haya cuento hoy', () => {
    const events = [at(12, 1, 3), at(12, 2, 3), at(12, 3, 3), at(12, 4, 3), at(12, 5, 3)];
    const decision = evaluateStoryQuota(events, at(12, 5, 18), { timeZone: TZ });
    expect(decision.allowed).toBe(false);
    expect(decision.reason).toBe('weekly');
    expect(decision.week).toBe(5);
    expect(decision.nextAvailableAt).toBe(at(12, 7, 6));
  });

  it('permite el quinto cuento de la semana si hoy no se ha creado uno', () => {
    const events = [at(12, 1, 3), at(12, 2, 3), at(12, 3, 3), at(12, 4, 3)];
    const decision = evaluateStoryQuota(events, at(12, 5, 18), { timeZone: TZ });
    expect(decision.allowed).toBe(true);
    expect(decision.today).toBe(0);
    expect(decision.week).toBe(4);
  });

  it('ignora cuentos de la semana anterior y fechas futuras', () => {
    const decision = evaluateStoryQuota([at(11, 29, 3), at(12, 6, 3)], at(12, 5, 18), {
      timeZone: TZ,
    });
    expect(decision.allowed).toBe(true);
    expect(decision.today).toBe(0);
    expect(decision.week).toBe(0);
  });
});
