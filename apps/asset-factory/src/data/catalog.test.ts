import { describe, expect, it } from 'vitest';
import { NPCS, questionSpeechLines } from '@aventura/game-data';
import { SEED_ASSETS } from './catalog';

const byDescription = new Map(SEED_ASSETS.map((asset) => [asset.description, asset]));

describe('catálogo de voces', () => {
  it('siembra cada línea de los personajes con su texto exacto', () => {
    for (const npc of Object.values(NPCS)) {
      for (const line of npc.baseLines) {
        expect(byDescription.has(line), `${npc.id}: ${line}`).toBe(true);
      }
    }
  });

  it('siembra cada pregunta hablada con el idioma correcto', () => {
    for (const line of questionSpeechLines()) {
      const seed = byDescription.get(line.text);
      expect(seed, line.text).toBeDefined();
      expect(seed?.spec.language, line.text).toBe(line.lang);
    }
  });

  it('usa identificadores únicos', () => {
    const ids = SEED_ASSETS.map((asset) => asset.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
