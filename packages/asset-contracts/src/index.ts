import { z } from 'zod';

export const ASSET_KINDS = [
  'personaje',
  'animacion',
  'edificio',
  'interior',
  'tileset',
  'objeto',
  'vegetacion',
  'mobiliario',
  'icono',
  'interfaz',
  'fondo',
  'decoracion',
  'voz',
  'dialogo',
  'instruccion',
  'reaccion',
  'efecto',
  'ambiente',
  'musica',
] as const;

export type AssetKind = (typeof ASSET_KINDS)[number];

export const MEDIA_TYPES = ['imagen', 'audio'] as const;
export type MediaType = (typeof MEDIA_TYPES)[number];

export const AUDIO_KINDS: readonly AssetKind[] = [
  'voz',
  'dialogo',
  'instruccion',
  'reaccion',
  'efecto',
  'ambiente',
  'musica',
];

export function mediaForKind(kind: AssetKind): MediaType {
  return AUDIO_KINDS.includes(kind) ? 'audio' : 'imagen';
}

export const KIND_LABELS: Record<AssetKind, string> = {
  personaje: 'Personaje',
  animacion: 'Animación',
  edificio: 'Edificio',
  interior: 'Interior',
  tileset: 'Tileset',
  objeto: 'Objeto',
  vegetacion: 'Vegetación',
  mobiliario: 'Mobiliario',
  icono: 'Icono',
  interfaz: 'Interfaz',
  fondo: 'Fondo',
  decoracion: 'Decoración',
  voz: 'Voz',
  dialogo: 'Diálogo',
  instruccion: 'Instrucción educativa',
  reaccion: 'Reacción',
  efecto: 'Efecto de sonido',
  ambiente: 'Ambiente',
  musica: 'Música',
};

export const KIND_ICONS: Record<AssetKind, string> = {
  personaje: '🧒',
  animacion: '🏃',
  edificio: '🏫',
  interior: '🛋️',
  tileset: '🧱',
  objeto: '🧸',
  vegetacion: '🌳',
  mobiliario: '🪑',
  icono: '✨',
  interfaz: '🖥️',
  fondo: '🖼️',
  decoracion: '🎀',
  voz: '🗣️',
  dialogo: '💬',
  instruccion: '📢',
  reaccion: '🎉',
  efecto: '🔔',
  ambiente: '🌿',
  musica: '🎵',
};

export const ASSET_STATES = [
  'pendiente',
  'en-generacion',
  'generado',
  'en-revision',
  'aprobado',
  'rechazado',
  'publicado',
  'archivado',
] as const;

export type AssetState = (typeof ASSET_STATES)[number];

export const STATE_LABELS: Record<AssetState, string> = {
  pendiente: 'Pendiente',
  'en-generacion': 'En generación',
  generado: 'Generado',
  'en-revision': 'En revisión',
  aprobado: 'Aprobado',
  rechazado: 'Rechazado',
  publicado: 'Publicado',
  archivado: 'Archivado',
};

const TRANSITIONS: Record<AssetState, readonly AssetState[]> = {
  pendiente: ['en-generacion', 'archivado'],
  'en-generacion': ['generado', 'rechazado'],
  generado: ['en-revision', 'rechazado', 'archivado'],
  'en-revision': ['aprobado', 'rechazado'],
  aprobado: ['publicado', 'archivado'],
  rechazado: ['en-generacion', 'archivado'],
  publicado: ['archivado'],
  archivado: ['pendiente'],
};

export function nextStates(state: AssetState): AssetState[] {
  return [...TRANSITIONS[state]];
}

export function canTransition(from: AssetState, to: AssetState): boolean {
  return TRANSITIONS[from].includes(to);
}

export const AssetKindSchema = z.enum(ASSET_KINDS);
export const MediaTypeSchema = z.enum(MEDIA_TYPES);
export const AssetStateSchema = z.enum(ASSET_STATES);

export const AssetSpecSchema = z.object({
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  transparent: z.boolean().optional(),
  format: z.enum(['png', 'svg', 'wav', 'mp3']),
  frames: z.number().int().positive().optional(),
  durationSeconds: z.number().positive().optional(),
  loop: z.boolean().optional(),
  language: z.string().optional(),
});

