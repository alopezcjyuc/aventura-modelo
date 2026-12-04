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

// Los recursos de ejemplo se llamaban 'lua' y 'teo'; ahora son genéricos.
const LEGACY_ASSET_IDS: Record<string, string> = {
  'personaje-lua': 'personaje-nina',
  'personaje-teo': 'personaje-nino',
  'animacion-lua-caminar': 'animacion-nina-caminar',
  'animacion-teo-caminar': 'animacion-nino-caminar',
};

async function migrateLegacyAssets(): Promise<void> {
  for (const [legacyId, nextId] of Object.entries(LEGACY_ASSET_IDS)) {
    const legacy = await db.assets.get(legacyId);
    if (!legacy) continue;
    const existing = await db.assets.get(nextId);
    if (existing) {
      await db.assets.delete(legacyId);
    } else {
      const seed = SEED_ASSETS.find((asset) => asset.id === nextId);
      await db.assets.delete(legacyId);
      await db.assets.put({
        ...legacy,
        id: nextId,
        name: seed?.name ?? legacy.name,
        description: seed?.description ?? legacy.description,
        gameLocation: seed?.gameLocation ?? legacy.gameLocation,
      });
      await db.jobs.where('assetId').equals(legacyId).modify((job) => {
        job.assetId = nextId;
      });
      const report = await db.reports.get(legacyId);
      if (report) {
        await db.reports.delete(legacyId);
        await db.reports.put({ ...report, assetId: nextId });
      }
    }
    await db.removals.delete(legacyId);
  }
}

export async function ensureSeeded(): Promise<void> {
  await migrateLegacyAssets();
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
