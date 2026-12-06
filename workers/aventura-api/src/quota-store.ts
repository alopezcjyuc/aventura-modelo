import { evaluateStoryQuota, type StoryQuotaDecision } from '@aventura/story-contracts';
import type { Env } from './types';

const LOOKBACK_MS = 8 * 24 * 60 * 60 * 1000;

export interface StoryQuotaCheck {
  enforced: boolean;
  decision: StoryQuotaDecision;
}

export async function checkStoryQuota(
  env: Env,
  input: { familyId: string; profileKey: string },
): Promise<StoryQuotaCheck> {
  const now = Date.now();
  if (!env.DB) {
    return { enforced: false, decision: evaluateStoryQuota([], now) };
  }

  const result = await env.DB.prepare(
    `SELECT created_at
       FROM story_events
      WHERE family_id = ? AND profile_key = ? AND created_at >= ?
        AND status IN ('success', 'fallback')
      ORDER BY created_at DESC
      LIMIT 100`,
  )
    .bind(input.familyId, input.profileKey, now - LOOKBACK_MS)
    .all<{ created_at: number }>();

  const timestamps = (result.results ?? [])
    .map((row) => Number(row.created_at))
    .filter((value) => Number.isFinite(value));

  return { enforced: true, decision: evaluateStoryQuota(timestamps, now) };
}

export interface StoryEventInput {
  familyId: string;
  profileKey: string;
  provider: string;
  model: string;
  status: 'success' | 'fallback' | 'error';
}

export async function recordStoryEvent(env: Env, input: StoryEventInput): Promise<void> {
  if (!env.DB) return;
  await env.DB.prepare(
    `INSERT INTO story_events (id, family_id, profile_key, created_at, status, provider, model)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      crypto.randomUUID(),
      input.familyId,
      input.profileKey,
      Date.now(),
      input.status,
      input.provider,
      input.model,
    )
    .run();
}