export type AssetSpec = z.infer<typeof AssetSpecSchema>;

export const DEFAULT_SPECS: Record<AssetKind, AssetSpec> = {
  personaje: { width: 256, height: 256, transparent: true, format: 'png' },
  animacion: { width: 256, height: 256, transparent: true, format: 'png', frames: 24 },
  edificio: { width: 512, height: 512, transparent: true, format: 'png' },
  interior: { width: 512, height: 512, transparent: true, format: 'png' },
  tileset: { width: 512, height: 512, transparent: true, format: 'png' },
  objeto: { width: 128, height: 128, transparent: true, format: 'png' },
  vegetacion: { width: 256, height: 256, transparent: true, format: 'png' },
  mobiliario: { width: 256, height: 128, transparent: true, format: 'png' },
  icono: { width: 128, height: 128, transparent: true, format: 'png' },
  interfaz: { width: 960, height: 540, transparent: true, format: 'png' },
  fondo: { width: 960, height: 540, format: 'png' },
  decoracion: { width: 128, height: 128, transparent: true, format: 'png' },
  voz: { format: 'wav', durationSeconds: 3, language: 'es-MX' },
  dialogo: { format: 'wav', durationSeconds: 6, language: 'es-MX' },
  instruccion: { format: 'wav', durationSeconds: 4, language: 'es-MX' },
  reaccion: { format: 'wav', durationSeconds: 2, language: 'es-MX' },
  efecto: { format: 'wav', durationSeconds: 1 },
  ambiente: { format: 'wav', durationSeconds: 12, loop: true },
  musica: { format: 'wav', durationSeconds: 12, loop: true },
};

export const AssetVersionSchema = z.object({
  version: z.number().int().positive(),
  createdAt: z.string().min(1),
  note: z.string(),
  fileProcessed: z.string().min(1),
});

export type AssetVersion = z.infer<typeof AssetVersionSchema>;

export const AssetRecordSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  kind: AssetKindSchema,
  media: MediaTypeSchema,
  description: z.string(),
  spec: AssetSpecSchema,
  state: AssetStateSchema,
  provider: z.string().nullable(),
  model: z.string().nullable(),
  prompt: z.string(),
  references: z.array(z.string()),
  generatedAt: z.string().nullable(),
  version: z.number().int().positive(),
  license: z.string(),
  provenance: z.string(),
  fileOriginal: z.string().nullable(),
  fileProcessed: z.string().nullable(),
  gameLocation: z.string(),
  notes: z.string(),
  versions: z.array(AssetVersionSchema),
  updatedAt: z.string().min(1),
});

export type AssetRecord = z.infer<typeof AssetRecordSchema>;

export const JOB_STATUSES = ['en-cola', 'en-proceso', 'completado', 'error'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  'en-cola': 'En cola',
  'en-proceso': 'En proceso',
  completado: 'Completado',
  error: 'Error',
};

export const AssetJobSchema = z.object({
  id: z.string().min(1),
  assetId: z.string().min(1),
  assetName: z.string().min(1),
  provider: z.string().min(1),
  model: z.string(),
  media: MediaTypeSchema,
  status: z.enum(JOB_STATUSES),
  prompt: z.string(),
  credits: z.number().nonnegative(),
  estimatedCostMxn: z.number().nonnegative(),
  durationMs: z.number().nonnegative().nullable(),
  createdAt: z.string().min(1),
  finishedAt: z.string().nullable(),
  message: z.string(),
  error: z.string().nullable(),
});

export type AssetJob = z.infer<typeof AssetJobSchema>;

export const CostEntrySchema = z.object({
  id: z.string().min(1),
  jobId: z.string().min(1),
  provider: z.string().min(1),
  media: MediaTypeSchema,
  credits: z.number().nonnegative(),
  estimatedCostMxn: z.number().nonnegative(),
  durationMs: z.number().nonnegative(),
  outcome: z.enum(['completado', 'error']),
  createdAt: z.string().min(1),
});

export type CostEntry = z.infer<typeof CostEntrySchema>;

export const ValidationIssueSchema = z.object({
  code: z.string().min(1),
  level: z.enum(['error', 'warning', 'info']),
  message: z.string().min(1),
});

