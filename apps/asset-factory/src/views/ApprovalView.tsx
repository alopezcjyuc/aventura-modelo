import {
  KIND_ICONS,
  KIND_LABELS,
  STATE_LABELS,
  nextStates,
} from '@aventura/asset-contracts';
import type { AssetState } from '@aventura/asset-contracts';
import { useFactory } from '../factory-context';
import { Empty, formatDate } from '../components/ui';

const COLUMNS: AssetState[] = ['generado', 'en-revision', 'aprobado', 'publicado', 'rechazado'];

const ACTION_LABELS: Partial<Record<AssetState, string>> = {
  'en-revision': 'Enviar a revisión',
  aprobado: 'Aprobar',
  publicado: 'Publicar',
  rechazado: 'Rechazar',
  archivado: 'Archivar',
};

const ACTION_ORDER: AssetState[] = ['en-revision', 'aprobado', 'publicado', 'archivado', 'rechazado'];

export default function ApprovalView() {
  const { assets, reports, move } = useFactory();
  const pending = assets.filter((asset) => asset.state === 'pendiente').length;

  return (
    <div className="stack">
      <section className="card intro-card">
        <h2>Control humano antes de llegar al juego</h2>
        <p>
          Ningún recurso se publica automáticamente. Primero se genera, luego se valida, después se
          revisa y solo al final se publica o se archiva. Las transiciones inválidas están bloqueadas.
        </p>
        <div className="chips">
          <span className="chip">🕓 {pending} pendientes de generar</span>
          <span className="chip">✅ {assets.filter((asset) => asset.state === 'aprobado').length} aprobados</span>
          <span className="chip accent">📦 {assets.filter((asset) => asset.state === 'publicado').length} publicados</span>
        </div>
      </section>

      {assets.every((asset) => asset.state === 'pendiente') && (
        <Empty
          icon="🔎"
          title="Nada en revisión todavía"
          text="Genera recursos desde el catálogo para que aparezcan en el tablero de aprobación."
        />
      )}

      <div className="board">
        {COLUMNS.map((state) => {
          const columnAssets = assets.filter((asset) => asset.state === state);
          return (
            <section key={state} className="board-column">
              <header>
                <h3>{STATE_LABELS[state]}</h3>
                <span className="tag">{columnAssets.length}</span>
              </header>
              <div className="board-list">
                {columnAssets.length === 0 && (
                  <p className="board-empty">Sin recursos en este estado.</p>
                )}
                {columnAssets.map((asset) => {
                  const report = reports[asset.id];
                  const targets = nextStates(asset.state).filter((target) =>
                    ACTION_ORDER.includes(target),
                  );
                  return (
                    <article key={asset.id} className="board-card">
                      <div className="board-card-head">
                        <span aria-hidden="true">{KIND_ICONS[asset.kind]}</span>
                        <div>
                          <strong>{asset.name}</strong>
                          <small>{KIND_LABELS[asset.kind]} · v{asset.version}</small>
                        </div>
                      </div>
                      <div className="badge-row">
                        {report ? (
                          <span className={report.ok ? 'tag ok' : 'tag warn'}>
                            {report.ok ? 'Validado' : 'Con observaciones'}
                          </span>
                        ) : (
                          <span className="tag">Sin validar</span>
                        )}
                        <span className="tag">{asset.provider ?? 'Sin proveedor'}</span>
                      </div>
                      <small className="muted">
                        Actualizado: {formatDate(asset.updatedAt)}
                      </small>
                      {targets.length > 0 ? (
                        <div className="board-actions">
                          {targets.map((target) => (
                            <button
                              key={target}
                              type="button"
                              className={`btn small ${target === 'publicado' ? 'primary' : target === 'rechazado' ? 'danger' : ''}`}
                              onClick={() => void move(asset.id, target)}
                            >
                              {ACTION_LABELS[target] ?? STATE_LABELS[target]}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <small className="muted">Sin acciones manuales.</small>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
