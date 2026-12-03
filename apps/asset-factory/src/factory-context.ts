import { createContext, useContext } from 'react';
import type {
  AssetJob,
  AssetPackageManifest,
  AssetRecord,
  AssetState,
  CostEntry,
  ValidationReport,
} from '@aventura/asset-contracts';
import type { ProviderSettings } from './core/providerSettings';

export type AssetMetaPatch = Partial<
  Pick<AssetRecord, 'notes' | 'gameLocation' | 'license' | 'provenance' | 'references'>
>;

export interface FactoryNotice {
  kind: 'ok' | 'error' | 'info';
  text: string;
}

export interface FactoryApi {
  ready: boolean;
  assets: AssetRecord[];
  jobs: AssetJob[];
  costs: CostEntry[];
  reports: Record<string, ValidationReport>;
  busyIds: string[];
  notice: FactoryNotice | null;
  lastExport: AssetPackageManifest | null;
  providerSettings: ProviderSettings;
  saveProviderSettings: (settings: ProviderSettings) => void;
  generate: (assetId: string, providerId: string) => Promise<void>;
  validate: (assetId: string) => Promise<void>;
  move: (assetId: string, target: AssetState) => Promise<void>;
  deleteAsset: (assetId: string) => Promise<void>;
  saveMeta: (assetId: string, patch: AssetMetaPatch) => Promise<void>;
  exportManifest: () => Promise<void>;
  resetDemo: () => Promise<void>;
  dismissNotice: () => void;
}

export const FactoryContext = createContext<FactoryApi | null>(null);

export function useFactory(): FactoryApi {
  const context = useContext(FactoryContext);
  if (!context) throw new Error('useFactory debe usarse dentro de FactoryContext.');
  return context;
}