export type ValidationIssue = z.infer<typeof ValidationIssueSchema>;

export const ValidationReportSchema = z.object({
  assetId: z.string().min(1),
  checkedAt: z.string().min(1),
  ok: z.boolean(),
  issues: z.array(ValidationIssueSchema),
  details: z
    .object({
      width: z.number().positive().nullable().optional(),
      height: z.number().positive().nullable().optional(),
      transparent: z.boolean().nullable().optional(),
      durationSeconds: z.number().positive().nullable().optional(),
      format: z.string().optional(),
    })
    .optional(),
});

export type ValidationReport = z.infer<typeof ValidationReportSchema>;

export const BibleScopeSchema = z.enum(['visual', 'audio']);

export const BibleRuleSchema = z.object({
  id: z.string().min(1),
  scope: BibleScopeSchema,
  title: z.string().min(1),
  rule: z.string().min(1),
  mandatory: z.boolean(),
});

export type BibleRule = z.infer<typeof BibleRuleSchema>;

export const PromptTemplateSchema = z.object({
  id: z.string().min(1),
  scope: BibleScopeSchema,
  title: z.string().min(1),
  template: z.string().min(1),
  negativePrompt: z.string(),
});

export type PromptTemplate = z.infer<typeof PromptTemplateSchema>;

export const AssetPackageEntrySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  kind: AssetKindSchema,
  media: MediaTypeSchema,
  file: z.string().min(1),
  gameLocation: z.string().min(1),
  // Texto exacto que pronuncia el clip; permite que el juego lo busque sin voz del navegador.
  text: z.string().min(1).optional(),
  version: z.number().int().positive(),
  license: z.string().min(1),
  provenance: z.string().min(1),
  checksum: z.string().min(1),
  spec: AssetSpecSchema,
});

export const AssetPackageManifestSchema = z.object({
  schemaVersion: z.literal(1),
  game: z.literal('aventura-modelo'),
  generatedAt: z.string().min(1),
  totals: z.object({ assets: z.number().int().nonnegative() }),
  entries: z.array(AssetPackageEntrySchema),
});

export type AssetPackageManifest = z.infer<typeof AssetPackageManifestSchema>;

export const ART_DIRECTION_ES =
  'Ilustración gouache cálida de libro infantil mexicano: 2D hecha a mano, formas redondeadas y amables, contorno entintado con calidez, textura de papel visible, rellenos planos de gouache con sombreado suave de pincel y luz dorada de tarde. Paleta: verde profundo #0E3B43, crema cálida #F7EBD6, cempasúchil #F2A93B, coral #E2685A, verde hoja #4E9B68 y azul cielo #A8D8E8. Encantadora y específica, con carácter editorial; no clipart genérico, no 3D, no plástico brillante, sin neón.';

export const ART_DIRECTION_EN =
  'Cozy Mexican storybook gouache for a preschool game: hand-painted 2D, rounded friendly shapes, warm fine ink outlines, visible paper grain, flat gouache fills with soft brush shading, golden-hour light. Palette: deep teal #0E3B43, warm cream #F7EBD6, marigold #F2A93B, coral #E2685A, leaf green #4E9B68, sky blue #A8D8E8. Charming editorial children’s-book specificity; not generic clipart, not 3D, not glossy plastic, no neon.';

export const ART_PALETTE: ReadonlyArray<{ name: string; hex: string }> = [
  { name: 'Verde profundo', hex: '#0E3B43' },
  { name: 'Crema cálida', hex: '#F7EBD6' },
  { name: 'Cempasúchil', hex: '#F2A93B' },
  { name: 'Coral', hex: '#E2685A' },
  { name: 'Verde hoja', hex: '#4E9B68' },
  { name: 'Azul cielo', hex: '#A8D8E8' },
];

