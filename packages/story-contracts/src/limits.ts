export const STORY_QUOTA = {
  perDay: 1,
  perWeek: 5,
  timeZone: 'America/Mexico_City',
} as const;

export type StoryQuotaReason = 'ok' | 'daily' | 'weekly';

export interface StoryQuotaDecision {
  allowed: boolean;
  reason: StoryQuotaReason;
  today: number;
  week: number;
  perDay: number;
  perWeek: number;
  timeZone: string;
  nextAvailableAt: number | null;
}

export interface StoryQuotaOptions {
  perDay?: number;
  perWeek?: number;
  timeZone?: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

interface LocalDate {
  year: number;
  month: number;
  day: number;
}

function localDate(timestamp: number, timeZone: string): LocalDate {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(timestamp));
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? '0');
  return { year: get('year'), month: get('month'), day: get('day') };
}

export function localDateKey(timestamp: number, timeZone: string = STORY_QUOTA.timeZone): string {
  const { year, month, day } = localDate(timestamp, timeZone);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function localWeekKey(timestamp: number, timeZone: string = STORY_QUOTA.timeZone): string {
  const { year, month, day } = localDate(timestamp, timeZone);
  const utc = Date.UTC(year, month - 1, day);
  const weekday = new Date(utc).getUTCDay();
  const daysSinceMonday = (weekday + 6) % 7;
  const monday = new Date(utc - daysSinceMonday * DAY_MS);
  return `${monday.getUTCFullYear()}-${String(monday.getUTCMonth() + 1).padStart(2, '0')}-${String(
    monday.getUTCDate(),
  ).padStart(2, '0')}`;
}

function firstTimestampAfter(
  start: number,
  maxWaitMs: number,
  stepMs: number,
  isAfter: (timestamp: number) => boolean,
): number {
  let low = start;
  let high = start + maxWaitMs;
  for (let cursor = start; cursor <= high; cursor += stepMs) {
    if (isAfter(cursor)) {
      high = cursor;
      break;
    }
  }
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (isAfter(middle)) high = middle;
    else low = middle;
  }
  return high;
}

export function nextLocalMidnight(
  timestamp: number,
  timeZone: string = STORY_QUOTA.timeZone,
): number {
  const today = localDateKey(timestamp, timeZone);
  return firstTimestampAfter(timestamp, 26 * 60 * 60 * 1000, 30 * 60 * 1000, (candidate) => {
    return localDateKey(candidate, timeZone) !== today;
  });
}

export function nextLocalWeekStart(
  timestamp: number,
  timeZone: string = STORY_QUOTA.timeZone,
): number {
  const week = localWeekKey(timestamp, timeZone);
  return firstTimestampAfter(timestamp, 8 * DAY_MS, 6 * 60 * 60 * 1000, (candidate) => {
    return localWeekKey(candidate, timeZone) !== week;
  });
}

export function evaluateStoryQuota(
  createdTimestamps: readonly number[],
  now: number,
  options: StoryQuotaOptions = {},
): StoryQuotaDecision {
  const perDay = options.perDay ?? STORY_QUOTA.perDay;
  const perWeek = options.perWeek ?? STORY_QUOTA.perWeek;
  const timeZone = options.timeZone ?? STORY_QUOTA.timeZone;
  const todayKey = localDateKey(now, timeZone);
  const weekKey = localWeekKey(now, timeZone);
  let today = 0;
  let week = 0;

  for (const timestamp of createdTimestamps) {
    if (timestamp > now) continue;
    if (localDateKey(timestamp, timeZone) === todayKey) today += 1;
    if (localWeekKey(timestamp, timeZone) === weekKey) week += 1;
  }

  if (week >= perWeek) {
    return {
      allowed: false,
      reason: 'weekly',
      today,
      week,
      perDay,
      perWeek,
      timeZone,
      nextAvailableAt: nextLocalWeekStart(now, timeZone),
    };
  }

  if (today >= perDay) {
    return {
      allowed: false,
      reason: 'daily',
      today,
      week,
      perDay,
      perWeek,
      timeZone,
      nextAvailableAt: nextLocalMidnight(now, timeZone),
    };
  }

  return {
    allowed: true,
    reason: 'ok',
    today,
    week,
    perDay,
    perWeek,
    timeZone,
    nextAvailableAt: null,
  };
}
