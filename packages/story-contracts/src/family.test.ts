import { describe, expect, it } from 'vitest';
import {
  FAMILY_WORD_COUNT,
  familyCodeHash,
  generateFamilyCode,
  isFamilyCode,
  normalizeFamilyCode,
  sha256Hex,
} from './family';
import { FamilyCodeSchema } from './contracts';

const fixedBytes = (value: number) => (length: number) =>
  new Uint8Array(length).fill(value);

describe('código familiar', () => {
  it('tiene 256 palabras únicas y válidas', () => {
    expect(FAMILY_WORD_COUNT).toBe(256);
  });

  it('genera un código estable con bytes fijos', () => {
    const code = generateFamilyCode(fixedBytes(0));
    expect(code).toBe('abeja-abeja-abeja-abeja-abeja-abeja-0000');
    expect(FamilyCodeSchema.safeParse(code).success).toBe(true);
  });

  it('usa el azar para las palabras y los dígitos', () => {
    const bytes = new Uint8Array([0, 1, 2, 3, 4, 5, 0, 16]);
    const code = generateFamilyCode(() => bytes);
    expect(code).toBe('abeja-abrigo-agua-aguila-aire-ala-0016');
    expect(isFamilyCode(code)).toBe(true);
  });

  it('normaliza mayúsculas, espacios y guiones', () => {
    expect(normalizeFamilyCode('  Foca Luna  Verde-Sol_Nube-Paz-4821 ')).toBe(
      'foca-luna-verde-sol-nube-paz-4821',
    );
    expect(isFamilyCode('foca luna verde sol nube paz 4821')).toBe(true);
    expect(isFamilyCode('foca-luna-4821')).toBe(false);
  });

  it('calcula el hash que viaja al Worker', async () => {
    expect(await sha256Hex('hola')).toBe(
      'b221d9dbb083a7f33428d7c2a3c3198ae925614d70210e28716ccaa7cd4ddb79',
    );
    expect(await familyCodeHash('Foca-Luna-Verde-Sol-Nube-Paz-4821')).toBe(
      await familyCodeHash('foca luna verde sol nube paz 4821'),
    );
    expect(await familyCodeHash('foca-luna-verde-sol-nube-paz-4821')).toMatch(/^[a-f0-9]{64}$/);
  });
});
