import { describe, expect, it } from 'vitest';
import {
  PACK_CATALOG,
  STORY_PACK_ID,
  WORD_PACK_ID,
  applyWordPackContent,
  packInfoById,
  parseWordPackContent,
} from './packs';
import { ACTIVITY_BY_ID } from './activities';
import { generateQuestions, imageWordBank, mulberry32, questionSpeechLines } from './questions';

describe('contenido de packs de palabras', () => {
  it('descarta entradas incompletas y recorta espacios', () => {
    const parsed = parseWordPackContent({
      imageWords: [
        { word: '  ballena ', emoji: ' 🐋 ' },
        { word: 'ballena' },
        { emoji: '🐳' },
        null,
        'texto',
      ],
    });
    expect(parsed).toEqual({ imageWords: [{ word: 'ballena', emoji: '🐋' }] });
    expect(parseWordPackContent(undefined)).toEqual({ imageWords: [] });
    expect(parseWordPackContent({ imageWords: 'no' })).toEqual({ imageWords: [] });
  });

  it('suma solo palabras nuevas: sin repetir el pack ni el banco base', () => {
    const before = imageWordBank().length;
    const added = applyWordPackContent({
      imageWords: [
        { word: 'ballena', emoji: '🐋' },
        { word: 'ballena', emoji: '🐋' },
        { word: 'sol', emoji: '☀️' },
      ],
    });
    expect(added).toBe(1);
    expect(imageWordBank()).toHaveLength(before + 1);
    expect(imageWordBank().some((entry) => entry.word === 'ballena')).toBe(true);
    expect(applyWordPackContent({ imageWords: [{ word: 'ballena', emoji: '🐋' }] })).toBe(0);
  });

  it('las instrucciones habladas incluyen las palabras del pack', () => {
    const lines = questionSpeechLines().map((line) => line.text);
    expect(lines).toContain('Toca la imagen de ballena');
  });

  it('el generador puede elegir palabras del pack en nivel 3', () => {
    const rng = mulberry32(11);
    const activity = ACTIVITY_BY_ID['lectura-biblioteca'];
    const targets = new Set<string>();
    for (let round = 0; round < 200; round += 1) {
      for (const question of generateQuestions(activity, 3, 5, rng)) {
        targets.add(question.correctOptionId);
      }
    }
    expect(targets.has('ballena')).toBe(true);
  });

  it('publica el catálogo con ids de carpeta válidos', () => {
    expect(PACK_CATALOG.length).toBeGreaterThan(0);
    expect(packInfoById(WORD_PACK_ID)?.name).toContain('Lenguaje');
    expect(packInfoById(STORY_PACK_ID)?.id).toBe('cuentos');
    expect(packInfoById(STORY_PACK_ID)?.name).toContain('Cuentos');
    for (const pack of PACK_CATALOG) expect(pack.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });
});
