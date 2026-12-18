import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { ACTIVITIES, ACTIVITY_BY_ID, instructionAudioFor, STATION_ACTIVITIES } from './activities';
import {
  generateEvaluationQuestions,
  generateQuestions,
  mulberry32,
  questionSpeechLines,
} from './questions';
import type { Question, RouteDirection } from '@aventura/shared-types';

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

  it('expone todas las frases habladas con ids únicos y seguros', () => {
    const lines = questionSpeechLines();
    // 144 frases previas (base, LM-06, rimas y sílabas) + 25 de letras +
    // 42 de historias (14 secuencias por 3 posiciones) + 14 de mensajes +
    // 16 de escritura de mensajes + 16 de instrucciones espaciales de la Fase 8 +
    // 35 pistas del detective de sonidos + 37 del temario K2 de inglés.
    expect(lines).toHaveLength(329);
    const ids = lines.map((line) => line.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const line of lines) {
      expect(line.text.trim().length).toBeGreaterThan(0);
      expect(line.id).toMatch(/^pregunta-[a-z0-9-]+$/);
      expect(['es-MX', 'en-US']).toContain(line.lang);
    }
    const texts = lines.map((line) => line.text);
    expect(texts).toContain('Encuentra la letra A');
    expect(texts).toContain('¿Cuántos hay?');
    expect(texts).toContain('Find the color red.');
    expect(texts).toContain('How many cats do you see?');
    expect(texts).toContain('Find the ball.');
    expect(texts).toContain('Hello!');
    expect(texts).toContain('Good morning!');
    expect(texts).toContain('Goodbye!');
    expect(texts).toContain('Sit down!');
    expect(texts).toContain('Stand up!');
    expect(texts).toContain('Pick up!');
    expect(texts).toContain('Find number seven.');
    expect(texts).toContain('Tap the word for this number.');
    expect(texts).toContain('Find the picture for living room.');
    expect(texts).toContain('Find the picture for tape.');
    expect(texts).toContain('Find the picture for swim.');
    expect(texts).toContain('Find the picture for hear.');
    const englishLines = lines.filter((line) => line.lang === 'en-US');
    expect(englishLines.every((line) => /^pregunta-(color|animales|objetos|saludo|instruccion|numero|palabras)-/.test(line.id))).toBe(true);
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

  it('usa un audio distinto para elegir más o menos', () => {
    expect(
      instructionAudioFor({ kind: 'compare-groups', instruction: '¿Cuál grupo tiene más?' }),
    ).toBe('instruccion-mate-mas');
    expect(
      instructionAudioFor({ kind: 'compare-groups', instruction: '¿Cuál grupo tiene menos?' }),
    ).toBe('instruccion-mate-menos');
  });

  it('acompaña cada número en inglés con su numeral pequeño', () => {
    const activity = ACTIVITY_BY_ID['ingles-animales'];
    const questions = generateQuestions(activity, 2, 6, mulberry32(5));
    for (const question of questions) {
      for (const option of question.options) {
        expect(option.sublabel).toBe(option.id.replace('n-', ''));
      }
    }
  });

  it('los patrones dejan un hueco y ofrecen formas como opciones', () => {
    const activity = ACTIVITY_BY_ID['mate-patrones'];
    const questions = generateQuestions(activity, 3, 6, mulberry32(21));
    for (const question of questions) {
      expect(question.display.type).toBe('sequence');
      if (question.display.type !== 'sequence') continue;
      expect(question.display.items).toContain(null);
      for (const option of question.options) expect(option.shape).toBeDefined();
      expect(question.options.map((option) => option.id)).toContain(question.correctOptionId);
    }
  });

  it('el detective de patrones usa reglas AAB y ABC con huecos interiores', () => {
    const activity = ACTIVITY_BY_ID['mate-detective-patrones'];
    const unitOf = (sequence: string[]): string[] | null => {
      for (const size of [2, 3, 4]) {
        if (sequence.length < size * 2) continue;
        const unit = sequence.slice(0, size);
        if (sequence.every((shape, index) => shape === unit[index % size])) return unit;
      }
      return null;
    };
    for (let level = 1; level <= 4; level += 1) {
      const questions = generateQuestions(activity, level, 20, mulberry32(level * 97));
      for (const question of questions) {
        expect(question.display.type).toBe('sequence');
        if (question.display.type !== 'sequence') continue;
        expect(question.display.items.filter((item) => item === null)).toHaveLength(1);
        const correct = question.options.find((option) => option.id === question.correctOptionId);
        expect(correct?.shape).toBe(question.correctOptionId);
        const completed = question.display.items.map((item) => item ?? question.correctOptionId);
        expect(unitOf(completed), `nivel ${level}`).not.toBeNull();
        if (level >= 3) {
          const blank = question.display.items.indexOf(null);
          expect(blank).toBeGreaterThanOrEqual(2);
          expect(blank).toBeLessThanOrEqual(question.display.items.length - 2);
        }
      }
      const units = questions
        .map((question) => {
          if (question.display.type !== 'sequence') return null;
          const completed = question.display.items.map((item) => item ?? question.correctOptionId);
          return unitOf(completed);
        })
        .filter((unit): unit is string[] => unit !== null);
      if (level === 2) {
        expect(
          units.some((unit) => unit.length === 3 && unit[0] === unit[1] && unit[1] !== unit[2]),
        ).toBe(true);
      }
      if (level === 3) {
        expect(units.some((unit) => new Set(unit).size === 3)).toBe(true);
      }
    }
  });

  it('las figuras en construcción piden la pieza que falta de una figura armada', () => {
    const activity = ACTIVITY_BY_ID['mate-figuras-construccion'];
    for (const [level, pieceCount, optionCount] of [
      [1, 2, 3],
      [2, 3, 3],
      [3, 4, 4],
      [4, 5, 4],
    ] as const) {
      const questions = generateQuestions(activity, level, 24, mulberry32(level * 211));
      for (const question of questions) {
        expect(question.kind).toBe('find-shape');
        expect(instructionAudioFor(question)).toBeNull();
        expect(question.display.type).toBe('construction');
        if (question.display.type !== 'construction') continue;
        expect(question.display.pieces).toHaveLength(pieceCount);
        expect(question.display.missing).toBeGreaterThanOrEqual(0);
        expect(question.display.missing).toBeLessThan(pieceCount);
        expect(question.display.figure.length).toBeGreaterThan(0);
        expect(question.instruction).toContain(question.display.figure);
        expect(question.instruction).toContain('falta');
        const correct = question.options.find((option) => option.id === question.correctOptionId);
        expect(correct?.shape).toBe(question.display.pieces[question.display.missing].shape);
        expect(question.options).toHaveLength(optionCount);
        for (const option of question.options) {
          expect(option.shape).toBe(option.id);
          expect(option.label).toBeDefined();
        }
        for (const piece of question.display.pieces) {
          expect(Math.abs(piece.x)).toBeLessThanOrEqual(55);
          expect(piece.y).toBeGreaterThanOrEqual(-52);
          expect(piece.y).toBeLessThanOrEqual(48);
          expect(piece.half).toBeGreaterThan(0);
        }
      }
    }
    expect(
      instructionAudioFor({ kind: 'find-shape', instruction: 'Toca el círculo' }),
    ).toBe('instruccion-mate-figuras');
  });

  it('las sumas y restas muestran objetos concretos y respuesta numérica', () => {
    for (const id of ['mate-sumas', 'mate-restas']) {
      const activity = ACTIVITY_BY_ID[id];
      const questions = generateQuestions(activity, 2, 6, mulberry32(23));
      for (const question of questions) {
        expect(question.display.type).toBe('math');
        if (question.display.type !== 'math') continue;
        expect(question.display.left).toBeGreaterThan(0);
        expect(question.display.right).toBeGreaterThan(0);
        expect(question.correctOptionId).toMatch(/^n-\d+$/);
      }
    }
  });

  it('la clasificación muestra tres objetos de una categoría y uno distinto', () => {
    const activity = ACTIVITY_BY_ID['mate-clasificar'];
    const questions = generateQuestions(activity, 2, 6, mulberry32(29));
    for (const question of questions) {
      expect(question.display.type).toBe('emoji');
      expect(question.options).toHaveLength(4);
      const correct = question.options.find((option) => option.id === question.correctOptionId);
      expect(correct?.emoji).toBeDefined();
    }
  });

  it('la fábrica de clasificaciones reparte piezas en canastas por criterio', () => {
    const activity = ACTIVITY_BY_ID['mate-clasificar-fabrica'];
    const categoryItems: Record<string, string[]> = {
      Frutas: ['🍎', '🍌', '🍇', '🍓', '🍊'],
      Vehículos: ['🚗', '🚌', '🚲', '✈️', '🚂'],
      Animales: ['🐱', '🐶', '🐰', '🐟', '🐦'],
      Ropa: ['👕', '👖', '🧦', '🧢', '👗'],
      Útiles: ['✏️', '📚', '🎒', '🖍️', '📏'],
    };
    const expectedOptions = [2, 3, 3, 4];
    expect(
      instructionAudioFor({ kind: 'classify-odd', instruction: 'Toca el que no pertenece al grupo' }),
    ).toBe('instruccion-mate-clasificar');

    for (let level = 1; level <= 4; level += 1) {
      const questions = generateQuestions(activity, level, 24, mulberry32(830 + level));
      const criteria = new Set<string>();
      for (const question of questions) {
        expect(question.kind).toBe('classify-odd');
        expect(question.instruction).toBe('¿En qué canasta va?');
        expect(instructionAudioFor(question)).toBeNull();
        expect(question.speechEs).toMatch(
          /^¿En qué canasta va\? Fíjate en (lo que es|su color|su forma)\.$/,
        );
        expect(question.display.type).toBe('sort');
        if (question.display.type !== 'sort') continue;
        const display = question.display;
        criteria.add(display.criterion);
        expect(question.options).toHaveLength(expectedOptions[level - 1]!);
        const labels = question.options.map((option) => option.label);
        expect(new Set(labels).size).toBe(labels.length);
        for (const option of question.options) {
          expect(option.basket).toBeDefined();
          expect(option.label).toBeDefined();
        }
        const correct = question.options.find((option) => option.id === question.correctOptionId);
        expect(correct).toBeDefined();
        if (level === 1) expect(display.criterion).toBe('category');
        if (level === 2) expect(display.criterion).not.toBe('shape');

        if (display.criterion === 'category') {
          expect(display.caption).toBe('Por grupo');
          expect(display.item.emoji).toBeDefined();
          expect(display.item.shape).toBeUndefined();
          expect(correct?.basket?.emoji).toBeDefined();
          expect(categoryItems[correct?.label ?? '']).toContain(display.item.emoji);
        } else if (display.criterion === 'color') {
          expect(display.caption).toBe('Por color');
          expect(display.item.shape).toBeDefined();
          expect(display.item.color).toBeDefined();
          expect(correct?.basket?.color).toBe(display.item.color);
          const colors = question.options.map((option) => option.basket?.color);
          expect(new Set(colors).size).toBe(colors.length);
        } else {
          expect(display.caption).toBe('Por forma');
          expect(display.item.shape).toBeDefined();
          expect(display.item.color).toBeDefined();
          expect(display.item.emoji).toBeUndefined();
          expect(correct?.basket?.shape).toBe(display.item.shape);
          const shapes = question.options.map((option) => option.basket?.shape);
          expect(new Set(shapes).size).toBe(shapes.length);
        }
      }
      if (level <= 2) expect(criteria.has('shape')).toBe(false);
      if (level >= 3) expect(criteria.size).toBe(3);
    }
  });

  it('el reloj de actividades pide completar la rutina del día', () => {
    const activity = ACTIVITY_BY_ID['mate-reloj'];
    const slug = (value: string) =>
      value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    const expectedOptions = [3, 3, 4, 4];
    for (let level = 1; level <= 4; level += 1) {
      const questions = generateQuestions(activity, level, 30, mulberry32(910 + level));
      const missingPositions = new Set<number>();
      const sides = new Set<string>();
      for (const question of questions) {
        expect(question.kind).toBe('routine-order');
        expect(question.skillIds).toEqual(['mat-tiempo']);
        expect(question.speechEs).toBe(question.instruction);
        expect(instructionAudioFor(question)).toBeNull();
        expect(question.instruction).toMatch(/^¿Qué actividad va (antes|después) de [^?]+\?$/);
        expect(question.display.type).toBe('routine');
        if (question.display.type !== 'routine') continue;
        const display = question.display;
        expect(display.steps).toHaveLength(level === 4 ? 4 : 3);
        expect(display.missing).toBeGreaterThanOrEqual(0);
        expect(display.missing).toBeLessThan(display.steps.length);
        expect(display.caption).toBeTruthy();
        missingPositions.add(display.missing);
        expect(question.options).toHaveLength(expectedOptions[level - 1]!);
        const labels = question.options.map((option) => option.label ?? '');
        expect(new Set(labels).size).toBe(labels.length);
        const correct = display.steps[display.missing];
        for (let index = 0; index < display.steps.length; index += 1) {
          const step = display.steps[index]!;
          expect(step.time).toMatch(/^(1[0-2]|[1-9]):[0-5]\d$/);
          expect(step.emoji.length).toBeGreaterThan(0);
          expect(step.label.length).toBeGreaterThan(0);
          const expectedPeriod =
            step.minutes < 720 ? 'manana' : step.minutes < 1140 ? 'tarde' : 'noche';
          expect(step.period).toBe(expectedPeriod);
          if (index > 0) expect(step.minutes).toBeGreaterThan(display.steps[index - 1]!.minutes);
        }
        const match = /^¿Qué actividad va (antes|después) de (.+)\?$/.exec(question.instruction);
        expect(match).not.toBeNull();
        const side = match?.[1];
        const neighborLabel = match?.[2];
        if (side) sides.add(side);
        if (display.missing === 0) {
          expect(side).toBe('antes');
          expect(display.steps[1]?.label.toLowerCase()).toBe(neighborLabel);
        } else if (display.missing === display.steps.length - 1) {
          expect(side).toBe('después');
          expect(display.steps[display.missing - 1]?.label.toLowerCase()).toBe(neighborLabel);
        } else if (side === 'antes') {
          expect(display.steps[display.missing + 1]?.label.toLowerCase()).toBe(neighborLabel);
        } else {
          expect(display.steps[display.missing - 1]?.label.toLowerCase()).toBe(neighborLabel);
        }
        const correctOption = question.options.find(
          (option) => option.id === question.correctOptionId,
        );
        expect(correctOption?.label).toBe(correct.label);
        expect(correctOption?.emoji).toBe(correct.emoji);
        expect(correctOption?.id).toBe(slug(correct.label));
        expect(question.correctOptionId).toBe(slug(correct.label));
        for (const option of question.options) {
          expect(option.emoji).toBeTruthy();
          expect(option.label).toBeTruthy();
          expect(option.id).toBe(slug(option.label ?? ''));
        }
      }
      if (level === 1) expect([...missingPositions]).toEqual([2]);
      if (level === 2) {
        expect([...missingPositions].sort()).toEqual([0, 2]);
        expect([...sides].sort()).toEqual(['antes', 'después']);
      }
      if (level === 3) expect([...missingPositions].sort()).toEqual([0, 1, 2]);
      if (level === 4) expect([...missingPositions].sort()).toEqual([0, 1, 2, 3]);
    }
  });

  it('la medición elige la torre más alta o más baja según la instrucción', () => {
    const activity = ACTIVITY_BY_ID['mate-medir'];
    const questions = generateQuestions(activity, 3, 8, mulberry32(31));
    for (const question of questions) {
      const bars = question.options.map((option) => option.bars ?? 0);
      const correct = question.options.find((option) => option.id === question.correctOptionId);
      expect(correct?.bars).toBeDefined();
      expect(question.instruction).toContain('torre');
      if (question.instruction.includes('alta')) {
        expect(correct?.bars).toBe(Math.max(...bars));
      } else {
        expect(correct?.bars).toBe(Math.min(...bars));
      }
    }
  });

  it('medimos el mundo compara alturas, pesos y capacidades simuladas', () => {
    const activity = ACTIVITY_BY_ID['mate-medir-mundo'];
    const dimensions = new Set<string>();
    for (const level of [1, 2, 3, 4]) {
      const questions = generateQuestions(activity, level, 24, mulberry32(733 + level));
      for (const question of questions) {
        expect(question.kind).toBe('compare-height');
        expect(question.display.type).toBe('measure');
        if (question.display.type !== 'measure') continue;
        const display = question.display;
        dimensions.add(display.dimension);
        const expectedCount =
          display.dimension !== 'weight' && level > 1 ? 3 : 2;
        expect(display.items).toHaveLength(expectedCount);
        expect(question.options).toHaveLength(expectedCount);
        if (level === 1) {
          expect(question.instruction).toContain('más');
        } else {
          expect(question.instruction).toMatch(/más|menos/);
        }
        expect(question.speechEs).toBe(`${question.instruction}.`);
        expect(instructionAudioFor(question)).toBeNull();
        const values = display.items.map((item) => item.value);
        expect(new Set(values).size).toBe(values.length);
        const correctItem = display.items.find((item) => item.id === question.correctOptionId);
        expect(correctItem).toBeDefined();
        if (!correctItem) continue;
        const wantsMore =
          display.dimension === 'height'
            ? question.instruction.includes('alto')
            : question.instruction.includes('más');
        if (wantsMore) {
          expect(correctItem.value).toBe(Math.max(...values));
        } else {
          expect(correctItem.value).toBe(Math.min(...values));
        }
        expect(question.options.map((option) => option.id).sort()).toEqual(
          display.items.map((item) => item.id).sort(),
        );
        if (display.dimension === 'height') {
          expect(question.instruction).toMatch(/^Toca el objeto más (alto|bajo)$/);
          expect(display.items.every((item) => item.label && item.emoji)).toBe(true);
          for (const option of question.options) {
            const item = display.items.find((entry) => entry.id === option.id);
            expect(option.emoji).toBe(item?.emoji);
            expect(option.label).toBe(item?.label);
            expect(option.size).toBe(item?.value);
            expect(option.fill).toBeUndefined();
          }
        } else if (display.dimension === 'weight') {
          expect(question.instruction).toMatch(/^Toca el objeto que pesa (más|menos)$/);
          expect(display.items.every((item) => item.label && item.emoji)).toBe(true);
          for (const option of question.options) {
            const item = display.items.find((entry) => entry.id === option.id);
            expect(option.emoji).toBe(item?.emoji);
            expect(option.label).toBe(item?.label);
            expect(option.size).toBeUndefined();
            expect(option.fill).toBeUndefined();
          }
        } else {
          expect(question.instruction).toMatch(
            /^Toca el recipiente con (más|menos) agua$/,
          );
          expect(display.items.every((item) => item.label && item.color)).toBe(true);
          for (const item of display.items) {
            expect([18, 42, 68, 92]).toContain(item.value);
          }
          const fills = display.items.map((item) => item.value);
          expect(new Set(fills).size).toBe(fills.length);
          for (const option of question.options) {
            const item = display.items.find((entry) => entry.id === option.id);
            expect(option.color).toBe(item?.color);
            expect(option.label).toBe(item?.label);
            expect(option.fill).toBe(item?.value);
            expect(option.emoji).toBeUndefined();
          }
        }
      }
    }
    expect(dimensions.size).toBe(3);
    const towers = generateQuestions(ACTIVITY_BY_ID['mate-medir'], 2, 4, mulberry32(739));
    for (const question of towers) {
      expect(instructionAudioFor(question)).toMatch(/^instruccion-mate-mas-(alta|baja)$/);
    }
  });

  it('el mapa matemático propone completar el recorrido con la flecha que falta', () => {
    const activity = ACTIVITY_BY_ID['mate-mapa'];
    const delta: Record<RouteDirection, { dx: number; dy: number }> = {
      up: { dx: 0, dy: -1 },
      down: { dx: 0, dy: 1 },
      left: { dx: -1, dy: 0 },
      right: { dx: 1, dy: 0 },
    };
    const glyph: Record<RouteDirection, string> = {
      up: '↑',
      down: '↓',
      left: '←',
      right: '→',
    };
    const word: Record<RouteDirection, string> = {
      up: 'arriba',
      down: 'abajo',
      left: 'izquierda',
      right: 'derecha',
    };
    for (const level of [1, 2, 3, 4]) {
      const shape =
        level === 1
          ? { cols: 3, rows: 3, counts: [4], options: 3 }
          : level === 2
            ? { cols: 4, rows: 3, counts: [5], options: 3 }
            : level === 3
              ? { cols: 4, rows: 4, counts: [6], options: 4 }
              : { cols: 5, rows: 4, counts: [7, 8], options: 4 };
      const lengths = new Set<number>();
      const questions = generateQuestions(activity, level, 30, mulberry32(500 + level));
      for (const question of questions) {
        expect(question.kind).toBe('map-route');
        expect(question.instruction).toBe('Toca la flecha que falta en el camino');
        expect(question.speechEs).toBe('Toca la flecha que falta en el camino.');
        expect(instructionAudioFor(question)).toBeNull();
        expect(question.display.type).toBe('route');
        if (question.display.type !== 'route') continue;
        const display = question.display;
        lengths.add(display.cells.length);
        expect(display.cols).toBe(shape.cols);
        expect(display.rows).toBe(shape.rows);
        expect(shape.counts).toContain(display.cells.length);
        expect(question.options).toHaveLength(shape.options);

        const visited = new Set<string>();
        for (const cell of display.cells) {
          expect(cell.x).toBeGreaterThanOrEqual(0);
          expect(cell.x).toBeLessThan(display.cols);
          expect(cell.y).toBeGreaterThanOrEqual(0);
          expect(cell.y).toBeLessThan(display.rows);
          visited.add(`${cell.x},${cell.y}`);
        }
        expect(visited.size).toBe(display.cells.length);

        const lastMove = display.cells.length - 2;
        for (let index = 0; index <= lastMove; index += 1) {
          const from = display.cells[index];
          const to = display.cells[index + 1];
          expect(Math.abs(from.x - to.x) + Math.abs(from.y - to.y)).toBe(1);
          if (index === display.missing) {
            expect(from.dir).toBeUndefined();
            continue;
          }
          const dir = from.dir;
          expect(dir).toBeDefined();
          if (!dir) continue;
          expect(from.x + delta[dir].dx).toBe(to.x);
          expect(from.y + delta[dir].dy).toBe(to.y);
        }
        expect(display.cells[display.cells.length - 1].dir).toBeUndefined();

        if (level === 1) {
          expect(display.missing).toBe(lastMove);
        } else if (level === 2) {
          expect([lastMove, lastMove - 1]).toContain(display.missing);
        } else {
          expect(display.missing).toBeGreaterThanOrEqual(1);
          expect(display.missing).toBeLessThanOrEqual(lastMove);
        }

        const from = display.cells[display.missing];
        const to = display.cells[display.missing + 1];
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const expectedDir: RouteDirection =
          dx === 1 ? 'right' : dx === -1 ? 'left' : dy === 1 ? 'down' : 'up';
        expect(question.correctOptionId).toBe(expectedDir);
        const correct = question.options.find((option) => option.id === question.correctOptionId);
        expect(correct?.dir).toBe(expectedDir);
        expect(correct?.label).toBe(glyph[expectedDir]);
        expect(correct?.sublabel).toBe(word[expectedDir]);
        const optionIds = question.options.map((option) => option.id).sort();
        if (level <= 2) {
          expect(optionIds).toHaveLength(3);
          expect(optionIds).toContain(expectedDir);
        } else {
          expect(optionIds).toEqual(['down', 'left', 'right', 'up']);
        }
        for (const option of question.options) {
          expect(option.dir).toBe(option.id);
          expect(option.label).toBe(glyph[option.dir as RouteDirection]);
          expect(option.sublabel).toBe(word[option.dir as RouteDirection]);
        }
      }
      if (level === 4) expect([...lengths].sort()).toEqual([7, 8]);
    }
  });

  it('las rimas muestran la palabra objetivo y opciones con imagen y texto', () => {
    const activity = ACTIVITY_BY_ID['lectura-rimas'];
    for (const [level, optionCount] of [
      [1, 3],
      [3, 4],
    ] as const) {
      const questions = generateQuestions(activity, level, 8, mulberry32(41 + level));
      for (const question of questions) {
        expect(question.display.type).toBe('emoji');
        if (question.display.type !== 'emoji') continue;
        expect(question.display.caption?.length).toBeGreaterThan(0);
        expect(question.instruction).toContain('rima con');
        expect(question.options).toHaveLength(optionCount);
        const correct = question.options.find((option) => option.id === question.correctOptionId);
        expect(correct?.emoji).toBeDefined();
        expect(correct?.label).toBe(question.correctOptionId);
        for (const option of question.options) {
          expect(option.emoji).toBeDefined();
          expect(option.label?.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('las rimas usan la voz del navegador al no tener clip grabado', () => {
    expect(instructionAudioFor({ kind: 'rhyme-pair', instruction: '¿Qué rima con gato?' })).toBeNull();
  });

  it('las sílabas muestran el hueco y ofrecen la sílaba que falta', () => {
    const activity = ACTIVITY_BY_ID['lectura-silabas'];
    for (const [level, optionCount] of [
      [1, 3],
      [3, 4],
    ] as const) {
      const questions = generateQuestions(activity, level, 10, mulberry32(51 + level));
      for (const question of questions) {
        expect(question.display.type).toBe('syllables');
        if (question.display.type !== 'syllables') continue;
        expect(question.instruction).toContain('Completa la palabra');
        expect(question.options).toHaveLength(optionCount);
        const blanks = question.display.items.filter((item) => item === null);
        expect(blanks).toHaveLength(1);
        const blankIndex = question.display.items.indexOf(null);
        const correct = question.options.find((option) => option.id === question.correctOptionId);
        expect(correct?.label).toBe(question.correctOptionId);
        const rebuilt = question.display.items
          .map((item, index) => (index === blankIndex ? question.correctOptionId : item))
          .join('');
        expect(rebuilt).toBe(question.display.caption);
      }
    }
  });

  it('las sílabas usan la voz del navegador al no tener clip grabado', () => {
    expect(
      instructionAudioFor({ kind: 'syllable-next', instruction: 'Completa la palabra gato' }),
    ).toBeNull();
  });

  it('construye la palabra con una letra faltante y opciones sueltas', () => {
    const activity = ACTIVITY_BY_ID['lectura-construye'];
    for (const [level, optionCount] of [
      [1, 3],
      [3, 4],
    ] as const) {
      const questions = generateQuestions(activity, level, 10, mulberry32(61 + level));
      for (const question of questions) {
        expect(question.display.type).toBe('letters');
        if (question.display.type !== 'letters') continue;
        expect(question.instruction).toContain('letra falta');
        expect(question.options).toHaveLength(optionCount);
        expect(question.display.items.filter((item) => item === null)).toHaveLength(1);
        const blankIndex = question.display.items.indexOf(null);
        const rebuilt = question.display.items
          .map((item, index) => (index === blankIndex ? question.correctOptionId : item))
          .join('');
        expect(rebuilt).toBe(question.display.caption?.toUpperCase());
        const optionIds = question.options.map((option) => option.id);
        expect(new Set(optionIds).size).toBe(optionIds.length);
        for (const id of optionIds) expect(id).toMatch(/^[A-Z]$/);
        for (const item of question.display.items) {
          if (item) expect(optionIds).not.toContain(item);
        }
      }
    }
  });

  it('las letras usan la voz del navegador al no tener clip grabado', () => {
    expect(
      instructionAudioFor({ kind: 'letter-next', instruction: '¿Qué letra falta en gato?' }),
    ).toBeNull();
  });

  it('ordena la historia con tres escenas y una oculta', () => {
    const activity = ACTIVITY_BY_ID['lectura-historia'];
    const storyRoot = new URL('../../../apps/game/public/', import.meta.url);
    for (const [level, optionCount, blankRule] of [
      [1, 3, 'last'],
      [2, 3, 'ends'],
      [3, 4, 'any'],
    ] as const) {
      const questions = generateQuestions(activity, level, 12, mulberry32(71 + level));
      for (const question of questions) {
        expect(question.display.type).toBe('story');
        if (question.display.type !== 'story') continue;
        expect(question.instruction).toMatch(/^¿Qué escena va /);
        expect(question.display.items).toHaveLength(3);
        expect(question.display.items.filter((item) => item === null)).toHaveLength(1);
        expect(question.options).toHaveLength(optionCount);
        const blankIndex = question.display.items.indexOf(null);
        if (blankRule === 'last') expect(blankIndex).toBe(2);
        if (blankRule === 'ends') expect([0, 2]).toContain(blankIndex);
        expect(question.instruction).toBe(
          `¿Qué escena va ${['primero', 'en medio', 'al final'][blankIndex]}?`,
        );
        expect(question.speechEs).toContain(question.display.caption);
        const visible = question.display.items.flatMap((item) => (item ? [item.image] : []));
        const correct = question.options.find((option) => option.id === question.correctOptionId);
        expect(correct?.image).toBe(`packs/cuentos/story/${question.correctOptionId}.webp`);
        expect(visible).not.toContain(correct?.image);
        const ids = question.options.map((option) => option.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const option of question.options) {
          expect(option.image).toMatch(/^packs\/cuentos\/story\/[a-z0-9-]+\.webp$/);
          expect(existsSync(new URL(option.image ?? '', storyRoot))).toBe(true);
          expect(option.label?.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('las historias usan la voz del navegador al no tener clip grabado', () => {
    expect(
      instructionAudioFor({ kind: 'story-order', instruction: '¿Qué escena va al final?' }),
    ).toBeNull();
  });

  it('el mensaje misterioso muestra la burbuja y acciones con emoji', () => {
    const activity = ACTIVITY_BY_ID['lectura-mensaje'];
    for (const [level, optionCount] of [
      [1, 3],
      [4, 4],
    ] as const) {
      const questions = generateQuestions(activity, level, 10, mulberry32(81 + level));
      for (const question of questions) {
        expect(question.display.type).toBe('message');
        if (question.display.type !== 'message') continue;
        expect(question.display.speaker.length).toBeGreaterThan(0);
        expect(question.display.emoji.length).toBeGreaterThan(0);
        expect(question.display.text.length).toBeGreaterThan(0);
        expect(question.instruction).toBe('Escucha el mensaje y elige qué hacer.');
        expect(question.speechEs).toBe(`${question.display.speaker} dice: ${question.display.text}`);
        expect(question.options).toHaveLength(optionCount);
        const correct = question.options.find((option) => option.id === question.correctOptionId);
        expect(correct?.label?.length).toBeGreaterThan(0);
        expect(correct?.emoji).toBeDefined();
        const labels = question.options.map((option) => option.label);
        expect(new Set(labels).size).toBe(labels.length);
        for (const option of question.options) expect(option.emoji).toBeDefined();
      }
    }
  });

  it('los mensajes usan la voz del navegador al no tener clip grabado', () => {
    expect(
      instructionAudioFor({ kind: 'message-choice', instruction: 'Escucha el mensaje y elige qué hacer.' }),
    ).toBeNull();
  });

  it('el escritor de mensajes arma sellos-palabra con un hueco', () => {
    const activity = ACTIVITY_BY_ID['lectura-escribir'];
    for (const [level, optionCount, maxWords] of [
      [1, 3, 3],
      [2, 3, 4],
      [4, 4, 8],
    ] as const) {
      const questions = generateQuestions(activity, level, 12, mulberry32(111 + level));
      for (const question of questions) {
        expect(question.display.type).toBe('message-compose');
        if (question.display.type !== 'message-compose') continue;
        expect(question.display.header.length).toBeGreaterThan(0);
        expect(question.display.words.length).toBeGreaterThanOrEqual(2);
        expect(question.display.words.length).toBeLessThanOrEqual(maxWords);
        const blanks = question.display.words.filter((word) => word === null);
        expect(blanks).toHaveLength(1);
        expect(question.instruction).toBe('Completa el mensaje con el sello que falta.');
        expect(question.speechEs).toMatch(/^Completa el mensaje: /);
        expect(question.options).toHaveLength(optionCount);
        const correct = question.options.find((option) => option.id === question.correctOptionId);
        expect(correct?.label?.length).toBeGreaterThan(0);
        expect(correct?.emoji).toBeDefined();
        const visible = question.display.words.flatMap((word) => (word ? [word.text] : []));
        expect(visible).not.toContain(correct?.label);
        const labels = question.options.map((option) => option.label);
        expect(new Set(labels).size).toBe(labels.length);
        for (const option of question.options) expect(option.emoji).toBeDefined();
      }
    }
  });

  it('el escritor de mensajes usa la voz del navegador al no tener clip grabado', () => {
    expect(
      instructionAudioFor({
        kind: 'message-compose',
        instruction: 'Completa el mensaje con el sello que falta.',
      }),
    ).toBeNull();
  });

  it('los mensajes nunca repiten el hablante de una escena en la misma sesión', () => {
    const activity = ACTIVITY_BY_ID['lectura-mensaje'];
    const questions = generateQuestions(activity, 4, 5, mulberry32(91));
    const speakers = questions.map((question) =>
      question.display.type === 'message' ? question.display.speaker : '',
    );
    expect(new Set(speakers).size).toBe(speakers.length);
    expect(speakers).not.toContain('');
  });

  it('¿qué quiso decir? usa pistas de lugar con su propia instrucción', () => {
    const activity = ACTIVITY_BY_ID['lectura-intencion'];
    for (const [level, optionCount] of [
      [1, 3],
      [2, 3],
      [4, 4],
    ] as const) {
      const questions = generateQuestions(activity, level, 12, mulberry32(131 + level));
      for (const question of questions) {
        expect(question.display.type).toBe('message');
        if (question.display.type !== 'message') continue;
        expect(question.display.speaker.length).toBeGreaterThan(0);
        expect(question.display.text).toMatch(
          /arriba|abajo|dentro|debajo|junto|derecha|izquierda|detrás|entre|encima|fuera/,
        );
        expect(question.instruction).toBe('Escucha el mensaje y elige qué quiso decir.');
        expect(question.speechEs).toBe(`${question.display.speaker} dice: ${question.display.text}`);
        expect(question.options).toHaveLength(optionCount);
        const correct = question.options.find((option) => option.id === question.correctOptionId);
        expect(correct?.label?.length).toBeGreaterThan(0);
        expect(correct?.emoji).toBeDefined();
        const labels = question.options.map((option) => option.label);
        expect(new Set(labels).size).toBe(labels.length);
        for (const option of question.options) expect(option.emoji).toBeDefined();
      }
    }
  });

  it('el detective de sonidos usa pistas y más palabras por nivel', () => {
    const activity = ACTIVITY_BY_ID['lectura-detective'];
    for (const [level, optionCount] of [
      [1, 3],
      [2, 4],
      [4, 5],
    ] as const) {
      const questions = generateQuestions(activity, level, 12, mulberry32(211 + level));
      for (const question of questions) {
        expect(question.display.type).toBe('text');
        if (question.display.type !== 'text') continue;
        expect(question.display.text.length).toBeGreaterThan(10);
        const subtext = question.display.subtext ?? '';
        expect(subtext).toMatch(/^«[a-záéíóúñ]+»$/);
        const word = subtext.slice(1, -1);
        expect(word[0].toUpperCase()).toBe(question.correctOptionId);
        if (level === 1) expect(['A', 'E', 'I', 'O', 'U']).toContain(question.correctOptionId);
        expect(question.instruction).toBe('Escucha la pista y toca la letra con la que empieza.');
        expect(question.speechEs).toBe(`${question.display.text} Es ${word}. ¿Con qué letra empieza?`);
        expect(question.options).toHaveLength(optionCount);
        expect(new Set(question.options.map((option) => option.id)).size).toBe(optionCount);
        expect(question.options.map((option) => option.id)).toContain(question.correctOptionId);
      }
    }
    const lines = questionSpeechLines().filter((line) => line.id.startsWith('pregunta-detective-'));
    expect(lines.length).toBeGreaterThan(30);
  });

  it('el mercado pide cantidades y ofrece canastas del mismo producto', () => {
    const activity = ACTIVITY_BY_ID['mate-mercado'];
    for (const [level, optionCount, max] of [
      [1, 3, 4],
      [2, 4, 6],
      [4, 4, 10],
    ] as const) {
      const questions = generateQuestions(activity, level, 12, mulberry32(311 + level));
      for (const question of questions) {
        expect(question.display.type).toBe('market');
        if (question.display.type !== 'market') continue;
        expect(question.display.count).toBeGreaterThanOrEqual(1);
        expect(question.display.count).toBeLessThanOrEqual(max);
        expect(question.display.customer.length).toBeGreaterThan(0);
        expect(question.display.customerName.length).toBeGreaterThan(0);
        expect(question.display.productName.length).toBeGreaterThan(0);
        expect(question.instruction).toBe('Cuenta lo que pide y elige la canasta.');
        expect(question.speechEs).toBe(
          `${question.display.customerName} pide ${question.display.count} ${question.display.productName}. ¿Cuál canasta le llevas?`,
        );
        expect(question.options).toHaveLength(optionCount);
        expect(question.correctOptionId).toBe(`n-${question.display.count}`);
        for (const option of question.options) {
          expect(option.emoji).toBe(question.display.product);
          expect(option.count).toBeGreaterThanOrEqual(1);
          expect(option.count).toBeLessThanOrEqual(max);
        }
        const counts = question.options.map((option) => option.count);
        expect(new Set(counts).size).toBe(optionCount);
        expect(counts).toContain(question.display.count);
      }
    }
  });

  it('el constructor de números muestra la cifra y grupos para armarla', () => {
    const activity = ACTIVITY_BY_ID['mate-constructor'];
    for (const [level, optionCount, max] of [
      [1, 3, 5],
      [2, 3, 10],
      [4, 4, 15],
    ] as const) {
      const questions = generateQuestions(activity, level, 12, mulberry32(417 + level));
      for (const question of questions) {
        expect(question.display.type).toBe('numeral');
        if (question.display.type !== 'numeral') continue;
        expect(question.display.value).toBeGreaterThanOrEqual(2);
        expect(question.display.value).toBeLessThanOrEqual(max);
        expect(question.instruction).toBe(
          `Toca el grupo que tiene ${question.display.value} objetos`,
        );
        expect(question.speechEs).toBe(question.instruction);
        expect(question.options).toHaveLength(optionCount);
        expect(question.correctOptionId).toBe(`n-${question.display.value}`);
        for (const option of question.options) {
          expect(option.emoji).toBeDefined();
          expect(option.count).toBeGreaterThanOrEqual(1);
          expect(option.count).toBeLessThanOrEqual(max);
        }
        const counts = question.options.map((option) => option.count);
        expect(new Set(counts).size).toBe(optionCount);
        expect(counts).toContain(question.display.value);
      }
    }
  });

  it('el grupo correcto sigue mostrando la cantidad pedida como texto', () => {
    const activity = ACTIVITY_BY_ID['mate-cantidad'];
    const questions = generateQuestions(activity, 2, 4, mulberry32(419));
    for (const question of questions) expect(question.display.type).toBe('text');
  });

  it('las sumas en movimiento marcan el display animado y conservan la suma', () => {
    const activity = ACTIVITY_BY_ID['mate-sumas-movimiento'];
    for (const [level, maxTotal, optionCount] of [
      [1, 5, 3],
      [2, 7, 4],
      [4, 10, 4],
    ] as const) {
      const questions = generateQuestions(activity, level, 12, mulberry32(521 + level));
      for (const question of questions) {
        expect(question.display.type).toBe('math');
        if (question.display.type !== 'math') continue;
        expect(question.display.animated).toBe(true);
        expect(question.display.op).toBe('+');
        const total = question.display.left + question.display.right;
        expect(total).toBeGreaterThanOrEqual(2);
        expect(total).toBeLessThanOrEqual(maxTotal);
        expect(question.instruction).toBe('¿Cuántos hay en total?');
        expect(question.options).toHaveLength(optionCount);
        expect(question.correctOptionId).toBe(`n-${total}`);
        const values = question.options.map((option) => option.id);
        expect(new Set(values).size).toBe(optionCount);
        expect(values).toContain(question.correctOptionId);
      }
    }
  });

  it('las sumas en el patio siguen sin animación', () => {
    const questions = generateQuestions(ACTIVITY_BY_ID['mate-sumas'], 2, 4, mulberry32(523));
    for (const question of questions) {
      if (question.display.type !== 'math') continue;
      expect(question.display.animated).toBeUndefined();
    }
  });

  it('las restas en movimiento animan el grupo que se quita', () => {
    const activity = ACTIVITY_BY_ID['mate-restas-movimiento'];
    for (const [level, maxStart, optionCount] of [
      [1, 5, 3],
      [2, 8, 4],
      [4, 10, 4],
    ] as const) {
      const questions = generateQuestions(activity, level, 12, mulberry32(641 + level));
      for (const question of questions) {
        expect(question.display.type).toBe('math');
        if (question.display.type !== 'math') continue;
        expect(question.display.animated).toBe(true);
        expect(question.display.op).toBe('−');
        expect(question.display.left).toBeGreaterThanOrEqual(2);
        expect(question.display.left).toBeLessThanOrEqual(maxStart);
        expect(question.display.right).toBeGreaterThanOrEqual(1);
        expect(question.display.right).toBeLessThan(question.display.left);
        const remaining = question.display.left - question.display.right;
        expect(question.instruction).toBe('¿Cuántos quedan?');
        expect(question.options).toHaveLength(optionCount);
        expect(question.correctOptionId).toBe(`n-${remaining}`);
        const values = question.options.map((option) => option.id);
        expect(new Set(values).size).toBe(optionCount);
        expect(values).toContain(question.correctOptionId);
      }
    }
  });

  it('las restas del patio siguen sin animación', () => {
    const questions = generateQuestions(ACTIVITY_BY_ID['mate-restas'], 2, 4, mulberry32(643));
    for (const question of questions) {
      if (question.display.type !== 'math') continue;
      expect(question.display.animated).toBeUndefined();
    }
  });

  it('los saludos y las instrucciones ofrecen tres opciones en inglés', () => {
    for (const [id, expected] of [
      ['ingles-saludos', ['Hello', 'Good morning', 'Goodbye']],
      ['ingles-instrucciones', ['Sit down', 'Stand up', 'Pick up']],
    ] as const) {
      const activity = ACTIVITY_BY_ID[id];
      const targets = new Set<string>();
      for (let level = 1; level <= 4; level += 1) {
        const questions = generateQuestions(activity, level, 9, mulberry32(level * 37 + id.length));
        for (const question of questions) {
          expect(question.kind).toBe(activity.kind);
          expect(instructionAudioFor(question)).toBeNull();
          expect(question.display.type).toBe('emoji');
          if (question.display.type === 'emoji') {
            expect(question.display.image).toBe('assets/english/hear.webp');
          }
          expect(question.options).toHaveLength(3);
          expect(question.options.map((option) => option.label).sort()).toEqual([...expected].sort());
          expect(new Set(question.options.map((option) => option.id)).size).toBe(3);
          expect(question.options.map((option) => option.id)).toContain(question.correctOptionId);
          for (const option of question.options) {
            expect(option.emoji).toBeUndefined();
            expect(option.image).toMatch(/^assets\/english\/[a-z-]+\.webp$/);
            expect(option.label?.length).toBeGreaterThan(0);
          }
          const correct = question.options.find((option) => option.id === question.correctOptionId);
          expect(question.speechEn).toBe(`${correct?.label}!`);
          targets.add(question.correctOptionId);
        }
      }
      expect(targets.size).toBe(3);
    }
  });

  it('los números en inglés alternan escuchar la cifra y leer la palabra', () => {
    const activity = ACTIVITY_BY_ID['ingles-numeros'];
    const words = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
    const targets = new Set<number>();
    for (const [level, optionCount] of [
      [1, 3],
      [2, 3],
      [3, 4],
      [4, 4],
    ] as const) {
      const questions = generateQuestions(activity, level, 30, mulberry32(1200 + level));
      for (const [index, question] of questions.entries()) {
        expect(question.kind).toBe('number-word');
        expect(instructionAudioFor(question)).toBeNull();
        expect(question.options).toHaveLength(optionCount);
        expect(new Set(question.options.map((option) => option.id)).size).toBe(optionCount);
        expect(question.options.map((option) => option.id)).toContain(question.correctOptionId);
        expect(question.correctOptionId).toMatch(/^n-(10|[1-9])$/);
        const value = Number(question.correctOptionId.slice(2));
        targets.add(value);
        if (index % 2 === 0) {
          expect(question.display.type).toBe('text');
          expect(question.instruction).toBe(`Find number ${words[value - 1].toLowerCase()}.`);
          expect(question.speechEn).toBe(question.instruction);
          for (const option of question.options) {
            expect(option.label).toBe(option.id.replace('n-', ''));
          }
        } else {
          expect(question.display.type).toBe('numeral');
          if (question.display.type !== 'numeral') continue;
          expect(question.display.value).toBe(value);
          expect(question.instruction).toBe('Tap the word for this number.');
          expect(question.speechEn).toBe(question.instruction);
          for (const option of question.options) {
            const number = Number(option.id.slice(2));
            expect(option.label).toBe(words[number - 1]);
          }
        }
      }
    }
    expect([...targets].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('los siete colores del temario K2 salen desde el primer nivel', () => {
    const activity = ACTIVITY_BY_ID['ingles-colores'];
    for (const level of [1, 2, 3]) {
      const targets = new Set<string>();
      for (let round = 0; round < 24; round += 1) {
        for (const question of generateQuestions(
          activity,
          level,
          5,
          mulberry32(1500 + round * 7 + level),
        )) {
          expect(question.options).toHaveLength(4);
          targets.add(question.correctOptionId);
        }
      }
      expect([...targets].sort()).toEqual([
        'blue',
        'green',
        'orange',
        'pink',
        'purple',
        'red',
        'yellow',
      ]);
    }
  });

  it('los bancos de vocabulario cubren todo el temario K2 en inglés', () => {
    const expected: Record<string, string[]> = {
      'ingles-utiles': ['book', 'marker', 'tape', 'pencil', 'journal', 'backpack', 'jacket'],
      'ingles-sentidos': ['see', 'smell', 'hear', 'taste', 'feel'],
      'ingles-acciones': ['swim', 'read', 'play'],
      'ingles-casa': ['living room', 'bathroom', 'bedroom', 'kitchen', 'house'],
    };
    const publicRoot = new URL('../../../apps/game/public/', import.meta.url);
    for (const [id, words] of Object.entries(expected)) {
      const activity = ACTIVITY_BY_ID[id];
      expect(activity.kind).toBe('match-word');
      const seen = new Set<string>();
      for (const [level, maxOptions] of [
        [1, 3],
        [3, 4],
      ] as const) {
        for (let round = 0; round < 15; round += 1) {
          const questions = generateQuestions(
            activity,
            level,
            5,
            mulberry32(1700 + round * 13 + level + id.length),
          );
          for (const question of questions) {
            expect(question.display.type).toBe('text');
            if (question.display.type === 'text') {
              expect(question.display.text).toBe(question.correctOptionId);
            }
            expect(question.instruction).toBe(`Tap the picture for “${question.correctOptionId}”.`);
            expect(question.speechEn).toBe(`Find the picture for ${question.correctOptionId}.`);
            expect(instructionAudioFor(question)).toBeNull();
            expect(question.options).toHaveLength(Math.min(words.length, maxOptions));
            expect(new Set(question.options.map((option) => option.id)).size).toBe(
              question.options.length,
            );
            for (const option of question.options) {
              expect(words).toContain(option.id);
              expect(option.emoji).toBeUndefined();
              expect(option.image).toMatch(/^assets\/english\/[a-z-]+\.webp$/);
            }
            seen.add(question.correctOptionId);
          }
        }
      }
      expect([...seen].sort()).toEqual([...words].sort());
    }
    const objects = generateQuestions(ACTIVITY_BY_ID['ingles-objetos'], 2, 12, mulberry32(1777));
    for (const question of objects) {
      expect(question.speechEn).toBe(`Find the ${question.correctOptionId}.`);
      expect(instructionAudioFor(question)).toBe('instruccion-ingles-objetos');
    }
  });

  it('todas las preguntas de inglés muestran ilustraciones propias que existen', () => {
    const publicRoot = new URL('../../../apps/game/public/', import.meta.url);
    const expected = [
      'backpack', 'ball', 'bathroom', 'bedroom', 'bird', 'book', 'cat', 'dog', 'duck', 'feel',
      'fish', 'good-morning', 'goodbye', 'hear', 'hello', 'house', 'jacket', 'journal', 'kitchen',
      'living-room', 'marker', 'pencil', 'pick-up', 'play', 'rabbit', 'read', 'see', 'sit-down',
      'smell', 'stand-up', 'star', 'sun', 'swim', 'tape', 'taste', 'tree',
    ];
    const seen = new Set<string>();
    for (const id of STATION_ACTIVITIES.ingles) {
      for (const question of generateQuestions(ACTIVITY_BY_ID[id], 3, 60, mulberry32(1850 + id.length))) {
        for (const option of question.options) {
          expect(option.emoji, `${id}/${option.id}`).toBeUndefined();
          if (option.image) {
            expect(option.image).toMatch(/^assets\/english\/[a-z-]+\.webp$/);
            seen.add(option.image.replace('assets/english/', '').replace('.webp', ''));
          }
        }
        if (question.display.type === 'emoji' || question.display.type === 'group') {
          expect(question.display.emoji.length).toBeGreaterThan(0);
          expect(question.display.image).toMatch(/^assets\/english\/[a-z-]+\.webp$/);
          if (question.display.image) {
            seen.add(question.display.image.replace('assets/english/', '').replace('.webp', ''));
          }
        }
      }
    }
    expect([...seen].sort()).toEqual(expected);
    for (const key of expected) {
      expect(existsSync(new URL(`assets/english/${key}.webp`, publicRoot)), key).toBe(true);
    }
    expect(existsSync(new URL('assets/english/tape.png', publicRoot))).toBe(false);
  });

  it('las actividades de inglés conservan el apoyo de audio en español', () => {
    for (const id of STATION_ACTIVITIES.ingles) {
      const activity = ACTIVITY_BY_ID[id];
      expect(activity.area, id).toBe('ingles');
      expect(activity.skills[0].startsWith('ing-'), id).toBe(true);
      for (const question of generateQuestions(activity, 3, 8, mulberry32(1900 + id.length))) {
        expect(question.skillIds[0].startsWith('ing-'), id).toBe(true);
        expect(question.speechEn?.length, id).toBeGreaterThan(0);
        expect(question.speechEs?.length, id).toBeGreaterThan(0);
        expect(question.speechEs, id).not.toBe(question.speechEn);
        expect(question.speechEs, id).toMatch(/[áéíóúñ¿¡]|Encuentra|Toca|Escucha|Cuántos/);
        expect(question.instruction, id).not.toMatch(/[áéíóúñ¿¡]|Toca|Elige|Encuentra/i);
      }
    }
  });
});