export const DEFAULT_PROMPT_TEMPLATES: PromptTemplate[] = [
  {
    id: 'visual-personaje',
    scope: 'visual',
    title: 'Personaje infantil',
    template: `Personaje infantil 2D con perspectiva top-down, cuerpo completo, fondo transparente, contornos consistentes y sombras suaves. Si es alumno, viste únicamente el uniforme escolar: short o falda short azul y blusa o playera azul o blanca; sin otros colores ni prendas. ${ART_DIRECTION_ES} Sin texto dentro de la imagen. Nombre: {{name}}. Descripción: {{description}}. Especificación: {{spec}}. Ubicación prevista en el juego: {{gameLocation}}.`,
    negativePrompt: 'texto, logotipos, marcas de agua, fotorrealismo, violencia, fondos opacos',
  },
  {
    id: 'visual-escenario',
    scope: 'visual',
    title: 'Escenario modular',
    template: `Recurso modular 2D con perspectiva top-down para construir escenarios por capas, iluminación uniforme y sombras suaves. ${ART_DIRECTION_ES} Sin texto dentro de la imagen. Nombre: {{name}}. Descripción: {{description}}. Especificación: {{spec}}. Ubicación prevista: {{gameLocation}}.`,
    negativePrompt: 'escena completa, texto, logotipos, marcas de agua, fotorrealismo',
  },
  {
    id: 'visual-objeto',
    scope: 'visual',
    title: 'Objeto, mobiliario o interfaz',
    template: `Objeto 2D top-down con fondo transparente, escala coherente con personajes infantiles y contornos consistentes. ${ART_DIRECTION_ES} Sin texto generado dentro de la imagen. Nombre: {{name}}. Descripción: {{description}}. Especificación: {{spec}}. Ubicación prevista: {{gameLocation}}.`,
    negativePrompt: 'texto, logotipos, marcas de agua, fotorrealismo, sombras duras',
  },
  {
    id: 'audio-voz',
    scope: 'audio',
    title: 'Voz de personaje',
    template:
      'Voz cálida y clara en {{language}} para un personaje de kínder. Interpretación amable, ritmo pausado, pronunciación nítida, sin ruido de fondo. Texto: «{{description}}». Duración objetivo: {{duration}} segundos.',
    negativePrompt: 'ruido, música de fondo, voces superpuestas, gritos',
  },
  {
    id: 'audio-efecto',
    scope: 'audio',
    title: 'Efecto o ambiente',
    template:
      'Diseño sonoro breve y limpio para videojuego infantil: {{description}}. Normalizado en volumen, sin frecuencias agresivas, duración objetivo {{duration}} segundos. Uso previsto: {{gameLocation}}.',
    negativePrompt: 'ruido excesivo, estridencia, audio distorsionado',
  },
];

