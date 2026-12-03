import { describe, expect, it } from 'vitest';
import { ACTIVITIES } from './activities';
import { generateEvaluationQuestions, generateQuestions, mulberry32 } from './questions';
import type { Question } from '@aventura/shared-types';

function validateQuestion(question: Question): void {
  expect(question.instruction.length).toBeGreaterThan(0);
  expect(question.skillIds.length).toBeGreaterThan(0);
  expect(question.options.length).toBeGreaterThanOrEqual(2);
  const ids = question.options.map((option) => option.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids).toContain(question.correctOptionId);
  expect(question.difficulty).toBeGreaterThanOrEqual(1);
  expect(question.difficulty).toBeLessThanOrEqual(4);
}

describe('generador de preguntas', () => {
  it('genera preguntas válidas para todas las actividades y niveles', () => {
    for (const activity of ACTIVITIES) {
      for (let level = 1; level <= 4; level += 1) {
        const rng = mulberry32(level * 101 + activity.id.length);
        const questions = generateQuestions(activity, level, 6, rng);
        expect(questions).toHaveLength(6);
        for (const question of questions) validateQuestion(question);
        const ids = questions.map((question) => question.id);
        expect(new Set(ids).size).toBe(ids.length);
      }
    }
  });

  it('genera la evaluación inicial completa', () => {
    const questions = generateEvaluationQuestions(mulberry32(7));
    expect(questions).toHaveLength(8);
    for (const question of questions) validateQuestion(question);
    const kinds = new Set(questions.map((question) => question.kind));
    expect(kinds.size).toBeGreaterThanOrEqual(5);
  });

  it('incluye preguntas de las tres áreas en la evaluación', () => {
    const questions = generateEvaluationQuestions(mulberry32(11));
    expect(questions).toHaveLength(8);
    expect(
      questions.some((question) => question.skillIds.some((skill) => skill.startsWith('lec-'))),
    ).toBe(true);
    expect(
      questions.some((question) => question.skillIds.some((skill) => skill.startsWith('mat-'))),
    ).toBe(true);
    expect(
      questions.some((question) => question.skillIds.some((skill) => skill.startsWith('ing-'))),
    ).toBe(true);
  });
});
