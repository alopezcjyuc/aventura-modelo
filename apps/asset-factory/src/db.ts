import Dexie from 'dexie';
import type { Table } from 'dexie';
import type {
  AssetJob,
  AssetRecord,
  CostEntry,
  ValidationReport,
} from '@aventura/asset-contracts';
import { SEED_ASSETS } from './data/catalog';

export interface RemovedAsset {
  id: string;
}

class FactoryDatabase extends Dexie {
  assets!: Table<AssetRecord, string>;
  jobs!: Table<AssetJob, string>;
  costs!: Table<CostEntry, string>;
  reports!: Table<ValidationReport, string>;
  removals!: Table<RemovedAsset, string>;

  constructor() {
    super('aventura-asset-factory');
    this.version(1).stores({
      assets: 'id, state, kind, media, updatedAt',
      jobs: 'id, assetId, status, createdAt',
      costs: 'id, provider, outcome, createdAt',
      reports: 'assetId, checkedAt',
    });
    // Marca los recursos eliminados para que la siembra no los reviva al recargar.
    this.version(2).stores({
      removals: 'id',
    });
  }
}

export const db = new FactoryDatabase();

export async function ensureSeeded(): Promise<void> {
  const removed = new Set((await db.removals.toCollection().primaryKeys()) as string[]);
  const seeds = SEED_ASSETS.filter((asset) => !removed.has(asset.id));
  const current = await db.assets.bulkGet(seeds.map((asset) => asset.id));
  const missing: AssetRecord[] = [];
  const refresh: AssetRecord[] = [];
  const updatedAt = new Date().toISOString();
  seeds.forEach((seed, index) => {
    const record = current[index];
    if (!record) {
      missing.push(seed);
      return;
    }
    const untouched =
      record.state === 'pendiente' &&
      !record.generatedAt &&
      !record.fileOriginal &&
      !record.fileProcessed;
    if (!untouched) return;
    const changed =
      record.name !== seed.name ||
      record.description !== seed.description ||
      record.gameLocation !== seed.gameLocation ||
      JSON.stringify(record.spec) !== JSON.stringify(seed.spec);
    if (!changed) return;
    refresh.push({
      ...record,
      name: seed.name,
      description: seed.description,
      gameLocation: seed.gameLocation,
      spec: seed.spec,
      updatedAt,
    });
  });
  const writes = [...missing, ...refresh];
  if (writes.length > 0) await db.assets.bulkPut(writes);
}

export async function resetFactory(): Promise<void> {
  await db.transaction(
    'rw',
    db.assets,
    db.jobs,
    db.costs,
    db.reports,
    db.removals,
    async () => {
      await Promise.all([
        db.assets.clear(),
        db.jobs.clear(),
        db.costs.clear(),
        db.reports.clear(),
        db.removals.clear(),
      ]);
    },
  );
  await ensureSeeded();
}
