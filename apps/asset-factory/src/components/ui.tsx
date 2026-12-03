import type { ReactNode } from 'react';
import {
  KIND_ICONS,
  STATE_LABELS,
  specLabel,
} from '@aventura/asset-contracts';
import type { AssetRecord, AssetState } from '@aventura/asset-contracts';

export function StateBadge({ state }: { state: AssetState }) {
  return <span className={`badge state-${state}`}>{STATE_LABELS[state]}</span>;
}

export function Stat({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: 'ok' | 'warn' | 'accent';
}) {
  return (
    <div className={`stat ${tone ? `stat-${tone}` : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {hint && <small>{hint}</small>}
    </div>
  );
}

export function Empty({
  icon = '🗂️',
  title,
  text,
  action,
}: {
  icon?: string;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <span className="empty-icon" aria-hidden="true">
        {icon}
      </span>
      <strong>{title}</strong>
      <p>{text}</p>
      {action}
    </div>
  );
}

export function AssetPreview({ asset, compact = false }: { asset: AssetRecord; compact?: boolean }) {
  if (!asset.fileProcessed) {
    return (
      <div className={`preview-empty ${compact ? 'compact' : ''}`}>
        <span aria-hidden="true">{KIND_ICONS[asset.kind]}</span>
        <small>Sin archivo generado</small>
      </div>
    );
  }
  if (asset.media === 'audio') {
    return (
      <div className={`preview-audio ${compact ? 'compact' : ''}`}>
        <span className="audio-kind" aria-hidden="true">
          {KIND_ICONS[asset.kind]}
        </span>
        <audio controls preload="metadata" src={asset.fileProcessed} />
      </div>
    );
  }
  return (
    <div className={`preview-image ${compact ? 'compact' : ''}`}>
      <img src={asset.fileProcessed} alt={asset.name} />
    </div>
  );
}

export function formatMxn(value: number): string {
  return value.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
}

export function formatDuration(ms: number | null): string {
  if (ms === null || ms === 0) return '—';
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

export function formatSeconds(seconds: number): string {
  if (!Number.isFinite(seconds)) return '—';
  return `${seconds.toFixed(1)} s`;
}

export function formatDate(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('es-MX', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatBytes(dataUrl: string | null): string {
  if (!dataUrl) return '—';
  const comma = dataUrl.indexOf(',');
  const payload = comma >= 0 ? dataUrl.length - comma - 1 : dataUrl.length;
  const bytes = Math.round((payload * 3) / 4);
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function downloadAssetFile(asset: AssetRecord): void {
  if (!asset.fileProcessed) return;
  const anchor = document.createElement('a');
  const name = asset.gameLocation.split('/').pop() || `${asset.id}.${asset.spec.format}`;
  anchor.href = asset.fileProcessed;
  anchor.download = name;
  anchor.click();
}

export function specText(asset: AssetRecord): string {
  return specLabel(asset.spec);
}
