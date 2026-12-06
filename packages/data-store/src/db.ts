import Dexie, { type Table } from 'dexie';
import type {
  ActivityAttempt,
  MissionDefinition,
  MissionObjective,
  ParentAuth,
  PlayerInventory,
  PlayerMission,
  PlayerProfile,
  Settings,
  Skill,
  SkillProgress,
  Area,
} from '@aventura/shared-types';
import {
  DEFAULT_SETTINGS,
  PlayerProfileSchema,
  SettingsSchema,
  repairCharacterId,
  repairCustomization,
} from '@aventura/shared-types';
import type { StoryMediaRecord, StoryRecord } from '@aventura/story-contracts';
import {
  starsForAnswer,
  updateSkillProgress,
} from '@aventura/educational-engine';

export interface StoryEvent {
  id?: number;
  storyId: string;
  profileId: string;
  kind: 'created' | 'read';
  at: number;
}

export class AventuraDB extends Dexie {
  profiles!: Table<PlayerProfile, string>;
  skillProgress!: Table<SkillProgress, string>;
  attempts!: Table<ActivityAttempt, number>;
  playerMissions!: Table<PlayerMission, string>;
  playerInventory!: Table<PlayerInventory, string>;
  settings!: Table<Settings, string>;
  parentAuth!: Table<ParentAuth, string>;
  stories!: Table<StoryRecord, string>;
  storyMedia!: Table<StoryMediaRecord, string>;
  storyEvents!: Table<StoryEvent, number>;

  constructor() {
    super('aventura-modelo');
    this.version(1).stores({
      profiles: 'id, nickname, createdAt',
      skillProgress: 'id, playerId, skillId, status, nextReviewAt',
      attempts: '++id, playerId, completedAt, activityId',
      playerMissions: 'id, playerId, missionId, status',
      playerInventory: 'id, playerId, itemId',
      settings: 'id',
      parentAuth: 'id',
    });
    this.version(2).stores({
      stories: 'id, profileId, theme, createdAt, updatedAt',
      storyMedia: 'id, storyId, kind, pageIndex',
      storyEvents: '++id, profileId, storyId, kind, at',
    });
  }
}

let dbInstance: AventuraDB | null = null;

