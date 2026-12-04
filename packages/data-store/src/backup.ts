import type { Backup, PlayerProfile, RestoreSummary } from '@aventura/shared-types';
import { BackupSchema, DEFAULT_SETTINGS } from '@aventura/shared-types';
import { getDb, initStorage } from './db';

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

export async function exportBackup(): Promise<Backup> {
  const db = getDb();
  const [profiles, skillProgress, attempts, playerMissions, playerInventory, settings] =
    await Promise.all([
      db.profiles.toArray(),
      db.skillProgress.toArray(),
      db.attempts.toArray(),
      db.playerMissions.toArray(),
      db.playerInventory.toArray(),
      db.settings.toArray(),
    ]);

  return BackupSchema.parse({
    app: 'aventura-modelo',
    version: 1,
    exportedAt: Date.now(),
    profiles,
    skillProgress,
    attempts,
    playerMissions,
    playerInventory,
    settings,
  });
}

export function backupToJson(backup: Backup): string {
  return JSON.stringify(backup, null, 2);
}

export async function importBackup(raw: unknown): Promise<RestoreSummary> {
  const backup = BackupSchema.parse(migrateLegacyCharacters(raw));
  const db = getDb();

  await db.transaction(
    'rw',
    [db.profiles, db.skillProgress, db.attempts, db.playerMissions, db.playerInventory, db.settings],
    async () => {
      await db.profiles.clear();
      await db.skillProgress.clear();
      await db.attempts.clear();
      await db.playerMissions.clear();
      await db.playerInventory.clear();
      await db.settings.clear();

      if (backup.profiles.length > 0) await db.profiles.bulkAdd(backup.profiles);
      if (backup.skillProgress.length > 0) await db.skillProgress.bulkAdd(backup.skillProgress);
      if (backup.attempts.length > 0) await db.attempts.bulkAdd(backup.attempts);
      if (backup.playerMissions.length > 0) await db.playerMissions.bulkAdd(backup.playerMissions);
      if (backup.playerInventory.length > 0) await db.playerInventory.bulkAdd(backup.playerInventory);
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