export const DEFAULT_BIBLE_RULES: BibleRule[] = [
  {
    id: 'vis-cartoon',
    scope: 'visual',
    title: 'Gouache cálido de libro infantil',
    rule: `${ART_DIRECTION_ES} Mantener esta dirección en todos los recursos para que el juego no parezca clipart genérico.`,
    mandatory: true,
  },
  {
    id: 'vis-light',
    scope: 'visual',
    title: 'Iluminación y sombras',
    rule: 'Luz dorada suave y sombras cálidas; evitar sombras duras, luz plana de estudio o direcciones de luz contradictorias.',
    mandatory: true,
  },
  {
    id: 'vis-scale',
    scope: 'visual',
    title: 'Escala coherente',
    rule: 'Mantener proporciones entre personajes, mobiliario, edificios y vegetación según la biblia de escala.',
    mandatory: true,
  },
  {
    id: 'vis-alpha',
    scope: 'visual',
    title: 'Transparencia para sprites',
    rule: 'Personajes, objetos, vegetación, mobiliario e iconos se exportan con canal alfa y sin fondo.',
    mandatory: true,
  },
  {
    id: 'vis-text',
    scope: 'visual',
    title: 'Sin texto generado',
    rule: 'Ninguna imagen generada debe incluir texto, logotipos ni marcas de agua; los textos se agregan en el juego.',
    mandatory: true,
  },
  {
    id: 'vis-modular',
    scope: 'visual',
    title: 'Escenarios modulares',
    rule: 'No generar escenarios completos: usar tilesets, edificios modulares, objetos y capas de profundidad.',
    mandatory: true,
  },
  {
    id: 'vis-identity',
    scope: 'visual',
    title: 'Identidad de la escuela',
    rule: 'La arquitectura y los espacios se inspiran en las referencias de la Escuela Modelo de Mérida.',
    mandatory: false,
  },
  {
    id: 'vis-characters',
    scope: 'visual',
    title: 'Identidad de personajes',
    rule: 'Las animaciones conservan proporciones, colores, vestimenta, rasgos, accesorios y referencias maestras aprobadas.',
    mandatory: true,
  },
  {
    id: 'vis-uniform',
    scope: 'visual',
    title: 'Uniforme escolar',
    rule: 'Los alumnos solo visten el uniforme de la Escuela Modelo: short o falda short azul; blusa o playera azul o blanca. No se permiten otros colores, vestidos ni prendas en alumnos. Las maestras usan vestido o blusa profesional, no uniforme de alumno.',
    mandatory: true,
  },
  {
    id: 'aud-clear',
    scope: 'audio',
    title: 'Claridad educativa',
    rule: 'Voces e instrucciones claras, comprensibles, breves y adecuadas para niños de 5 años.',
    mandatory: true,
  },
  {
    id: 'aud-noise',
    scope: 'audio',
    title: 'Sin ruido excesivo',
    rule: 'Evitar ruido de fondo, saturación, frecuencias agresivas y efectos que distraigan del aprendizaje.',
    mandatory: true,
  },
  {
    id: 'aud-normalize',
    scope: 'audio',
    title: 'Volumen normalizado',
    rule: 'Todos los recursos se normalizan y recortan silencios antes de aprobarse.',
    mandatory: true,
  },
  {
    id: 'aud-voice',
    scope: 'audio',
    title: 'Consistencia de voz',
    rule: 'Cada personaje conserva idioma, velocidad, pronunciación y perfil de voz entre generaciones.',
    mandatory: true,
  },
  {
    id: 'aud-format',
    scope: 'audio',
    title: 'Formatos de exportación',
    rule: 'Exportar WAV o MP3, con versiones optimizadas y metadatos registrados.',
    mandatory: true,
  },
  {
    id: 'aud-license',
    scope: 'audio',
    title: 'Licencias compatibles',
    rule: 'Registrar licencia y procedencia de cada recurso; usar planes gratuitos y bibliotecas compatibles.',
    mandatory: true,
  },
];

function formatSpec(spec: AssetSpec): string {
  const parts: string[] = [];
  if (spec.width && spec.height) parts.push(`${spec.width}×${spec.height} px`);
  if (spec.frames) parts.push(`${spec.frames} cuadros`);
  if (spec.transparent) parts.push('fondo transparente');
  if (spec.durationSeconds) parts.push(`${spec.durationSeconds} s`);
  if (spec.loop) parts.push('en bucle');
  parts.push(spec.format.toUpperCase());
  return parts.join(', ');
}

export function specLabel(spec: AssetSpec): string {
  return formatSpec(spec);
}

export function selectPromptTemplate(asset: Pick<AssetRecord, 'kind' | 'media'>): PromptTemplate {
  if (asset.media === 'audio') {
    if (asset.kind === 'voz' || asset.kind === 'dialogo' || asset.kind === 'instruccion') {
      return DEFAULT_PROMPT_TEMPLATES.find((template) => template.id === 'audio-voz')!;
    }
    return DEFAULT_PROMPT_TEMPLATES.find((template) => template.id === 'audio-efecto')!;
  }
  if (asset.kind === 'personaje' || asset.kind === 'animacion') {
    return DEFAULT_PROMPT_TEMPLATES.find((template) => template.id === 'visual-personaje')!;
  }
  if (
    asset.kind === 'edificio' ||
    asset.kind === 'interior' ||
    asset.kind === 'tileset' ||
    asset.kind === 'fondo' ||
    asset.kind === 'decoracion'
  ) {
    return DEFAULT_PROMPT_TEMPLATES.find((template) => template.id === 'visual-escenario')!;
  }
  return DEFAULT_PROMPT_TEMPLATES.find((template) => template.id === 'visual-objeto')!;
}