export function getDb(): AventuraDB {
  if (!dbInstance) dbInstance = new AventuraDB();
  return dbInstance;
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function initStorage(): Promise<Settings> {
  const db = getDb();
  await db.open();
  const existing = await db.settings.get('global');
  if (!existing) {
    await db.settings.put({ ...DEFAULT_SETTINGS });
    return { ...DEFAULT_SETTINGS };
  }
  return SettingsSchema.parse(existing);
}

export async function getSettings(): Promise<Settings> {
  const stored = await getDb().settings.get('global');
  return stored ? SettingsSchema.parse(stored) : { ...DEFAULT_SETTINGS };
}

export async function updateSettings(patch: Partial<Omit<Settings, 'id'>>): Promise<Settings> {
  const current = await getSettings();
  const next = SettingsSchema.parse({ ...current, ...patch, id: 'global' });
  await getDb().settings.put(next);
  return next;
}

function repairProfile(profile: PlayerProfile): PlayerProfile {
  return {
    ...profile,
    characterId: repairCharacterId(profile.characterId),
    customization: repairCustomization(profile.customization),
  };
}

export async function listProfiles(): Promise<PlayerProfile[]> {
  const rows = await getDb().profiles.orderBy('createdAt').toArray();
  return rows.map(repairProfile);
}

export async function getProfile(id: string): Promise<PlayerProfile | undefined> {
  const row = await getDb().profiles.get(id);
  return row ? repairProfile(row) : undefined;
}

export async function createProfile(
  input: Pick<PlayerProfile, 'nickname' | 'characterId' | 'customization'>,
  missions: MissionDefinition[],
): Promise<PlayerProfile> {
  const now = Date.now();
  const profile = PlayerProfileSchema.parse({
    id: newId(),
    nickname: input.nickname.trim() || 'Explorador',
    characterId: input.characterId,
    customization: input.customization,
    stars: 0,
    playSeconds: 0,
    createdAt: now,
    updatedAt: now,
    flags: { evaluationCompleted: false },
  });

  const db = getDb();
  await db.transaction('rw', db.profiles, db.playerMissions, async () => {
    await db.profiles.add(profile);
    for (const mission of missions) {
      await db.playerMissions.put({
        id: `${profile.id}:${mission.id}`,
        playerId: profile.id,
        missionId: mission.id,
        status: 'active',
        progress: 0,
        completedAt: null,
      });
    }
  });
  return profile;
}

export async function updateProfile(
  playerId: string,
  patch: Partial<Pick<PlayerProfile, 'nickname' | 'characterId' | 'customization' | 'flags'>>,
): Promise<PlayerProfile> {
  const db = getDb();
  const current = await getProfile(playerId);
  if (!current) throw new Error('Perfil no encontrado');
  const next = PlayerProfileSchema.parse({
    ...current,
    ...patch,
    updatedAt: Date.now(),
  });
  await db.profiles.put(next);
  return next;
}

export async function markEvaluationCompleted(playerId: string): Promise<void> {
  const db = getDb();
  await db.profiles.where('id').equals(playerId).modify((profile) => {
    profile.flags.evaluationCompleted = true;
    profile.updatedAt = Date.now();
  });
}

export async function addStars(playerId: string, amount: number): Promise<void> {
  if (amount <= 0) return;
  const db = getDb();
  await db.profiles.where('id').equals(playerId).modify((profile) => {
    profile.stars += amount;
    profile.updatedAt = Date.now();
  });
}

export async function addPlaytime(playerId: string, seconds: number): Promise<void> {
  if (seconds <= 0) return;
  const db = getDb();
  await db.profiles.where('id').equals(playerId).modify((profile) => {
    profile.playSeconds += Math.round(seconds);
  });
}

export interface RecordAttemptInput {
  playerId: string;
  activityId: string;
  questionKind: string;
  area: Area;
  skillIds: string[];
  difficulty: number;
  correct: boolean;
  hintsUsed: number;
  durationMs: number;
  isEvaluation: boolean;
  completedAt?: number;
}

export async function recordAttempt(input: RecordAttemptInput): Promise<{ stars: number }> {
  const db = getDb();
  const now = input.completedAt ?? Date.now();
  const stars = starsForAnswer(input.correct, input.hintsUsed);

  await db.transaction('rw', db.attempts, db.skillProgress, db.profiles, async () => {
    await db.attempts.add({
      playerId: input.playerId,
      activityId: input.activityId,
      questionKind: input.questionKind,
      area: input.area,
      skillIds: input.skillIds,
      difficulty: input.difficulty,
      correct: input.correct,
      hintsUsed: input.hintsUsed,
      durationMs: Math.max(0, Math.round(input.durationMs)),
      isEvaluation: input.isEvaluation,
      completedAt: now,
    });

    for (const skillId of input.skillIds) {
      const id = `${input.playerId}:${skillId}`;
      const previous = await db.skillProgress.get(id);
      const next = updateSkillProgress(previous, {
        playerId: input.playerId,
        skillId,
        correct: input.correct,
        hintsUsed: input.hintsUsed,
        difficulty: input.difficulty,
        at: now,
      });
      await db.skillProgress.put(next);
    }

    await db.profiles.where('id').equals(input.playerId).modify((profile) => {
      profile.stars += stars;
      profile.updatedAt = now;
    });
  });

  return { stars };
}

export async function getSkillProgress(playerId: string): Promise<SkillProgress[]> {
  return getDb().skillProgress.where('playerId').equals(playerId).toArray();
}

export interface SkillProgressView {
  skill: Skill;
  progress: SkillProgress | undefined;
}

export async function getSkillProgressViews(
  playerId: string,
  skills: Skill[],
): Promise<SkillProgressView[]> {
  const progress = await getSkillProgress(playerId);
  const bySkill = new Map(progress.map((entry) => [entry.skillId, entry]));
  return skills.map((skill) => ({ skill, progress: bySkill.get(skill.id) }));
}

function missionTarget(definition: MissionDefinition): number {
  return definition.objectives.reduce((sum, objective) => sum + objective.count, 0);
}

function matchesActivity(def: MissionDefinition, area: Area): boolean {
  return def.objectives.some(
    (objective: MissionObjective) =>
      objective.kind === 'complete-activities' && objective.area === area,
  );
}

function matchesTalk(def: MissionDefinition, npcId: string): boolean {
  return def.objectives.some(
    (objective: MissionObjective) => objective.kind === 'talk' && objective.npcId === npcId,
  );
}

async function advanceMission(
  db: AventuraDB,
  playerMission: PlayerMission,
  definition: MissionDefinition,
  now: number,
): Promise<boolean> {
  if (playerMission.status === 'completed') return false;
  const target = missionTarget(definition);
  playerMission.progress = Math.min(target, playerMission.progress + 1);
  const completed = playerMission.progress >= target;
  if (completed) {
    playerMission.status = 'completed';
    playerMission.completedAt = now;
  }
  await db.playerMissions.put(playerMission);

  if (!completed) return false;

  await db.profiles.where('id').equals(playerMission.playerId).modify((profile) => {
    profile.stars += definition.rewards.stars;
    profile.updatedAt = now;
  });

  if (definition.rewards.itemId) {
    const itemId = `${playerMission.playerId}:${definition.rewards.itemId}`;
    const existing = await db.playerInventory.get(itemId);
    if (!existing) {
      await db.playerInventory.put({
        id: itemId,
        playerId: playerMission.playerId,
        itemId: definition.rewards.itemId,
        quantity: 1,
        unlockedAt: now,
      });
    }
  }
  return true;
}

async function advanceMissions(
  playerId: string,
  definitions: MissionDefinition[],
  predicate: (definition: MissionDefinition) => boolean,
): Promise<{ completed: string[] }> {
  const db = getDb();
  const now = Date.now();
  const completed: string[] = [];

  await db.transaction('rw', db.playerMissions, db.profiles, db.playerInventory, async () => {
    for (const definition of definitions) {
      if (!predicate(definition)) continue;
      const playerMission = await db.playerMissions.get(`${playerId}:${definition.id}`);
      if (!playerMission || playerMission.status === 'completed') continue;
      const didComplete = await advanceMission(db, playerMission, definition, now);
      if (didComplete) completed.push(definition.id);
    }
  });

  return { completed };
}

export async function completeActivityForMissions(
  playerId: string,
  area: Area,
  definitions: MissionDefinition[],
): Promise<{ completed: string[] }> {
  return advanceMissions(playerId, definitions, (definition) => matchesActivity(definition, area));
}

export async function registerTalkForMissions(
  playerId: string,
  npcId: string,
  definitions: MissionDefinition[],
): Promise<{ completed: string[] }> {
  return advanceMissions(playerId, definitions, (definition) => matchesTalk(definition, npcId));
}

export async function ensurePlayerMissions(
  playerId: string,
  definitions: MissionDefinition[],
): Promise<void> {
  const db = getDb();
  await db.transaction('rw', db.playerMissions, async () => {
    for (const definition of definitions) {
      const id = `${playerId}:${definition.id}`;
      if (!(await db.playerMissions.get(id))) {
        await db.playerMissions.put({
          id,
          playerId,
          missionId: definition.id,
          status: 'active',
          progress: 0,
          completedAt: null,
        });
      }
    }
  });
}

export interface MissionView {
  definition: MissionDefinition;
  progress: number;
  target: number;
  status: 'active' | 'completed';
}

export async function getMissionViews(
  playerId: string,
  definitions: MissionDefinition[],
): Promise<MissionView[]> {
  const stored = await getDb().playerMissions.where('playerId').equals(playerId).toArray();
  const byMission = new Map(stored.map((entry) => [entry.missionId, entry]));
  return definitions.map((definition) => {
    const playerMission = byMission.get(definition.id);
    return {
      definition,
      progress: playerMission?.progress ?? 0,
      target: missionTarget(definition),
      status: playerMission?.status ?? 'active',
    };
  });
}

export async function getInventory(playerId: string): Promise<PlayerInventory[]> {
  return getDb().playerInventory.where('playerId').equals(playerId).toArray();
}

export async function getRecentAttempts(
  playerId: string,
  limit = 40,
): Promise<ActivityAttempt[]> {
  const attempts = await getDb().attempts.where('playerId').equals(playerId).toArray();
  return attempts.sort((a, b) => b.completedAt - a.completedAt).slice(0, limit);
}

export async function deletePlayerData(playerId: string): Promise<void> {
  const db = getDb();
  await db.transaction(
    'rw',
    [
      db.profiles,
      db.skillProgress,
      db.attempts,
      db.playerMissions,
      db.playerInventory,
      db.stories,
      db.storyMedia,
      db.storyEvents,
    ],
    async () => {
      await db.profiles.delete(playerId);
      await db.skillProgress.where('playerId').equals(playerId).delete();
      await db.attempts.where('playerId').equals(playerId).delete();
      await db.playerMissions.where('playerId').equals(playerId).delete();
      await db.playerInventory.where('playerId').equals(playerId).delete();
      const stories = await db.stories.where('profileId').equals(playerId).toArray();
      await db.stories.where('profileId').equals(playerId).delete();
      await db.storyEvents.where('profileId').equals(playerId).delete();
      for (const story of stories) {
        await db.storyMedia.where('storyId').equals(story.id).delete();
      }
    },
  );
}

export async function clearAllData(): Promise<void> {
  const db = getDb();
  await db.transaction(
    'rw',
    [
      db.profiles,
      db.skillProgress,
      db.attempts,
      db.playerMissions,
      db.playerInventory,
      db.settings,
      db.parentAuth,
      db.stories,
      db.storyMedia,
      db.storyEvents,
    ],
    async () => {
      await db.profiles.clear();
      await db.skillProgress.clear();
      await db.attempts.clear();
      await db.playerMissions.clear();
      await db.playerInventory.clear();
      await db.settings.clear();
      await db.parentAuth.clear();
      await db.stories.clear();
      await db.storyMedia.clear();
      await db.storyEvents.clear();
    },
  );
  await initStorage();
}
