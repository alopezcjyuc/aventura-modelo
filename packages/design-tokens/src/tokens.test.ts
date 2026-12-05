import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COLOR, MOTION, RADIUS, SHADOW, SPACE, TYPE, cssVarName, hexToNumber } from './index';

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');

function cssValue(name: string): string | undefined {
  const match = css.match(new RegExp(`${cssVarName(name)}\\s*:\\s*([^;]+);`));
  return match?.[1].trim();
}

describe('design tokens', () => {
  it('la paleta CSS coincide con la paleta TypeScript', () => {
    for (const [name, value] of Object.entries(COLOR)) {
      expect(cssValue(name), `color ${name}`).toBe(value);
    }
  });

  it('radios y espacios coinciden con tokens.css', () => {
    for (const [name, value] of Object.entries(RADIUS)) {
      expect(cssValue(`radius-${name}`), `radius ${name}`).toBe(`${value}px`);
    }
    for (const [name, value] of Object.entries(SPACE)) {
      expect(cssValue(`space-${name}`), `space ${name}`).toBe(`${value}px`);
    }
  });

  it('sombras y tipografía coinciden con tokens.css', () => {
    for (const [name, value] of Object.entries(SHADOW)) {
      expect(cssValue(`shadow-${name}`), `shadow ${name}`).toBe(value);
    }
    expect(cssValue('fontDisplay')).toBe(TYPE.family.display);
    expect(cssValue('fontBody')).toBe(TYPE.family.body);
    for (const [name, value] of Object.entries(TYPE.size)) {
      expect(cssValue(`text-${name}`), `size ${name}`).toBe(`${value}px`);
    }
    for (const [name, value] of Object.entries(TYPE.weight)) {
      expect(cssValue(`weight-${name}`), `weight ${name}`).toBe(`${value}`);
    }
    for (const [name, value] of Object.entries(TYPE.lineHeight)) {
      expect(cssValue(`leading-${name}`), `lineHeight ${name}`).toBe(`${value}`);
    }
  });

  it('las duraciones de movimiento coinciden con tokens.css', () => {
    for (const [name, value] of Object.entries(MOTION.duration)) {
      expect(cssValue(`motion-${name}`), `motion ${name}`).toBe(`${value}ms`);
    }
  });

  it('convierte colores a enteros de Phaser', () => {
    expect(hexToNumber('#1d6fd1')).toBe(0x1d6fd1);
    expect(hexToNumber('#fff')).toBe(0xffffff);
    expect(hexToNumber('#0d2440')).toBe(0x0d2440);
  });
});
