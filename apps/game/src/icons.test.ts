import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { UiIconIdSchema } from '@aventura/shared-types';
import { iconTextureKey, iconUrl } from './icons';

const dir = path.resolve('apps/game/public/icons/ui');

describe('iconos de interfaz', () => {
  it('cada id semántico tiene su SVG', () => {
    for (const id of UiIconIdSchema.options) {
      expect(existsSync(path.join(dir, `${id}.svg`)), `${id}.svg`).toBe(true);
    }
  });

  it('los SVG usan el mismo estilo de tinta', () => {
    for (const id of UiIconIdSchema.options) {
      const svg = readFileSync(path.join(dir, `${id}.svg`), 'utf8');
      expect(svg, id).toContain('viewBox="0 0 32 32"');
      expect(svg, id).toMatch(/#16334f|#ffffff|#f2c14e/);
    }
  });

  it('resuelve claves de textura y URLs', () => {
    expect(iconTextureKey('math')).toBe('icon-math');
    expect(iconUrl('math')).toContain('icons/ui/math.svg');
  });
});
