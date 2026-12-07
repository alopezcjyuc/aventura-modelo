import { z } from 'zod';
import { CharacterIdSchema, CustomizationSchema } from '@aventura/shared-types';
import {
  ProtagonistSchema,
  STORY_PAGE_COUNT,
  STORY_TITLE_MAX,
  StoryLengthSchema,
  StoryLessonSchema,
  StoryThemeSchema,
} from './themes';

export const ProfileKeySchema = z.string().regex(/^[A-Za-z0-9_-]{16,128}$/);

export const StoryPageSchema = z.object({
  index: z.number().int().min(0).max(6),
  text: z.string().min(1).max(800),
  sceneId: z.string().min(1).max(60),
  audioKey: z.string().min(1).max(128).nullable().optional(),
});
export type StoryPage = z.infer<typeof StoryPageSchema>;

export const StoryRecordSchema = z.object({
  id: z.string().min(1).max(64),
  profileId: z.string().min(1).max(64),
  title: z.string().min(1).max(STORY_TITLE_MAX),
  theme: StoryThemeSchema,
  lesson: StoryLessonSchema,
  companionId: z.string().min(1).max(40).nullable(),
  protagonist: ProtagonistSchema,
  mascot: z.object({
    characterId: CharacterIdSchema,
    customization: CustomizationSchema,
  }),
  pages: z.array(StoryPageSchema).min(5).max(7),
  coverKey: z.string().min(1).max(128).nullable(),
  source: z.enum(['ai', 'template', 'classic']),
  model: z.string().min(1).max(120).nullable(),
  moderation: z.enum(['ok', 'fallback']),
  createdAt: z.number().int(),
  updatedAt: z.number().int(),
  deletedAt: z.number().int().optional(),
});
export type StoryRecord = z.infer<typeof StoryRecordSchema>;

export const STORY_MEDIA_MAX_DATA_URL = 8_100_000;

export const StoryMediaRecordSchema = z.object({
  id: z.string().min(1).max(128),
  storyId: z.string().min(1).max(64),
  kind: z.enum(['image', 'audio']),
  pageIndex: z.number().int().min(0).max(6).nullable(),
  mime: z.string().min(1).max(80),
  createdAt: z.number().int(),
  // Portadas generadas: data URL guardada solo en este dispositivo.
  dataUrl: z
    .string()
    .max(STORY_MEDIA_MAX_DATA_URL)
    .regex(/^data:image\/(png|jpeg);base64,/)
    .optional(),
});
export type StoryMediaRecord = z.infer<typeof StoryMediaRecordSchema>;

export const SyncStateSchema = z.object({
  id: z.literal('family'),
  familyId: z.string().min(1).max(64).nullable(),
  deviceId: z.string().min(1).max(64),
  lastPulledAt: z.number().int(),
  lastPushedAt: z.number().int(),
  codeHash: z.string().min(1).max(128).nullable(),
});
export type SyncState = z.infer<typeof SyncStateSchema>;

export const GenerateStoryRequestSchema = z
  .object({
    theme: StoryThemeSchema,
    lesson: StoryLessonSchema,
    companionId: z.string().min(1).max(40).nullable(),
    protagonist: ProtagonistSchema,
    length: StoryLengthSchema,
    sceneIds: z.array(z.string().min(1).max(60)).min(5).max(7),
    profileKey: ProfileKeySchema,
    familyId: z.string().min(1).max(64).nullable(),
  })
  .superRefine((value, context) => {
    const expected = STORY_PAGE_COUNT[value.length];
    if (value.sceneIds.length !== expected) {
      context.addIssue({
        code: 'custom',
        path: ['sceneIds'],
        message: `La duración ${value.length} requiere ${expected} escenas.`,
      });
    }
    if (new Set(value.sceneIds).size !== value.sceneIds.length) {
      context.addIssue({
        code: 'custom',
        path: ['sceneIds'],
        message: 'Las escenas no deben repetirse.',
      });
    }
  });
export type GenerateStoryRequest = z.infer<typeof GenerateStoryRequestSchema>;

export const GeneratedStoryPageSchema = z.object({
  index: z.number().int().min(0).max(6),
  text: z.string().min(1).max(800),
  sceneId: z.string().min(1).max(60),
});
export type GeneratedStoryPage = z.infer<typeof GeneratedStoryPageSchema>;

export const GeneratedStorySchema = z.object({
  title: z.string().min(1).max(STORY_TITLE_MAX),
  pages: z.array(GeneratedStoryPageSchema).min(5).max(7),
});
export type GeneratedStory = z.infer<typeof GeneratedStorySchema>;

export const StoryQuotaSchema = z.object({
  allowed: z.boolean(),
  reason: z.enum(['ok', 'daily', 'weekly']),
  today: z.number().int().min(0),
  week: z.number().int().min(0),
  perDay: z.number().int().min(1),
  perWeek: z.number().int().min(1),
  timeZone: z.string().min(1),
  nextAvailableAt: z.number().int().nullable(),
});
export type StoryQuota = z.infer<typeof StoryQuotaSchema>;

export const GenerateStoryResponseSchema = z.object({
  storyId: z.string().min(1).max(64),
  title: z.string().min(1).max(STORY_TITLE_MAX),
  pages: z.array(GeneratedStoryPageSchema).min(5).max(7),
  model: z.string().min(1).max(120),
  source: z.enum(['ai', 'template']),
  moderation: z.enum(['ok', 'fallback']),
  quota: StoryQuotaSchema,
});
export type GenerateStoryResponse = z.infer<typeof GenerateStoryResponseSchema>;