export function renderPrompt(template: string, asset: Pick<AssetRecord, 'name' | 'description' | 'spec' | 'gameLocation'>): string {
  const values: Record<string, string> = {
    name: asset.name,
    description: asset.description,
    spec: formatSpec(asset.spec),
    gameLocation: asset.gameLocation,
    language: asset.spec.language ?? 'es-MX',
    duration: asset.spec.durationSeconds ? String(asset.spec.durationSeconds) : 'breve',
  };
  return template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match).trim();
}

export function promptForAsset(asset: Pick<AssetRecord, 'name' | 'description' | 'spec' | 'gameLocation' | 'kind' | 'media'>): string {
  return renderPrompt(selectPromptTemplate(asset).template, asset);
}

export function metadataIssues(asset: Pick<AssetRecord, 'gameLocation' | 'license' | 'provenance' | 'prompt'>): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!asset.license.trim()) {
    issues.push({ code: 'license-missing', level: 'error', message: 'Falta registrar la licencia del recurso.' });
  }
  if (!asset.provenance.trim()) {
    issues.push({ code: 'provenance-missing', level: 'error', message: 'Falta registrar la procedencia del recurso.' });
  }
  if (!asset.prompt.trim()) {
    issues.push({ code: 'prompt-missing', level: 'warning', message: 'El recurso no tiene prompt registrado.' });
  }
  if (!asset.gameLocation.startsWith('assets/')) {
    issues.push({
      code: 'game-location',
      level: 'error',
      message: 'La ubicación dentro del juego debe comenzar con «assets/».',
    });
  }
  return issues;
}

export interface FileFindings {
  width?: number | null;
  height?: number | null;
  transparent?: boolean | null;
  durationSeconds?: number | null;
  format?: string;
}

export function buildValidationReport(
  asset: Pick<AssetRecord, 'id' | 'kind' | 'media' | 'spec' | 'gameLocation' | 'license' | 'provenance' | 'prompt'>,
  findings: FileFindings,
  checkedAt = new Date().toISOString(),
): ValidationReport {
  const issues = metadataIssues(asset);

  if (asset.media === 'imagen') {
    if (!findings.width || !findings.height) {
      issues.push({ code: 'image-decode', level: 'error', message: 'No se pudieron leer las dimensiones de la imagen.' });
    } else {
      if (asset.spec.width && findings.width !== asset.spec.width) {
        issues.push({
          code: 'image-width',
          level: 'error',
          message: `Ancho ${findings.width}px; la especificación pide ${asset.spec.width}px.`,
        });
      }
      if (asset.spec.height && findings.height !== asset.spec.height) {
        issues.push({
          code: 'image-height',
          level: 'error',
          message: `Alto ${findings.height}px; la especificación pide ${asset.spec.height}px.`,
        });
      }
      if (asset.spec.transparent && findings.transparent === false) {
        issues.push({
          code: 'image-alpha',
          level: 'error',
          message: 'La especificación exige transparencia y la imagen no tiene canal alfa.',
        });
      }
    }
  } else {
    if (!findings.durationSeconds || findings.durationSeconds <= 0) {
      issues.push({ code: 'audio-decode', level: 'error', message: 'No se pudo leer la duración del audio.' });
    } else {
      if (asset.spec.durationSeconds) {
        const delta = Math.abs(findings.durationSeconds - asset.spec.durationSeconds);
        if (delta > 0.4) {
          issues.push({
            code: 'audio-duration',
            level: 'warning',
            message: `Duración ${findings.durationSeconds.toFixed(2)} s; la especificación pide ${asset.spec.durationSeconds} s.`,
          });
        }
      }
      if (findings.durationSeconds > 20) {
        issues.push({
          code: 'audio-long',
          level: 'warning',
          message: 'El audio supera 20 segundos; revisar que sea breve y adecuado para la edad.',
        });
      }
    }
  }

  if (findings.format && findings.format.toLowerCase() !== asset.spec.format) {
    issues.push({
      code: 'format',
      level: 'error',
      message: `Formato ${findings.format.toUpperCase()}; la especificación pide ${asset.spec.format.toUpperCase()}.`,
    });
  }

  return ValidationReportSchema.parse({
    assetId: asset.id,
    checkedAt,
    ok: !issues.some((issue) => issue.level === 'error'),
    issues,
    details: {
      width: findings.width ?? null,
      height: findings.height ?? null,
      transparent: findings.transparent ?? null,
      durationSeconds: findings.durationSeconds ?? null,
      format: findings.format,
    },
  });
}

