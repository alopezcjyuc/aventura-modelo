-- Fase 3: cursor de sincronización por familia y secuencia atómica de cambios.
-- El cursor (server_at) ordena los registros para el pull; no es el updatedAt del cliente.

ALTER TABLE families ADD COLUMN sync_seq INTEGER NOT NULL DEFAULT 0;
ALTER TABLE sync_records ADD COLUMN server_at INTEGER NOT NULL DEFAULT 0;

UPDATE sync_records SET server_at = updated_at;

CREATE INDEX IF NOT EXISTS idx_sync_records_server
  ON sync_records(family_id, server_at);
