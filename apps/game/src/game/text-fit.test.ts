import { describe, expect, it } from 'vitest';
import { fitFontSize } from './text-fit';

describe('ajuste de tipografía', () => {
  it('conserva el tamaño cuando el texto cabe', () => {
    expect(fitFontSize(() => 40, 60, 24)).toBe(24);
  });

  it('reduce el tamaño justo hasta que quepa', () => {
    // Cada píxel de letra suma 2 px de alto: 24 → 48, 17 → 34.
    expect(fitFontSize((candidate) => candidate * 2, 34, 24, 10)).toBe(17);
  });

  it('respeta el tamaño mínimo', () => {
    expect(fitFontSize(() => 999, 40, 24, 14)).toBe(14);
  });

  it('devuelve el mínimo si no hay altura disponible', () => {
    expect(fitFontSize(() => 10, 0, 20, 11)).toBe(11);
    expect(fitFontSize(() => 10, -5, 20, 9)).toBe(9);
  });

  it('no crece por encima del tamaño inicial', () => {
    expect(fitFontSize(() => 1, 100, 18, 12)).toBe(18);
  });
});
