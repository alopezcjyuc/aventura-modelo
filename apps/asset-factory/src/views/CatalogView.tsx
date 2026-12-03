import { useEffect, useMemo, useState } from 'react';
import {
  KIND_ICONS,
  KIND_LABELS,
  STATE_LABELS,
  nextStates,
  promptForAsset,
  specLabel,
} from '@aventura/asset-contracts';
import type { AssetRecord, AssetState } from '@aventura/asset-contracts';
import { useFactory } from '../factory-context';
import { providerById, providersForAsset } from '../core/providers';
import {
  AssetPreview,
  Empty,
  StateBadge,
  downloadAssetFile,
  formatBytes,
  formatDate,
  formatMxn,
  formatSeconds,
} from '../components/ui';

const TARGET_LABELS: Partial<Record<AssetState, string>> = {
  'en-revision': 'Enviar a revisión',
  aprobado: 'Aprobar',
  publicado: 'Publicar en el juego',
  rechazado: 'Rechazar',
  archivado: 'Archivar',
  pendiente: 'Devolver a pendiente',
};

export default function CatalogView() {
  const { assets } = useFactory();
  const [query, setQuery] = useState('');
  const [media, setMedia] = useState<'todos' | 'imagen' | 'audio'>('todos');
  const [stateFilter, setStateFilter] = useState<'todos' | AssetState>('todos');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return assets.filter((asset) => {
      if (media !== 'todos' && asset.media !== media) return false;
      if (stateFilter !== 'todos' && asset.state !== stateFilter) return false;
      if (!term) return true;
      return (
        asset.name.toLowerCase().includes(term) ||
        asset.description.toLowerCase().includes(term) ||
        KIND_LABELS[asset.kind].toLowerCase().includes(term)
      );
    });
  }, [assets, media, stateFilter, query]);

  const selected = assets.find((asset) => asset.id === selectedId) ?? null;

  return (
    <div className="stack">
      <section className="card">
        <div className="toolbar">
          <input
            type="search"
            placeholder="Buscar recurso, tipo o descripción…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Buscar recursos"
          />
          <div className="segmented" role="group" aria-label="Filtrar por medio">
            {(['todos', 'imagen', 'audio'] as const).map((option) => (
              <button
                key={option}
                type="button"
                className={media === option ? 'active' : ''}
                onClick={() => setMedia(option)}
              >
                {option === 'todos' ? 'Todos' : option === 'imagen' ? 'Visuales' : 'Audio'}
              </button>
            ))}
          </div>
          <select
            value={stateFilter}
            onChange={(event) => setStateFilter(event.target.value as 'todos' | AssetState)}
            aria-label="Filtrar por estado"
          >
            <option value="todos">Todos los estados</option>
            {Object.entries(STATE_LABELS).map(([state, label]) => (
              <option key={state} value={state}>
                {label}
              </option>
            ))}
          </select>
          <span className="muted">{filtered.length} de {assets.length}</span>
        </div>

        {filtered.length === 0 ? (
          <Empty
            icon="🔍"
            title="No hay recursos con esos filtros"
            text="Prueba otra búsqueda o cambia el estado seleccionado."
          />
        ) : (
          <div className="asset-grid">
            {filtered.map((asset) => (
              <button
                key={asset.id}
                type="button"
                className={selectedId === asset.id ? 'asset-card selected' : 'asset-card'}
                onClick={() => setSelectedId(asset.id)}
                aria-pressed={selectedId === asset.id}
              >
                <div className="asset-card-top">
                  <span className="asset-icon" aria-hidden="true">
                    {KIND_ICONS[asset.kind]}
                  </span>
                  <StateBadge state={asset.state} />
                </div>
                <strong>{asset.name}</strong>
                <small>{KIND_LABELS[asset.kind]} · {specLabel(asset.spec)}</small>
                <span className="asset-card-foot">
                  {asset.media === 'audio' ? '🗣️' : '🖼️'} {asset.gameLocation}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {selected && (
        <div className="drawer-overlay" onClick={() => setSelectedId(null)}>
          <aside
            className="drawer"
            role="dialog"
            aria-modal="true"
            aria-label={`Detalle de ${selected.name}`}
            onClick={(event) => event.stopPropagation()}
          >
            <DetailPanel key={selected.id} asset={selected} onClose={() => setSelectedId(null)} />
          </aside>
        </div>
      )}
    </div>
  );
}

function DetailPanel({ asset, onClose }: { asset: AssetRecord; onClose: () => void }) {
  const { reports, busyIds, generate, validate, move, deleteAsset, saveMeta } = useFactory();
  const busy = busyIds.includes(asset.id);
  const report = reports[asset.id];
  const mediaProviders = providersForAsset(asset);
  const defaultProvider =
    mediaProviders.find((provider) => provider.id === asset.provider && provider.available) ??
    mediaProviders.find((provider) => provider.available);
  const [providerId, setProviderId] = useState(defaultProvider?.id ?? mediaProviders[0]?.id ?? '');
  const [confirming, setConfirming] = useState(false);
  const [copied, setCopied] = useState(false);
  const [meta, setMeta] = useState({
    gameLocation: asset.gameLocation,
    license: asset.license,
    provenance: asset.provenance,
    references: asset.references.join(', '),
    notes: asset.notes,
  });

  const adapter = providerById(providerId);
  const estimate = adapter ? adapter.estimate(asset) : null;
  const prompt = asset.prompt || promptForAsset(asset);
  const canGenerate = !!adapter?.available && !busy;
  const targets = nextStates(asset.state).filter((target) => target !== 'en-generacion');

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const saveInformation = () => {
    void saveMeta(asset.id, {
      gameLocation: meta.gameLocation.trim(),
      license: meta.license.trim(),
      provenance: meta.provenance.trim(),
      references: meta.references
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean),
      notes: meta.notes.trim(),
    });
  };

  return (
    <>
      <header className="drawer-head">
        <div>
          <span className="eyebrow">
            {KIND_ICONS[asset.kind]} {KIND_LABELS[asset.kind]} · {asset.media === 'audio' ? 'Audio' : 'Visual'}
          </span>
          <h2>{asset.name}</h2>
          <div className="badge-row">
            <StateBadge state={asset.state} />
            <span className="tag">v{asset.version}</span>
            <span className="tag">{asset.spec.format.toUpperCase()}</span>
            {asset.fileProcessed && <span className="tag">Archivo listo</span>}
          </div>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar detalle">
          ×
        </button>
      </header>

      <div className="drawer-body">
        <AssetPreview asset={asset} />

        <div className="spec-grid">
          {asset.spec.width && asset.spec.height && (
            <div>
              <span>Tamaño</span>
              <strong>{asset.spec.width} × {asset.spec.height} px</strong>
            </div>
          )}
          <div>
            <span>Formato</span>
            <strong>{asset.spec.format.toUpperCase()}</strong>
          </div>
          {asset.media === 'imagen' && (
            <div>
              <span>Transparencia</span>
              <strong>{asset.spec.transparent ? 'Obligatoria' : 'No requerida'}</strong>
            </div>
          )}
          {asset.spec.frames && (
            <div>
              <span>Cuadros</span>
              <strong>{asset.spec.frames}</strong>
            </div>
          )}
          {asset.spec.durationSeconds && (
            <div>
              <span>Duración objetivo</span>
              <strong>{formatSeconds(asset.spec.durationSeconds)}</strong>
            </div>
          )}
          {asset.spec.language && (
            <div>
              <span>Idioma</span>
              <strong>{asset.spec.language}</strong>
            </div>
          )}
          {asset.spec.loop !== undefined && (
            <div>
              <span>Bucle</span>
              <strong>{asset.spec.loop ? 'Sí' : 'No'}</strong>
            </div>
          )}
          <div>
            <span>Archivo procesado</span>
            <strong>{formatBytes(asset.fileProcessed)}</strong>
          </div>
        </div>

        <section className="section">
          <h3>Descripción</h3>
          <p>{asset.description}</p>
          <p className="muted">
            Última actualización: {formatDate(asset.updatedAt)}
            {asset.generatedAt ? ` · Generado: ${formatDate(asset.generatedAt)}` : ''}
          </p>
        </section>

        <section className="section">
          <h3>Generación</h3>
          <div className="field-row">
            <label>
              Proveedor
              <select
                value={providerId}
                onChange={(event) => {
                  setProviderId(event.target.value);
                  setConfirming(false);
                }}
              >
                {mediaProviders.map((provider) => (
                  <option key={provider.id} value={provider.id} disabled={!provider.available}>
                    {provider.label} {provider.available ? '' : '· sin configurar'}
                  </option>
                ))}
              </select>
            </label>
            <div className="estimate">
              <span>Costo estimado</span>
              <strong>{formatMxn(estimate?.estimatedCostMxn ?? 0)}</strong>
              <small>{estimate?.credits ?? 0} créditos · sin GPU local</small>
            </div>
          </div>
          {adapter && <p className="muted">{adapter.notes}</p>}
          <div className="actions">
            <button
              type="button"
              className="btn primary"
              disabled={!canGenerate || confirming}
              onClick={() => setConfirming(true)}
            >
              {busy ? 'Generando…' : asset.fileProcessed ? 'Regenerar nueva versión' : 'Revisar y generar'}
            </button>
            {asset.fileProcessed && (
              <button type="button" className="btn" onClick={() => downloadAssetFile(asset)}>
                Descargar archivo
              </button>
            )}
          </div>
          {asset.media === 'audio' && (
            <p className="muted">
              El WAV vive como data URL en IndexedDB y viaja embebido en el manifest. «Descargar
              archivo» lo guarda como{' '}
              <code>{asset.gameLocation.split('/').pop() || 'audio.wav'}</code>.
            </p>
          )}
          {asset.state === 'publicado' && (
            <p className="muted">
              Este recurso está publicado. Puedes regenerarlo con otro proveedor o voz: la nueva
              versión vuelve a revisión y debe aprobarse antes de exportarse.
            </p>
          )}
          {confirming && (
            <div className="confirm-box">
              <strong>Confirmar operación</strong>
              <ul>
                <li>Proveedor: {adapter?.label}</li>
                <li>Modelo: {adapter?.model}</li>
                <li>Créditos: {estimate?.credits ?? 0}</li>
                <li>Costo estimado: {formatMxn(estimate?.estimatedCostMxn ?? 0)}</li>
                <li>Versión resultante: {asset.fileProcessed ? asset.version + 1 : asset.version}</li>
              </ul>
              <p>
                Esta operación quedará registrada en trabajos y costos. Los proveedores simulados no
                consumen créditos reales.
              </p>
              <div className="actions">
                <button type="button" className="btn" onClick={() => setConfirming(false)}>
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => {
                    setConfirming(false);
                    void generate(asset.id, providerId);
                  }}
                >
                  Confirmar generación
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="section">
          <div className="section-head">
            <h3>Prompt de producción</h3>
            <button type="button" className="link" onClick={() => void copyPrompt()}>
              {copied ? 'Copiado' : 'Copiar prompt'}
            </button>
          </div>
          <textarea readOnly rows={6} value={prompt} />
        </section>

        <section className="section">
          <div className="section-head">
            <h3>Validación</h3>
            {report ? (
              <span className={report.ok ? 'tag ok' : 'tag warn'}>
                {report.ok ? 'Aprobada' : 'Con observaciones'}
              </span>
            ) : (
              <span className="tag">Sin ejecutar</span>
            )}
          </div>
          {report ? (
            <>
              <p className="muted">Revisado: {formatDate(report.checkedAt)}</p>
              {report.details && (
                <p className="muted">
                  {report.details.width && report.details.height
                    ? `${report.details.width} × ${report.details.height} px · `
                    : ''}
                  {report.details.durationSeconds
                    ? `${formatSeconds(report.details.durationSeconds)} · `
                    : ''}
                  {report.details.transparent === true
                    ? 'transparencia detectada · '
                    : report.details.transparent === false
                      ? 'sin transparencia · '
                      : ''}
                  {report.details.format?.toUpperCase()}
                </p>
              )}
              {report.issues.length === 0 ? (
                <p className="ok-text">Sin observaciones. El recurso cumple la especificación.</p>
              ) : (
                <ul className="issues">
                  {report.issues.map((issue, index) => (
                    <li key={`${issue.code}-${index}`} className={issue.level}>
                      <strong>{issue.level === 'error' ? 'Error' : issue.level === 'warning' ? 'Aviso' : 'Nota'}</strong>
                      {issue.message}
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p className="muted">
              La validación revisa dimensiones, transparencia, formato, duración y metadatos antes de
              aprobar.
            </p>
          )}
          <div className="actions">
            <button
              type="button"
              className="btn"
              disabled={!asset.fileProcessed}
              onClick={() => void validate(asset.id)}
            >
              Validar ahora
            </button>
          </div>
        </section>

        <section className="section">
          <h3>Aprobación y publicación</h3>
          <p className="muted">
            Aprobar y publicar requieren un archivo generado y una validación vigente sin errores.
          </p>
          <div className="actions">
            {targets.map((target) => (
              <button
                key={target}
                type="button"
                className={`btn ${target === 'publicado' ? 'primary' : target === 'rechazado' ? 'danger' : ''}`}
                onClick={() => void move(asset.id, target)}
              >
                {TARGET_LABELS[target] ?? STATE_LABELS[target]}
              </button>
            ))}
            {targets.length === 0 && <span className="muted">Sin acciones manuales disponibles.</span>}
          </div>
        </section>

        <section className="section">
          <h3>Metadatos y procedencia</h3>
          <div className="field-grid">
            <label>
              Ubicación en el juego
              <input
                value={meta.gameLocation}
                onChange={(event) => setMeta({ ...meta, gameLocation: event.target.value })}
              />
            </label>
            <label>
              Licencia
              <input
                value={meta.license}
                onChange={(event) => setMeta({ ...meta, license: event.target.value })}
              />
            </label>
            <label className="wide">
              Procedencia
              <input
                value={meta.provenance}
                onChange={(event) => setMeta({ ...meta, provenance: event.target.value })}
              />
            </label>
            <label className="wide">
              Referencias (separadas por coma)
              <input
                value={meta.references}
                onChange={(event) => setMeta({ ...meta, references: event.target.value })}
              />
            </label>
            <label className="wide">
              Notas de revisión
              <textarea
                rows={3}
                value={meta.notes}
                onChange={(event) => setMeta({ ...meta, notes: event.target.value })}
              />
            </label>
          </div>
          <div className="actions">
            <button type="button" className="btn" onClick={saveInformation}>
              Guardar metadatos
            </button>
          </div>
        </section>

        <section className="section">
          <h3>Zona de riesgo</h3>
          <p className="muted">
            Eliminar el recurso borra su archivo, versiones, validaciones y trabajos de este
            navegador. No se puede deshacer; si era un recurso de ejemplo, puedes recuperarlo con
            «Restaurar catálogo de ejemplo» en Resumen.
          </p>
          <div className="actions">
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                const confirmed = window.confirm(
                  `¿Eliminar «${asset.name}»? Esta acción no se puede deshacer.`,
                );
                if (!confirmed) return;
                onClose();
                void deleteAsset(asset.id);
              }}
            >
              Eliminar del catálogo
            </button>
          </div>
        </section>

        <section className="section">
          <h3>Historial de versiones</h3>
          {asset.versions.length === 0 ? (
            <p className="muted">Todavía no hay versiones generadas.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Versión</th>
                  <th>Fecha</th>
                  <th>Nota</th>
                  <th>Archivo</th>
                </tr>
              </thead>
              <tbody>
                {[...asset.versions].reverse().map((version) => (
                  <tr key={`${version.version}-${version.createdAt}`}>
                    <td>v{version.version}</td>
                    <td>{formatDate(version.createdAt)}</td>
                    <td>{version.note}</td>
                    <td>
                      <a href={version.fileProcessed} download={`${asset.id}-v${version.version}.${asset.spec.format}`}>
                        Descargar
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {asset.generatedAt && (
            <p className="muted">
              Última generación: {formatDate(asset.generatedAt)} · Proveedor: {asset.provider ?? '—'} ·
              Modelo: {asset.model ?? '—'}
            </p>
          )}
        </section>

        {busy && (
          <div className="busy-strip">
            <span className="spinner" /> Generando y validando el recurso. Puedes seguir revisando el
            catálogo mientras termina.
          </div>
        )}
      </div>
    </>
  );
}
