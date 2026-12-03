import { useState } from 'react';
import { KIND_ICONS, specLabel } from '@aventura/asset-contracts';
import { useFactory } from '../factory-context';
import {
  AssetPreview,
  Empty,
  StateBadge,
  formatDate,
  formatSeconds,
} from '../components/ui';

export default function ValidationView() {
  const { assets, reports, validate } = useFactory();
  const withFiles = assets.filter((asset) => asset.fileProcessed);
  const [selectedId, setSelectedId] = useState(withFiles[0]?.id ?? '');
  const selected = withFiles.find((asset) => asset.id === selectedId) ?? withFiles[0];
  const report = selected ? reports[selected.id] : undefined;
  const approved = withFiles.filter((asset) => reports[asset.id]?.ok).length;
  const failed = withFiles.filter((asset) => reports[asset.id] && !reports[asset.id].ok).length;
  const unchecked = withFiles.length - approved - failed;

  if (withFiles.length === 0) {
    return (
      <Empty
        icon="✅"
        title="Todavía no hay archivos por validar"
        text="Genera un recurso desde el catálogo. La validación comprueba dimensiones, transparencia, formato, duración y metadatos."
      />
    );
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="chips">
          <span className="chip">📁 {withFiles.length} con archivo</span>
          <span className="chip ok">✅ {approved} validación aprobada</span>
          <span className="chip">⚠️ {failed} con observaciones</span>
          <span className="chip">🕓 {unchecked} sin reporte</span>
        </div>
        <p className="muted">
          La validación se ejecuta automáticamente después de generar. Aprobar o publicar exige un
          reporte vigente sin errores.
        </p>
      </section>

      <div className="validation-layout">
        <section className="card list-card">
          <h3>Recursos generados</h3>
          <ul className="select-list">
            {withFiles.map((asset) => {
              const itemReport = reports[asset.id];
              return (
                <li key={asset.id}>
                  <button
                    type="button"
                    className={selected?.id === asset.id ? 'select-item active' : 'select-item'}
                    onClick={() => setSelectedId(asset.id)}
                  >
                    <span aria-hidden="true">{KIND_ICONS[asset.kind]}</span>
                    <div>
                      <strong>{asset.name}</strong>
                      <small>{specLabel(asset.spec)}</small>
                    </div>
                    {itemReport ? (
                      <span className={itemReport.ok ? 'tag ok' : 'tag warn'}>
                        {itemReport.ok ? 'Aprobada' : 'Revisar'}
                      </span>
                    ) : (
                      <span className="tag">Pendiente</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {selected && (
          <section className="card">
            <header className="card-head">
              <div>
                <h3>{selected.name}</h3>
                <p className="muted">
                  <StateBadge state={selected.state} /> · v{selected.version}
                </p>
              </div>
              <button
                type="button"
                className="btn primary"
                onClick={() => void validate(selected.id)}
              >
                Validar ahora
              </button>
            </header>

            <AssetPreview asset={selected} />

            <div className="spec-grid">
              {selected.spec.width && selected.spec.height && (
                <div>
                  <span>Tamaño</span>
                  <strong>{selected.spec.width} × {selected.spec.height} px</strong>
                </div>
              )}
              <div>
                <span>Formato</span>
                <strong>{selected.spec.format.toUpperCase()}</strong>
              </div>
              {selected.spec.transparent && (
                <div>
                  <span>Transparencia</span>
                  <strong>Requerida</strong>
                </div>
              )}
              {selected.spec.durationSeconds && (
                <div>
                  <span>Duración objetivo</span>
                  <strong>{formatSeconds(selected.spec.durationSeconds)}</strong>
                </div>
              )}
              <div>
                <span>Ubicación</span>
                <strong className="mono">{selected.gameLocation}</strong>
              </div>
            </div>

            <div className="section">
              <div className="section-head">
                <h3>Reporte de validación</h3>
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
                  <p className="muted">
                    Revisado {formatDate(report.checkedAt)}
                    {report.details?.width && report.details.height
                      ? ` · ${report.details.width} × ${report.details.height} px`
                      : ''}
                    {report.details?.durationSeconds
                      ? ` · ${formatSeconds(report.details.durationSeconds)}`
                      : ''}
                    {report.details?.transparent === true
                      ? ' · transparencia detectada'
                      : report.details?.transparent === false
                        ? ' · sin transparencia'
                        : ''}
                  </p>
                  {report.issues.length === 0 ? (
                    <p className="ok-text">
                      Sin errores ni avisos. El recurso puede enviarse a aprobación.
                    </p>
                  ) : (
                    <ul className="issues">
                      {report.issues.map((issue, index) => (
                        <li key={`${issue.code}-${index}`} className={issue.level}>
                          <strong>
                            {issue.level === 'error'
                              ? 'Error'
                              : issue.level === 'warning'
                                ? 'Aviso'
                                : 'Nota'}
                          </strong>
                          {issue.message}
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <p className="muted">
                  Todavía no hay reporte para este recurso. Pulsa «Validar ahora».
                </p>
              )}
            </div>

            <div className="mini-card">
              <strong>Qué revisa el motor</strong>
              <ul>
                <li>Dimensiones exactas contra la especificación del catálogo.</li>
                <li>Canal alfa cuando el sprite lo requiere.</li>
                <li>Formato de archivo y duración de audio.</li>
                <li>Licencia, procedencia, prompt y ubicación dentro del juego.</li>
              </ul>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
