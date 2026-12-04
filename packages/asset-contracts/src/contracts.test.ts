import { describe, expect, it } from 'vitest';
import {
  AssetPackageManifestSchema,
  AssetRecordSchema,
  DEFAULT_BIBLE_RULES,
  DEFAULT_SPECS,
  buildManifest,
  buildValidationReport,
  canTransition,
  checksum,
  inspectWav,
  mediaForKind,
  metadataIssues,
  nextStates,
  promptForAsset,
  specLabel,
  summarizeCosts,
} from './index';
import type { AssetJob, AssetRecord } from './index';

const baseAsset: AssetRecord = {
  id: 'test-personaje',
  name: 'Niña base',
  kind: 'personaje',
  media: 'imagen',
  description: 'Sprite base de la niña',
  spec: DEFAULT_SPECS.personaje,
  state: 'pendiente',
  provider: null,
  model: null,
  prompt: '',
  references: [],
  generatedAt: null,
  version: 1,
  license: 'CC0-1.0',
  provenance: 'Escuela Modelo de Mérida',
  fileOriginal: null,
  fileProcessed: null,
  gameLocation: 'assets/characters/nina/idle.png',
  notes: '',
  versions: [],
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function wavBytes(seconds = 1, sampleRate = 8000, channels = 1): Uint8Array {
  const bitsPerSample = 16;
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const dataSize = Math.round(byteRate * seconds);
  const bytes = new Uint8Array(44 + dataSize);
  const view = new DataView(bytes.buffer);
  const write = (offset: number, text: string) => {
    for (let index = 0; index < text.length; index += 1) {
      bytes[offset + index] = text.charCodeAt(index);
    }
  };
  write(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  write(8, 'WAVE');
  write(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, channels * (bitsPerSample / 8), true);
  view.setUint16(34, bitsPerSample, true);
  write(36, 'data');
  view.setUint32(40, dataSize, true);
  return bytes;
}

function job(overrides: Partial<AssetJob>): AssetJob {
  return {
    id: 'job-1',
    assetId: 'test-personaje',
    assetName: 'Niña base',
    provider: 'simulado-visual',
    model: 'local-svg-v1',
    media: 'imagen',
    status: 'completado',
    prompt: 'prompt',
    credits: 0,
    estimatedCostMxn: 0,
    durationMs: 700,
    createdAt: '2026-01-01T00:00:00.000Z',
    finishedAt: '2026-01-01T00:00:01.000Z',
    message: 'ok',
    error: null,
    ...overrides,
  };
}

describe('catálogo y estados', () => {
  it('clasifica los tipos de recurso por medio', () => {
    expect(mediaForKind('personaje')).toBe('imagen');
    expect(mediaForKind('musica')).toBe('audio');
    expect(mediaForKind('instruccion')).toBe('audio');
  });

  it('limita las transiciones de aprobación', () => {
    expect(canTransition('pendiente', 'en-generacion')).toBe(true);
    expect(canTransition('pendiente', 'aprobado')).toBe(false);
    expect(canTransition('en-revision', 'aprobado')).toBe(true);
    expect(canTransition('aprobado', 'publicado')).toBe(true);
    expect(canTransition('publicado', 'rechazado')).toBe(false);
    expect(nextStates('rechazado')).toContain('en-generacion');
  });

  it('valida los contratos del registro', () => {
    expect(AssetRecordSchema.safeParse(baseAsset).success).toBe(true);
    expect(
      AssetRecordSchema.safeParse({ ...baseAsset, gameLocation: '' }).success,
    ).toBe(true);
    expect(
      AssetRecordSchema.safeParse({ ...baseAsset, kind: 'desconocido' }).success,
    ).toBe(false);
  });

  it('incluye reglas visuales y de audio en la biblia', () => {
    expect(DEFAULT_BIBLE_RULES.some((rule) => rule.scope === 'visual')).toBe(true);
    expect(DEFAULT_BIBLE_RULES.some((rule) => rule.scope === 'audio')).toBe(true);
  });
});

describe('prompts', () => {
  it('genera un prompt con los datos del recurso', () => {
    const prompt = promptForAsset(baseAsset);
    expect(prompt).toContain('Niña base');
    expect(prompt).toContain('Personaje infantil');
    expect(prompt).toContain('fondo transparente');
  });

  it('describe la especificación', () => {
    expect(specLabel(DEFAULT_SPECS.personaje)).toContain('256×256');
    expect(specLabel(DEFAULT_SPECS.voz)).toContain('3 s');
  });
});

describe('validación', () => {
  it('detecta metadatos incompletos', () => {
    const issues = metadataIssues({ ...baseAsset, license: '', gameLocation: 'img.png' });
    expect(issues.some((issue) => issue.code === 'license-missing')).toBe(true);
    expect(issues.some((issue) => issue.code === 'game-location')).toBe(true);
  });

  it('valida dimensiones, transparencia y formato de imagen', () => {
    const report = buildValidationReport(baseAsset, {
      width: 128,
      height: 256,
      transparent: false,
      format: 'svg',
    });
    expect(report.ok).toBe(false);
    expect(report.issues.some((issue) => issue.code === 'image-width')).toBe(true);
    expect(report.issues.some((issue) => issue.code === 'image-alpha')).toBe(true);
    expect(report.issues.some((issue) => issue.code === 'format')).toBe(true);
  });

  it('aprueba una imagen conforme', () => {
    const report = buildValidationReport(
      { ...baseAsset, prompt: 'prompt' },
      { width: 256, height: 256, transparent: true, format: 'png' },
    );
    expect(report.ok).toBe(true);
    expect(report.issues.filter((issue) => issue.level === 'error')).toHaveLength(0);
  });

  it('lee la duración de un WAV y avisa diferencias', () => {
    const info = inspectWav(wavBytes(1));
    expect(info?.durationSeconds).toBeCloseTo(1, 2);
    const audioAsset = {
      ...baseAsset,
      id: 'test-voz',
      kind: 'voz' as const,
      media: 'audio' as const,
      spec: DEFAULT_SPECS.voz,
      gameLocation: 'assets/audio/voices/test.wav',
      prompt: 'prompt',
    };
    const report = buildValidationReport(audioAsset, {
      durationSeconds: 8,
      format: 'wav',
    });
    expect(report.issues.some((issue) => issue.code === 'audio-duration')).toBe(true);
  });
});

describe('exportación y costos', () => {
  it('exporta solo recursos aprobados o publicados con archivo', () => {
    const approved: AssetRecord = {
      ...baseAsset,
      state: 'aprobado',
      fileProcessed: 'data:image/png;base64,abc',
    };
    const pending: AssetRecord = { ...baseAsset, id: 'pending' };
    const manifest = buildManifest([approved, pending], '2026-01-01T00:00:00.000Z');
    expect(manifest.totals.assets).toBe(1);
    expect(manifest.entries[0]?.gameLocation).toBe('assets/characters/nina/idle.png');
    expect(AssetPackageManifestSchema.safeParse(manifest).success).toBe(true);
    expect(checksum('abc')).toBe(checksum('abc'));
    expect(checksum('abc')).not.toBe(checksum('abd'));
  });

  it('resume generaciones, errores y créditos', () => {
    const summary = summarizeCosts(
      [
        job({ id: 'a' }),
        job({ id: 'b', provider: 'simulado-voz', status: 'error', credits: 2, estimatedCostMxn: 1.5 }),
      ],
      [{ ...baseAsset, state: 'aprobado' }],
    );
    expect(summary.jobs).toBe(2);
    expect(summary.errors).toBe(1);
    expect(summary.credits).toBe(2);
    expect(summary.approved).toBe(1);
    expect(summary.perProvider).toHaveLength(2);
  });
});
