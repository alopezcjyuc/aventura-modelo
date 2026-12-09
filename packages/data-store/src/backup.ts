import { z } from 'zod';
import type { Backup, PlayerProfile, RestoreSummary } from '@aventura/shared-types';
import { BackupSchema, DEFAULT_SETTINGS, MinigameSessionSchema, repairSkillStatus } from '@aventura/shared-types';
import {
  StoryMediaRecordSchema,
  StoryRecordSchema,
} from '@aventura/story-contracts';
import { getDb, initStorage, normalizeSkillProgress } from './db';

const StoryEventBackupSchema = z.object({
  id: z.number().int().optional(),
  storyId: z.string(),
  profileId: z.string(),
  kind: z.enum(['created', 'read']),
  at: z.number().int(),
});

// Los respaldos anteriores traían 'lua' y 'teo' como personaje base.
function migrateLegacyCharacters(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw;
  const backup = raw as { profiles?: unknown };
  if (!Array.isArray(backup.profiles)) return raw;
  const legacy: Record<string, PlayerProfile['characterId']> = { lua: 'nina', teo: 'nino' };
  return {
    ...backup,
    profiles: backup.profiles.map((profile) => {
      if (!profile || typeof profile !== 'object') return profile;
      const characterId = (profile as { characterId?: unknown }).characterId;
      if (typeof characterId !== 'string' || !Object.prototype.hasOwnProperty.call(legacy, characterId)) {
        return profile;
      }
      return { ...profile, characterId: legacy[characterId] };
    }),
  };
}

// Los respaldos anteriores guardaban tres estados de habilidad y sin estos arreglos.
function migrateLegacySkillStatuses(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw;
  const backup = raw as { skillProgress?: unknown };
  if (!Array.isArray(backup.skillProgress)) return raw;
  return {
    ...backup,
    skillProgress: backup.skillProgress.map((entry) => {
      if (!entry || typeof entry !== 'object') return entry;
      const row = entry as Record<string, unknown>;
      const attempts = typeof row.attempts === 'number' ? row.attempts : 0;
      return {
        sessionDates: [],
        recentAttempts: [],
        ...row,
        status: repairSkillStatus(row.status, attempts),
      };
    }),
  };
}

export async function exportBackup(): Promise<Backup> {
  const db = getDb();
  const [
    profiles,
    skillProgress,
    attempts,
    minigameSessions,
    playerMissions,
    playerInventory,
    settings,
    stories,
    storyMedia,
    storyEvents,
  ] = await Promise.all([
    db.profiles.toArray(),
    db.skillProgress.toArray(),
    db.attempts.toArray(),
    db.minigameSessions.toArray(),
    db.playerMissions.toArray(),
    db.playerInventory.toArray(),
    db.settings.toArray(),
    db.stories.toArray(),
    db.storyMedia.toArray(),
    db.storyEvents.toArray(),
  ]);

  return BackupSchema.parse({
    app: 'aventura-modelo',
    version: 1,
    exportedAt: Date.now(),
    profiles,
    skillProgress: skillProgress.map(normalizeSkillProgress),
    attempts,
    minigameSessions,
    playerMissions,
    playerInventory,
    settings,
    stories,
    storyMedia,
    storyEvents,
  });
}

export function backupToJson(backup: Backup): string {
  return JSON.stringify(backup, null, 2);
}

export async function importBackup(raw: unknown): Promise<RestoreSummary> {
  const backup = BackupSchema.parse(migrateLegacySkillStatuses(migrateLegacyCharacters(raw)));
  const stories = z.array(StoryRecordSchema).parse(backup.stories ?? []);
  const storyMedia = z.array(StoryMediaRecordSchema).parse(backup.storyMedia ?? []);
  const storyEvents = z.array(StoryEventBackupSchema).parse(backup.storyEvents ?? []);
  const minigameSessions = z.array(MinigameSessionSchema).parse(backup.minigameSessions ?? []);
  const db = getDb();

  await db.transaction(
    'rw',
    [
      db.profiles,
      db.skillProgress,
      db.attempts,
      db.minigameSessions,
      db.playerMissions,
      db.playerInventory,
      db.settings,
      db.stories,
      db.storyMedia,
      db.storyEvents,
    ],
    async () => {
      await db.profiles.clear();
      await db.skillProgress.clear();
      await db.attempts.clear();
      await db.minigameSessions.clear();
      await db.playerMissions.clear();
      await db.playerInventory.clear();
      await db.settings.clear();
      await db.stories.clear();
      await db.storyMedia.clear();
      await db.storyEvents.clear();

      if (backup.profiles.length > 0) await db.profiles.bulkAdd(backup.profiles);
      if (backup.skillProgress.length > 0) await db.skillProgress.bulkAdd(backup.skillProgress);
      if (backup.attempts.length > 0) await db.attempts.bulkAdd(backup.attempts);
      if (minigameSessions.length > 0) await db.minigameSessions.bulkAdd(minigameSessions);
      if (backup.playerMissions.length > 0) await db.playerMissions.bulkAdd(backup.playerMissions);
      if (backup.playerInventory.length > 0) await db.playerInventory.bulkAdd(backup.playerInventory);
      if (stories.length > 0) await db.stories.bulkAdd(stories);
      if (storyMedia.length > 0) await db.storyMedia.bulkAdd(storyMedia);
      if (storyEvents.length > 0) await db.storyEvents.bulkAdd(storyEvents);
      await db.settings.bulkAdd(backup.settings.length > 0 ? backup.settings : [{ ...DEFAULT_SETTINGS }]);
    },
  );

  await initStorage();

  return {
    profiles: backup.profiles.length,
    skillProgress: backup.skillProgress.length,
    attempts: backup.attempts.length,
    playerMissions: backup.playerMissions.length,
    playerInventory: backup.playerInventory.length,
  };
}
