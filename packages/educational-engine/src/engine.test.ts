import { describe, expect, it } from 'vitest';
import {
  classifyProgress,
  nextDifficulty,
  starsForAnswer,
  updateSkillProgress,
  isDueForReview,
  DAY_MS,
} from './index';
import type { RecentAttempt } from '@aventura/shared-types';

const at = new Date('2026-05-10T12:00:00').getTime();

function attempt(
  correct: boolean,
  hintsUsed = 0,
  dayOffset = 0,
  activityId?: string,
): RecentAttempt {
  return {
    correct,
    hintsUsed,
    difficulty: 1,
    at: at + dayOffset * DAY_MS,
    ...(activityId ? { activityId } : {}),
  };
}

describe('nextDifficulty', () => {
  it('sube tras dos aciertos sin pistas', () => {
    expect(nextDifficulty(1, [attempt(true), attempt(true)])).toBe(2);
  });

  it('no sube con pistas', () => {
    expect(nextDifficulty(2, [attempt(true, 1), attempt(true, 0)])).toBe(2);
  });

  it('baja tras dos errores', () => {
    expect(nextDifficulty(3, [attempt(false), attempt(false)])).toBe(2);
  });

  it('baja con uso excesivo de pistas', () => {
    expect(nextDifficulty(3, [attempt(true, 1), attempt(true, 1)])).toBe(2);
  });

  it('respeta los límites 1 y 4', () => {
    expect(nextDifficulty(1, [attempt(false), attempt(false)])).toBe(1);
    expect(nextDifficulty(4, [attempt(true), attempt(true)])).toBe(4);
  });
});

describe('classifyProgress', () => {
  it('sin intentos queda sin explorar', () => {
    expect(classifyProgress([], [], at)).toEqual({
      status: 'no-explorada',
      masteryScore: 0,
      nextReviewAt: null,
    });
  });

  it('con pocos intentos queda introducida', () => {
    const result = classifyProgress([attempt(true, 0, 0, 'a')], ['2026-05-10'], at);
    expect(result.status).toBe('introducida');
    expect(result.nextReviewAt).toBe(at + DAY_MS);
  });

  it('domina con 80% de precisión, dos días y dos actividades', () => {
    const recent = [
      attempt(true, 0, 0, 'a'),
      attempt(true, 0, 0, 'b'),
      attempt(true, 0, 0, 'a'),
      attempt(true, 0, 1, 'b'),
      attempt(false, 0, 1, 'a'),
    ];
    const result = classifyProgress(recent, ['2026-05-09', '2026-05-10'], at);
    expect(result.status).toBe('dominada');
    expect(result.masteryScore).toBe(0.8);
    expect(result.nextReviewAt).toBe(at + 3 * DAY_MS);
  });

  it('no domina con evidencia de un solo día', () => {
    const recent = [
      attempt(true, 0, 0, 'a'),
      attempt(true, 0, 0, 'b'),
      attempt(true, 0, 0, 'a'),
      attempt(true, 0, 0, 'b'),
      attempt(true, 0, 0, 'a'),
    ];
    const result = classifyProgress(recent, ['2026-05-10'], at);
    expect(result.status).toBe('consolidacion');
    expect(result.nextReviewAt).toBe(at + 2 * DAY_MS);
  });

  it('no domina repitiendo la misma actividad', () => {
    const recent = [
      attempt(true, 0, 0, 'a'),
      attempt(true, 0, 0, 'a'),
      attempt(true, 0, 1, 'a'),
      attempt(true, 0, 1, 'a'),
      attempt(true, 0, 1, 'a'),
    ];
    const result = classifyProgress(recent, ['2026-05-09', '2026-05-10'], at);
    expect(result.status).toBe('practica');
  });

  it('no domina con precisión menor a 80%', () => {
    const recent = [
      attempt(true, 0, 0, 'a'),
      attempt(true, 0, 0, 'b'),
      attempt(true, 0, 1, 'a'),
      attempt(false, 0, 1, 'b'),
      attempt(false, 0, 1, 'a'),
    ];
    const result = classifyProgress(recent, ['2026-05-09', '2026-05-10'], at);
    expect(result.status).toBe('practica');
  });

  it('consolida con variedad de actividades y 70% de precisión', () => {
    const recent = [
      attempt(true, 0, 0, 'a'),
      attempt(true, 0, 0, 'b'),
      attempt(false, 0, 0, 'a'),
      attempt(true, 0, 0, 'b'),
    ];
    const result = classifyProgress(recent, ['2026-05-10'], at);
    expect(result.status).toBe('consolidacion');
  });
});

describe('starsForAnswer', () => {
  it('da dos estrellas por acierto sin pistas', () => {
    expect(starsForAnswer(true, 0)).toBe(2);
  });

  it('da una estrella por acierto con pistas o error', () => {
    expect(starsForAnswer(true, 2)).toBe(1);
    expect(starsForAnswer(false, 0)).toBe(1);
  });
});

describe('updateSkillProgress', () => {
  it('acumula intentos y programa repaso', () => {
    const first = updateSkillProgress(undefined, {
      playerId: 'p1',
      skillId: 'lec-letras',
      correct: true,
      hintsUsed: 0,
      difficulty: 1,
      activityId: 'lectura-vocales',
      at,
    });

    expect(first.id).toBe('p1:lec-letras');
    expect(first.attempts).toBe(1);
    expect(first.correct).toBe(1);
    expect(first.streak).toBe(1);
    expect(first.status).toBe('introducida');
    expect(first.sessionDates).toEqual(['2026-05-10']);
    expect(first.recentAttempts[0].activityId).toBe('lectura-vocales');

    const second = updateSkillProgress(first, {
      playerId: 'p1',
      skillId: 'lec-letras',
      correct: true,
      hintsUsed: 0,
      difficulty: 1,
      activityId: 'lectura-sonidos',
      at: at + DAY_MS,
    });

    expect(second.attempts).toBe(2);
    expect(second.difficulty).toBe(2);
    expect(second.sessionDates).toEqual(['2026-05-10', '2026-05-11']);
    expect(isDueForReview(second, at + 2 * DAY_MS)).toBe(true);
  });
});
