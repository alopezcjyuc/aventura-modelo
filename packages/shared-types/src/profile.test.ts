import { describe, expect, it } from 'vitest';
import {
  CharacterIdSchema,
  DEFAULT_SETTINGS,
  MinigameSessionSchema,
  PackManifestSchema,
  PackStateSchema,
  PlayerProfileSchema,
  SKILL_STATUS_LABELS,
  SettingsSchema,
  SkillStatusSchema,
  repairCharacterId,
  repairCustomization,
  repairSkillStatus,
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

  it('activa la voz temporal del navegador y tolera ajustes antiguos', () => {
    const legacy = SettingsSchema.parse({
      id: 'global',
      volume: 0.8,
      musicVolume: 0.2,
      muted: false,
      speechEnabled: true,
    });
    expect(legacy.browserVoiceFallback).toBe(true);
    expect(DEFAULT_SETTINGS.browserVoiceFallback).toBe(true);
    expect(legacy.reducedMotion).toBe(false);
    expect(DEFAULT_SETTINGS.reducedMotion).toBe(false);
    expect(legacy.playLimitMinutes).toBeNull();
    expect(DEFAULT_SETTINGS.playLimitMinutes).toBeNull();
  });

  it('valida el límite de tiempo de juego de 1 a 240 minutos', () => {
    const base = { ...DEFAULT_SETTINGS };
    expect(SettingsSchema.parse({ ...base, playLimitMinutes: 5 }).playLimitMinutes).toBe(5);
    expect(SettingsSchema.parse({ ...base, playLimitMinutes: 240 }).playLimitMinutes).toBe(240);
    expect(SettingsSchema.safeParse({ ...base, playLimitMinutes: 0 }).success).toBe(false);
    expect(SettingsSchema.safeParse({ ...base, playLimitMinutes: 241 }).success).toBe(false);
    expect(SettingsSchema.safeParse({ ...base, playLimitMinutes: 2.5 }).success).toBe(false);
  });

  it('valida un perfil migrado sin perder la personalización', () => {
    // Simula un perfil guardado con un color que ya no es válido.
    const legacyCustomization = { shirtColor: 'fucsia', accessory: 'mono' } as unknown as Parameters<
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

describe('progresión de cinco estados', () => {
  it('solo acepta los cinco estados nuevos', () => {
    expect(SkillStatusSchema.options).toEqual([
      'no-explorada',
      'introducida',
      'practica',
      'consolidacion',
      'dominada',
    ]);
    expect(SkillStatusSchema.safeParse('descubrir').success).toBe(false);
    expect(Object.keys(SKILL_STATUS_LABELS)).toHaveLength(5);
  });

  it('traduce los estados anteriores sin perder progreso', () => {
    expect(repairSkillStatus('descubrir', 0)).toBe('no-explorada');
    expect(repairSkillStatus('descubrir', 3)).toBe('introducida');
    expect(repairSkillStatus('practica', 8)).toBe('practica');
    expect(repairSkillStatus('dominada', 20)).toBe('dominada');
    expect(repairSkillStatus('otro', 0)).toBe('no-explorada');
    expect(repairSkillStatus('otro', 1)).toBe('introducida');
  });
});

describe('sesiones de minijuego', () => {
  const session = {
    playerId: 'p1',
    gameId: 'mg-lectura-biblioteca',
    area: 'lectura',
    rounds: 5,
    correct: 4,
    hints: 1,
    stars: 8,
    durationMs: 90_000,
    completedAt: 1_767_000_000_000,
  };

  it('acepta una sesión completa del piloto LM-06', () => {
    expect(MinigameSessionSchema.parse(session)).toEqual(session);
  });

  it('rechaza áreas y conteos inválidos', () => {
    expect(MinigameSessionSchema.safeParse({ ...session, area: 'arte' }).success).toBe(false);
    expect(MinigameSessionSchema.safeParse({ ...session, rounds: 0 }).success).toBe(false);
    expect(MinigameSessionSchema.safeParse({ ...session, correct: -1 }).success).toBe(false);
    expect(MinigameSessionSchema.safeParse({ ...session, gameId: '' }).success).toBe(false);
  });

  it('acepta sesiones recreativas del patio', () => {
    const patio = { ...session, gameId: 'mg-pt-burbujas', area: 'recreacion' as const, stars: 0 };
    expect(MinigameSessionSchema.parse(patio)).toEqual(patio);
  });
});

describe('manifiesto de packs', () => {
  const manifest = {
    id: 'lenguaje-2',
    name: 'Lenguaje II · Palabras nuevas',
    version: '1.0.0',
    bytes: 352,
    hash: 'd173f7dcbdc6cd108a6cefcc0a63e5a151737ac6d00fd04372838f422fe1d05d',
    games: ['mg-lectura-biblioteca'],
    assets: [],
    audio: [],
    licenses: ['Contenido interno'],
  };

  it('acepta un manifiesto compilado', () => {
    expect(PackManifestSchema.parse(manifest)).toEqual(manifest);
  });

  it('rechaza ids de carpeta inseguros y hashes inválidos', () => {
    expect(PackManifestSchema.safeParse({ ...manifest, id: 'Lenguaje 2' }).success).toBe(false);
    expect(PackManifestSchema.safeParse({ ...manifest, id: '../fuera' }).success).toBe(false);
    expect(PackManifestSchema.safeParse({ ...manifest, hash: 'zz' }).success).toBe(false);
    expect(PackManifestSchema.safeParse({ ...manifest, bytes: -1 }).success).toBe(false);
  });

  it('valida el estado local de un pack descargado', () => {
    const state = {
      id: 'lenguaje-2',
      version: '1.0.0',
      bytes: 352,
      hash: manifest.hash,
      downloadedAt: 1_767_000_000_000,
    };
    expect(PackStateSchema.parse(state)).toEqual(state);
    expect(PackStateSchema.safeParse({ ...state, downloadedAt: 'ayer' }).success).toBe(false);
  });
});
