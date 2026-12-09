import type { RecentAttempt, SkillProgress, SkillStatus } from '@aventura/shared-types';
import { MAX_DIFFICULTY } from '@aventura/shared-types';

const DAY_MS = 86_400_000;

export function clampDifficulty(value: number): number {
  return Math.max(1, Math.min(MAX_DIFFICULTY, Math.round(value)));
}

/**
 * Motor determinista: sube la dificultad tras dos aciertos sin pistas,
 * la mantiene si hay pistas y la baja tras dos errores o uso excesivo de pistas.
 */
export function nextDifficulty(current: number, recent: RecentAttempt[]): number {
  const last = recent.slice(-2);
  if (last.length < 2) return clampDifficulty(current);

  const bothWrong = last.every((attempt) => !attempt.correct);
  const hintHeavy = last.reduce((sum, attempt) => sum + attempt.hintsUsed, 0) >= 2;
  if (bothWrong || hintHeavy) return clampDifficulty(current - 1);

  const bothCleanCorrect = last.every((attempt) => attempt.correct && attempt.hintsUsed === 0);
  if (bothCleanCorrect) return clampDifficulty(current + 1);

  return clampDifficulty(current);
}

export function dayKey(timestamp: number): string {
  const date = new Date(timestamp);
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * Cinco estados (PRD 3.0 §4.3). La variedad de actividades y los días
 * distintos evitan que repetir la misma pregunta cuente como dominio.
 */
export function classifyProgress(
  recent: RecentAttempt[],
  sessionDates: string[],
  now: number,
): { status: SkillStatus; masteryScore: number; nextReviewAt: number | null } {
  if (recent.length === 0) {
    return { status: 'no-explorada', masteryScore: 0, nextReviewAt: null };
  }

  const lastFive = recent.slice(-5);
  const precision = lastFive.filter((attempt) => attempt.correct).length / lastFive.length;
  const distinctDays = new Set(sessionDates).size;
  const distinctActivities = new Set(
    lastFive.map((attempt) => attempt.activityId).filter((id): id is string => Boolean(id)),
  ).size;
  const masteryScore = Math.round(precision * 100) / 100;

  if (recent.length < 3) {
    return { status: 'introducida', masteryScore, nextReviewAt: now + DAY_MS };
  }

  const dominant =
    lastFive.length >= 5 &&
    precision >= 0.8 &&
    distinctDays >= 2 &&
    distinctActivities >= 2;
  if (dominant) {
    return { status: 'dominada', masteryScore, nextReviewAt: now + 3 * DAY_MS };
  }

  const consolidating = lastFive.length >= 4 && precision >= 0.7 && distinctActivities >= 2;
  if (consolidating) {
    return { status: 'consolidacion', masteryScore, nextReviewAt: now + 2 * DAY_MS };
  }

  return { status: 'practica', masteryScore, nextReviewAt: now + DAY_MS };
}

export function starsForAnswer(correct: boolean, hintsUsed: number): number {
  if (!correct) return 1;
  return hintsUsed === 0 ? 2 : 1;
}

export interface ProgressUpdate {
  playerId: string;
  skillId: string;
  correct: boolean;
  hintsUsed: number;
  difficulty: number;
  activityId?: string;
  at: number;
}

export function createInitialSkillProgress(playerId: string, skillId: string): SkillProgress {
  return {
    id: `${playerId}:${skillId}`,
    playerId,
    skillId,
    status: 'no-explorada',
    difficulty: 1,
    masteryScore: 0,
    attempts: 0,
    correct: 0,
    hints: 0,
    streak: 0,
    lastPracticedAt: null,
    nextReviewAt: null,
    sessionDates: [],
    recentAttempts: [],
  };
}

export function updateSkillProgress(
  previous: SkillProgress | undefined,
  update: ProgressUpdate,
): SkillProgress {
  const base = previous ?? createInitialSkillProgress(update.playerId, update.skillId);
  const attempt: RecentAttempt = {
    correct: update.correct,
    hintsUsed: update.hintsUsed,
    difficulty: update.difficulty,
    at: update.at,
    ...(update.activityId ? { activityId: update.activityId } : {}),
  };
  const recentAttempts = [...(base.recentAttempts ?? []), attempt].slice(-10);
  const sessionDates = Array.from(new Set([...(base.sessionDates ?? []), dayKey(update.at)])).slice(
    -90,
  );
  const classification = classifyProgress(recentAttempts, sessionDates, update.at);

  return {
    ...base,
    difficulty: nextDifficulty(base.difficulty, recentAttempts),
    status: classification.status,
    masteryScore: classification.masteryScore,
    attempts: base.attempts + 1,
    correct: base.correct + (update.correct ? 1 : 0),
    hints: base.hints + update.hintsUsed,
    streak: update.correct ? base.streak + 1 : 0,
    lastPracticedAt: update.at,
    nextReviewAt: classification.nextReviewAt,
    sessionDates,
    recentAttempts,
  };
}

export function suggestedDifficulty(progress: SkillProgress | undefined): number {
  return clampDifficulty(progress?.difficulty ?? 1);
}

export function isDueForReview(progress: SkillProgress | undefined, now: number): boolean {
  if (!progress || progress.status === 'no-explorada') return false;
  return progress.nextReviewAt !== null && progress.nextReviewAt <= now;
}

export function starsForSession(correctAnswers: number, total: number): number {
  return correctAnswers + total;
}

export { DAY_MS };
