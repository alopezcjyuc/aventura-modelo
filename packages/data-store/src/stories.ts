import type { StoryMediaRecord, StoryRecord } from '@aventura/story-contracts';
import { StoryRecordSchema } from '@aventura/story-contracts';
import { enqueueSyncRecord, getDb } from './db';
import type { StoryEvent } from './db';

/** Estrellas que se ganan la primera vez que se termina de leer un cuento. */
export const STORY_READ_STARS = 3;

export interface StoryStats {
  total: number;
  read: number;
  lastCreatedAt: number | null;
}

export async function createStory(story: StoryRecord): Promise<StoryRecord> {
  const parsed = StoryRecordSchema.parse(story);
  const db = getDb();
  await db.transaction(
    'rw',
    [db.stories, db.storyEvents, db.syncQueue, db.syncMeta],
    async () => {
      await db.stories.put(parsed);
      await db.storyEvents.add({
        storyId: parsed.id,
        profileId: parsed.profileId,
        kind: 'created',
        at: parsed.createdAt,
      });
      await enqueueSyncRecord(db, 'stories', parsed.id, parsed.createdAt);
    },
  );
  return parsed;
}

export async function getStory(storyId: string): Promise<StoryRecord | undefined> {
  const story = await getDb().stories.get(storyId);
  return story && !story.deletedAt ? story : undefined;
}

export async function listStories(profileId: string): Promise<StoryRecord[]> {
  const rows = await getDb().stories.where('profileId').equals(profileId).toArray();
  return rows
    .filter((story) => !story.deletedAt)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function listAllStories(): Promise<StoryRecord[]> {
  const rows = await getDb().stories.toArray();
  return rows
    .filter((story) => !story.deletedAt)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function getStoryCreatedTimestamps(profileId: string): Promise<number[]> {
  const rows = await getDb().stories.where('profileId').equals(profileId).toArray();
  return rows.map((story) => story.createdAt);
}

export async function getReadStoryIds(profileId: string): Promise<string[]> {
  const events = await getDb()
    .storyEvents.where('profileId')
    .equals(profileId)
    .filter((event) => event.kind === 'read')
    .toArray();
  return events.map((event) => event.storyId);
}

export async function getStoryStats(profileId: string): Promise<StoryStats> {
  const [stories, readIds] = await Promise.all([
    listStories(profileId),
    getReadStoryIds(profileId),
  ]);
  return {
    total: stories.length,
    read: stories.filter((story) => readIds.includes(story.id)).length,
    lastCreatedAt: stories[0]?.createdAt ?? null,
  };
}

export interface StoryReadResult {
  first: boolean;
  stars: number;
}

/**
 * Marca el cuento como leído y entrega las estrellas una sola vez por cuento.
 * Se llama al llegar a la última página del lector.
 */
export async function markStoryRead(storyId: string): Promise<StoryReadResult> {
  const db = getDb();
  return db.transaction(
    'rw',
    [db.stories, db.storyEvents, db.profiles, db.syncQueue, db.syncMeta],
    async () => {
    const story = await db.stories.get(storyId);
    if (!story || story.deletedAt) return { first: false, stars: 0 };
    const previous = await db.storyEvents
      .where('storyId')
      .equals(storyId)
      .filter((event) => event.kind === 'read')
      .first();
    if (previous) return { first: false, stars: 0 };

    const at = Date.now();
    await db.storyEvents.add({
      storyId,
      profileId: story.profileId,
      kind: 'read',
      at,
    });
    await db.profiles.where('id').equals(story.profileId).modify((profile) => {
      profile.stars += STORY_READ_STARS;
      profile.updatedAt = at;
    });
    await enqueueSyncRecord(db, 'profiles', story.profileId, at);
    return { first: true, stars: STORY_READ_STARS };
  });
}

export async function addStoryMedia(media: StoryMediaRecord): Promise<void> {
  await getDb().storyMedia.put(media);
}

export async function listStoryMedia(storyId: string): Promise<StoryMediaRecord[]> {
  return getDb().storyMedia.where('storyId').equals(storyId).toArray();
}

function coverMediaId(storyId: string): string {
  return `cover-${storyId}`.slice(0, 128);
}

/** La portada generada queda solo en este dispositivo; si falta, se usa la escena. */
export async function saveStoryCover(storyId: string, dataUrl: string): Promise<void> {
  await addStoryMedia({
    id: coverMediaId(storyId),
    storyId,
    kind: 'image',
    pageIndex: null,
    mime: dataUrl.startsWith('data:image/jpeg') ? 'image/jpeg' : 'image/png',
    createdAt: Date.now(),
    dataUrl,
  });
}

export async function getStoryCover(storyId: string): Promise<string | null> {
  const media = await getDb().storyMedia.get(coverMediaId(storyId));
  return media?.dataUrl ?? null;
}

export async function deleteStory(storyId: string): Promise<void> {
  const db = getDb();
  const at = Date.now();
  await db.transaction(
    'rw',
    [db.stories, db.storyMedia, db.storyEvents, db.syncQueue, db.syncMeta],
    async () => {
      await db.stories.delete(storyId);
      await db.storyMedia.where('storyId').equals(storyId).delete();
      await db.storyEvents.where('storyId').equals(storyId).delete();
      await enqueueSyncRecord(db, 'stories', storyId, at, true);
    },
  );
}

export async function deleteStoriesForProfile(profileId: string): Promise<void> {
  const db = getDb();
  const at = Date.now();
  await db.transaction(
    'rw',
    [db.stories, db.storyMedia, db.storyEvents, db.syncQueue, db.syncMeta],
    async () => {
      const stories = await db.stories.where('profileId').equals(profileId).toArray();
      await db.stories.where('profileId').equals(profileId).delete();
      await db.storyEvents.where('profileId').equals(profileId).delete();
      for (const story of stories) {
        await db.storyMedia.where('storyId').equals(story.id).delete();
        await enqueueSyncRecord(db, 'stories', story.id, at, true);
      }
    },
  );
}

/** Eventos de lectura para evidencia local (sin datos de red). */
export async function listStoryEvents(profileId: string): Promise<StoryEvent[]> {
  return getDb().storyEvents.where('profileId').equals(profileId).toArray();
}