export interface WavInfo {
  durationSeconds: number;
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
}

export function inspectWav(bytes: Uint8Array): WavInfo | null {
  if (bytes.length < 44) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  const wave = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  if (riff !== 'RIFF' || wave !== 'WAVE') return null;
  let offset = 12;
  let sampleRate = 0;
  let channels = 0;
  let bitsPerSample = 0;
  let byteRate = 0;
  let dataSize = 0;
  while (offset + 8 <= bytes.length) {
    const chunkId = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3],
    );
    const chunkSize = view.getUint32(offset + 4, true);
    const body = offset + 8;
    if (chunkId === 'fmt ' && body + 16 <= bytes.length) {
      channels = view.getUint16(body + 2, true);
      sampleRate = view.getUint32(body + 4, true);
      byteRate = view.getUint32(body + 8, true);
      bitsPerSample = view.getUint16(body + 14, true);
    } else if (chunkId === 'data') {
      dataSize = Math.min(chunkSize, bytes.length - body);
      break;
    }
    offset = body + chunkSize + (chunkSize % 2);
  }
  if (!sampleRate || !byteRate || !dataSize) return null;
  return {
    durationSeconds: dataSize / byteRate,
    sampleRate,
    channels,
    bitsPerSample,
  };
}

export function checksum(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export function buildManifest(
  assets: AssetRecord[],
  generatedAt = new Date().toISOString(),
): AssetPackageManifest {
  const eligible = assets.filter(
    (asset) =>
      (asset.state === 'aprobado' || asset.state === 'publicado') && asset.fileProcessed,
  );
  return AssetPackageManifestSchema.parse({
    schemaVersion: 1,
    game: 'aventura-modelo',
    generatedAt,
    totals: { assets: eligible.length },
    entries: eligible.map((asset) => ({
      id: asset.id,
      name: asset.name,
      kind: asset.kind,
      media: asset.media,
      file: asset.fileProcessed!,
      gameLocation: asset.gameLocation,
      text: asset.media === 'audio' ? asset.description.trim() || undefined : undefined,
      version: asset.version,
      license: asset.license,
      provenance: asset.provenance,
      checksum: checksum(asset.fileProcessed!),
      spec: asset.spec,
    })),
  });
}

export interface ProviderCostSummary {
  provider: string;
  jobs: number;
  errors: number;
  credits: number;
  estimatedCostMxn: number;
  durationMs: number;
}

export interface CostSummary {
  jobs: number;
  errors: number;
  credits: number;
  estimatedCostMxn: number;
  durationMs: number;
  approved: number;
  rejected: number;
  perProvider: ProviderCostSummary[];
}

export function summarizeCosts(jobs: AssetJob[], assets: AssetRecord[]): CostSummary {
  const perProvider = new Map<string, ProviderCostSummary>();
  let credits = 0;
  let estimatedCostMxn = 0;
  let durationMs = 0;
  let errors = 0;
  for (const job of jobs) {
    const entry =
      perProvider.get(job.provider) ??
      {
        provider: job.provider,
        jobs: 0,
        errors: 0,
        credits: 0,
        estimatedCostMxn: 0,
        durationMs: 0,
      };
    entry.jobs += 1;
    entry.credits += job.credits;
    entry.estimatedCostMxn += job.estimatedCostMxn;
    entry.durationMs += job.durationMs ?? 0;
    if (job.status === 'error') {
      entry.errors += 1;
      errors += 1;
    }
    credits += job.credits;
    estimatedCostMxn += job.estimatedCostMxn;
    durationMs += job.durationMs ?? 0;
    perProvider.set(job.provider, entry);
  }
  return {
    jobs: jobs.length,
    errors,
    credits,
    estimatedCostMxn,
    durationMs,
    approved: assets.filter((asset) => asset.state === 'aprobado' || asset.state === 'publicado').length,
    rejected: assets.filter((asset) => asset.state === 'rechazado').length,
    perProvider: [...perProvider.values()].sort((a, b) => b.jobs - a.jobs),
  };
}
