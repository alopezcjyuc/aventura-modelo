-- Aventura API - esquema inicial (Fase 0)
-- Privacidad: no se guardan nombres de menores ni secretos en claro.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS families (
  id TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  revoked_at INTEGER
);

CREATE TABLE IF NOT EXISTS family_devices (
  family_id TEXT NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  revoked_at INTEGER,
  PRIMARY KEY (family_id, device_id)
);

CREATE INDEX IF NOT EXISTS idx_family_devices_token
  ON family_devices(token_hash);

CREATE TABLE IF NOT EXISTS story_events (
  id TEXT PRIMARY KEY,
  family_id TEXT NOT NULL,
  profile_key TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('success', 'fallback', 'error')),
  provider TEXT NOT NULL,
  model TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_story_events_profile_time
  ON story_events(profile_key, created_at);

CREATE INDEX IF NOT EXISTS idx_story_events_family_profile_time
  ON story_events(family_id, profile_key, created_at);

CREATE TABLE IF NOT EXISTS story_media (
  id TEXT PRIMARY KEY,
  story_id TEXT NOT NULL,
  profile_key TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('cover', 'page', 'audio')),
  page_index INTEGER,
  r2_key TEXT NOT NULL,
  text_hash TEXT,
  mime TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_story_media_story
  ON story_media(story_id);

CREATE INDEX IF NOT EXISTS idx_story_media_cache
  ON story_media(profile_key, kind, text_hash);

CREATE TABLE IF NOT EXISTS sync_records (
  family_id TEXT NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  entity TEXT NOT NULL CHECK (
    entity IN ('profiles', 'skillProgress', 'attempts', 'playerMissions', 'playerInventory', 'stories')
  ),
  record_id TEXT NOT NULL,
  device_id TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted INTEGER NOT NULL DEFAULT 0 CHECK (deleted IN (0, 1)),
  ciphertext TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (family_id, entity, record_id)
);

CREATE INDEX IF NOT EXISTS idx_sync_records_pull
  ON sync_records(family_id, updated_at);
