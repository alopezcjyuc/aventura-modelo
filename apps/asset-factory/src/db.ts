import Dexie from 'dexie';
import type { Table } from 'dexie';
import type {
  AssetJob,
  AssetRecord,
  CostEntry,
  ValidationReport,
} from '@aventura/asset-contracts';
import { SEED_ASSETS } from './data/catalog';

class FactoryDatabase extends Dexie {
  assets!: Table<AssetRecord, string>;
  jobs!: Table<AssetJob, string>;
  costs!: Table<CostEntry, string>;
  reports!: Table<ValidationReport, string>;

  constructor() {
    super('aventura-asset-factory');
    this.version(1).stores({
      assets: 'id, state, kind, media, updatedAt',
      jobs: 'id, assetId, status, createdAt',
      costs: 'id, provider, outcome, createdAt',
      reports: 'assetId, checkedAt',
    });
  }
}

export const db = new FactoryDatabase();

export async function ensureSeeded(): Promise<void> {
  const existing = new Set((await db.assets.toCollection().primaryKeys()) as string[]);
  const missing = SEED_ASSETS.filter((asset) => !existing.has(asset.id));
  if (missing.length > 0) await db.assets.bulkPut(missing);
}

export async function resetFactory(): Promise<void> {
  await db.transaction('rw', db.assets, db.jobs, db.costs, db.reports, async () => {
    await Promise.all([
      db.assets.clear(),
      db.jobs.clear(),
      db.costs.clear(),
      db.reports.clear(),
    ]);
  });
  await ensureSeeded();
}