export const COVER_MAX_BASE64 = 8_000_000;

export const CoverRequestSchema = z.object({
  storyId: z.string().min(1).max(64),
  theme: StoryThemeSchema,
  sceneId: z.string().min(1).max(60),
  mascotRef: z.string().min(100).max(COVER_MAX_BASE64).regex(/^[A-Za-z0-9+/=]+$/),
});
export type CoverRequest = z.infer<typeof CoverRequestSchema>;

export const CoverResponseSchema = z.object({
  image: z.string().min(100).max(COVER_MAX_BASE64),
  mime: z.enum(['image/png', 'image/jpeg']),
  model: z.string().min(1).max(120),
});
export type CoverResponse = z.infer<typeof CoverResponseSchema>;

export const MascotRequestSchema = z.object({
  characterId: CharacterIdSchema,
  description: z.string().min(10).max(600),
});
export type MascotRequest = z.infer<typeof MascotRequestSchema>;

export const MascotResponseSchema = z.object({
  image: z.string().min(100).max(COVER_MAX_BASE64),
  mime: z.literal('image/png'),
  model: z.string().min(1).max(120),
});
export type MascotResponse = z.infer<typeof MascotResponseSchema>;

export const TtsRequestSchema = z.object({
  text: z.string().min(1).max(800),
  voiceId: z.string().regex(/^[A-Za-z0-9]{10,40}$/),
  lang: z.literal('es-MX').default('es-MX'),
  storyId: z.string().min(1).max(64).optional(),
});
export type TtsRequest = z.infer<typeof TtsRequestSchema>;

export const TtsResponseSchema = z.object({
  audio: z.string().min(100),
  mime: z.literal('audio/wav'),
  cacheKey: z.string().min(1).max(128),
  model: z.string().min(1).max(120),
});
export type TtsResponse = z.infer<typeof TtsResponseSchema>;

export const FAMILY_CODE_WORDS = 6;
export const FAMILY_CODE_DIGITS = 4;
export const FamilyCodeSchema = z.string().regex(/^[a-z]{3,10}(-[a-z]{3,10}){5}-\d{4}$/);

// El código nunca sale del dispositivo: al Worker solo viaja su hash SHA-256.
export const FamilyCodeHashSchema = z.string().regex(/^[a-f0-9]{64}$/);

export const FamilyCreateRequestSchema = z.object({
  codeHash: FamilyCodeHashSchema,
  deviceId: z.string().min(16).max(64).optional(),
});
export type FamilyCreateRequest = z.infer<typeof FamilyCreateRequestSchema>;

export const FamilyCreateResponseSchema = z.object({
  familyId: z.string().min(1).max(64),
  deviceId: z.string().min(16).max(64),
  deviceToken: z.string().min(32).max(256),
});
export type FamilyCreateResponse = z.infer<typeof FamilyCreateResponseSchema>;

export const FamilyLinkRequestSchema = z.object({
  codeHash: FamilyCodeHashSchema,
  deviceId: z.string().min(16).max(64),
});
export type FamilyLinkRequest = z.infer<typeof FamilyLinkRequestSchema>;

export const FamilyLinkResponseSchema = z.object({
  familyId: z.string().min(1).max(64),
  deviceId: z.string().min(16).max(64),
  deviceToken: z.string().min(32).max(256),
});
export type FamilyLinkResponse = z.infer<typeof FamilyLinkResponseSchema>;

export const FamilyRotateRequestSchema = z.object({
  codeHash: FamilyCodeHashSchema,
});
export type FamilyRotateRequest = z.infer<typeof FamilyRotateRequestSchema>;

export const FamilyRotateResponseSchema = z.object({
  rotatedAt: z.number().int(),
});
export type FamilyRotateResponse = z.infer<typeof FamilyRotateResponseSchema>;

export const FamilyLeaveResponseSchema = z.object({
  releasedAt: z.number().int(),
});
export type FamilyLeaveResponse = z.infer<typeof FamilyLeaveResponseSchema>;

export const SYNC_ENTITIES = [
  'profiles',
  'skillProgress',
  'attempts',
  'playerMissions',
  'playerInventory',
  'stories',
] as const;
export const SyncEntitySchema = z.enum(SYNC_ENTITIES);
export type SyncEntity = z.infer<typeof SyncEntitySchema>;

export const SyncRecordSchema = z.object({
  entity: SyncEntitySchema,
  id: z.string().min(1).max(128),
  updatedAt: z.number().int().min(0),
  deleted: z.boolean(),
  ciphertext: z.string().min(1).max(2_000_000),
});
export type SyncRecord = z.infer<typeof SyncRecordSchema>;

export const SyncPushRequestSchema = z.object({
  familyId: z.string().min(1).max(64),
  deviceId: z.string().min(1).max(64),
  records: z.array(SyncRecordSchema).min(1).max(500),
});
export type SyncPushRequest = z.infer<typeof SyncPushRequestSchema>;

export const SyncPushResponseSchema = z.object({
  accepted: z.number().int().min(0),
  serverTime: z.number().int(),
});
export type SyncPushResponse = z.infer<typeof SyncPushResponseSchema>;

export const SyncPullQuerySchema = z.object({
  since: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(500).default(200),
});
export type SyncPullQuery = z.infer<typeof SyncPullQuerySchema>;

export const SyncPullResponseSchema = z.object({
  records: z.array(SyncRecordSchema),
  serverTime: z.number().int(),
  hasMore: z.boolean(),
});
export type SyncPullResponse = z.infer<typeof SyncPullResponseSchema>;
