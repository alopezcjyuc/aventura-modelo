import { describe, expect, it } from 'vitest';
import {
  CharacterIdSchema,
  PlayerProfileSchema,
  repairCharacterId,
  repairCustomization,
} from './index';

describe('identidad de los personajes base', () => {
  it('solo acepta los personajes genéricos actuales', () => {
    expect(CharacterIdSchema.options).toEqual(['nina', 'nino']);
  });

  it('migra los identificadores anteriores de los personajes de ejemplo', () => {
    expect(repairCharacterId('lua')).toBe('nina');
    expect(repairCharacterId('teo')).toBe('nino');
  });

  it('conserva los identificadores válidos y usa niña por defecto', () => {
    expect(repairCharacterId('nina')).toBe('nina');
    expect(repairCharacterId('nino')).toBe('nino');
    expect(repairCharacterId(undefined)).toBe('nina');
    expect(repairCharacterId('otro')).toBe('nina');
    expect(repairCharacterId(42)).toBe('nina');
  });

  it('valida un perfil migrado sin perder la personalización', () => {
    // Simula un perfil guardado con un color que ya no es válido.
    const legacyCustomization = { shirtColor: 'amarillo', accessory: 'mono' } as unknown as Parameters<
      typeof repairCustomization
    >[0];
    const profile = PlayerProfileSchema.parse({
      id: 'p1',
      nickname: 'Exploradora',
      characterId: repairCharacterId('lua'),
      customization: repairCustomization(legacyCustomization),
      stars: 0,
      playSeconds: 0,
      createdAt: 1,
      updatedAt: 1,
      flags: { evaluationCompleted: false },
    });
    expect(profile.characterId).toBe('nina');
    expect(profile.customization.shirtColor).toBe('azul');
    expect(profile.customization.accessory).toBe('mono');
  });
});
