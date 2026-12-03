import { summarizeCosts, DEFAULT_BIBLE_RULES, JOB_STATUS_LABELS } from '@aventura/asset-contracts';
import { useFactory } from '../factory-context';
import { PROVIDERS } from '../core/providers';
import { Empty, Stat, formatDate, formatDuration, formatMxn } from '../components/ui';

type Destination =
  | 'catalogo'
  | 'biblias'
  | 'trabajos'
  | 'aprobacion'
  | 'exportar'
  | 'proveedores'
  | 'costos';

const PIPELINE = [
  'Seleccionar un recurso pendiente',
  'Obtener su especificación',
  'Generar un prompt desde plantilla',
  'Adjuntar referencias visuales',
  'Seleccionar proveedor',
  'Generar alternativas',
  'Evaluar resultados',
  'Aprobar o pedir regeneración',
  'Procesar el archivo',
  'Validar dimensiones y transparencia',
  'Crear versiones optimizadas',
  'Registrar metadatos',
  'Exportar al paquete del juego',
];

export default function OverviewView({ onNavigate }: { onNavigate: (tab: Destination) => void }) {
  const { assets, jobs, costs, reports, resetDemo } = useFactory();
  const summary = summarizeCosts(jobs, assets);
  const pending = assets.filter((asset) => asset.state === 'pendiente').length;
  const generated = assets.filter((asset) => asset.state === 'generado').length;
  const inReview = assets.filter((asset) => asset.state === 'en-revision').length;
  const visualCount = assets.filter((asset) => asset.media === 'imagen').length;
  const audioCount = assets.filter((asset) => asset.media === 'audio').length;
  const validated = Object.values(reports).filter((report) => report.ok).length;
  const recent = jobs.slice(0, 5);
  const visualRules = DEFAULT_BIBLE_RULES.filter((rule) => rule.scope === 'visual');
  const audioRules = DEFAULT_BIBLE_RULES.filter((rule) => rule.scope === 'audio');

  return (
    <div className="stack">
      <section className="hero">
        <div>
          <span className="eyebrow">Plataforma independiente · PRD §8</span>
          <h2>Produce, valida y publica recursos sin depender del juego ni de la GPU local.</h2>
          <p>
            El catálogo comparte contratos y formatos con Aventura Modelo, pero esta aplicación no
            carga Phaser. El juego solo consumirá los recursos marcados como aprobados o publicados.
          </p>
          <div className="actions">
            <button type="button" className="btn primary" onClick={() => onNavigate('catalogo')}>
              Ir al catálogo
            </button>
            <button type="button" className="btn" onClick={() => onNavigate('exportar')}>
              Revisar exportación
            </button>
          </div>
        </div>
        <div className="hero-note">
          <strong>Modo demostración local</strong>
          <p>
            Piper local genera voces gratis dentro del navegador y Pollinations produce imágenes con
            una clave gratuita. Al guardar claves en Proveedores se habilitan ElevenLabs para voces
            y Cloudflare Workers AI (con su Worker), PixelLab, Gemini o Scenario para imágenes. Los
            proveedores simulados siguen generando marcadores PNG y WAV con costo $0 MXN.
          </p>
          <small>IndexedDB · sin subir archivos a la nube en esta versión</small>
        </div>
      </section>

      <section className="stats-grid">
        <Stat
          label="Recursos del catálogo"
          value={assets.length}
          hint={`${visualCount} visuales · ${audioCount} de audio`}
        />
        <Stat label="Pendientes" value={pending} tone="warn" hint="Listos para generar" />
        <Stat
          label="En flujo"
          value={generated + inReview}
          hint={`${generated} generados · ${inReview} en revisión`}
        />
        <Stat
          label="Aprobados o publicados"
          value={summary.approved}
          tone="ok"
          hint="Candidatos a exportación"
        />
        <Stat label="Validaciones aprobadas" value={validated} hint="Reportes vigentes" />
        <Stat
          label="Costo acumulado"
          value={formatMxn(summary.estimatedCostMxn)}
          tone="accent"
          hint={`${summary.credits} créditos · ${summary.jobs} trabajos`}
        />
        <Stat label="Errores registrados" value={summary.errors} hint="Trabajos con error" />
        <Stat label="Tiempo total" value={formatDuration(summary.durationMs)} hint="Generación acumulada" />
      </section>

      <div className="two-cols">
        <section className="card">
          <header className="card-head">
            <h3>Flujo de producción</h3>
            <span className="muted">13 pasos</span>
          </header>
          <ol className="pipeline">
            {PIPELINE.map((step, index) => (
              <li key={step}>
                <span>{index + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </section>

        <div className="stack">
          <section className="card">
            <header className="card-head">
              <h3>Proveedores</h3>
              <button type="button" className="link" onClick={() => onNavigate('proveedores')}>
                Configurar
              </button>
            </header>
            <ul className="provider-list">
              {PROVIDERS.map((provider) => (
                <li key={provider.id}>
                  <span className={`dot ${provider.available ? 'ok' : 'off'}`} />
                  <div>
                    <strong>{provider.label}</strong>
                    <small>
                      {provider.media === 'imagen' ? 'Visual' : 'Audio'} · {provider.model}
                    </small>
                  </div>
                  <span className={provider.available ? 'tag ok' : 'tag'}>{provider.available ? 'Disponible' : 'Sin configurar'}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="card">
            <header className="card-head">
              <h3>Biblias de producción</h3>
              <button type="button" className="link" onClick={() => onNavigate('biblias')}>
                Ver reglas
              </button>
            </header>
            <div className="bible-summary">
              <div>
                <strong>{visualRules.length}</strong>
                <span>reglas visuales</span>
              </div>
              <div>
                <strong>{audioRules.length}</strong>
                <span>reglas de audio</span>
              </div>
              <div>
                <strong>{visualRules.filter((rule) => rule.mandatory).length + audioRules.filter((rule) => rule.mandatory).length}</strong>
                <span>obligatorias</span>
              </div>
            </div>
          </section>
        </div>
      </div>

      <section className="card">
        <header className="card-head">
          <h3>Trabajos recientes</h3>
          <button type="button" className="link" onClick={() => onNavigate('trabajos')}>
            Ver todos
          </button>
        </header>
        {recent.length === 0 ? (
          <Empty
            icon="⚙️"
            title="Todavía no hay generaciones"
            text="Abre un recurso del catálogo, revisa el prompt y confirma una generación simulada."
            action={
              <button type="button" className="btn primary" onClick={() => onNavigate('catalogo')}>
                Generar el primero
              </button>
            }
          />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Recurso</th>
                <th>Proveedor</th>
                <th>Estado</th>
                <th>Duración</th>
                <th>Costo</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((job) => (
                <tr key={job.id}>
                  <td>
                    <strong>{job.assetName}</strong>
                    <small>{job.media === 'imagen' ? 'Visual' : 'Audio'}</small>
                  </td>
                  <td>{job.provider}</td>
                  <td>
                    <span className={`tag job-${job.status}`}>{JOB_STATUS_LABELS[job.status]}</span>
                  </td>
                  <td>{formatDuration(job.durationMs)}</td>
                  <td>
                    {formatMxn(job.estimatedCostMxn)}
                    <small>{job.credits} créditos</small>
                  </td>
                  <td>{formatDate(job.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card danger-zone">
        <div>
          <h3>Datos de demostración</h3>
          <p className="muted">
            Restaura el catálogo inicial de recursos y borra trabajos, validaciones, versiones
            generadas y recursos eliminados en este navegador.
          </p>
        </div>
        <button
          type="button"
          className="btn danger"
          onClick={() => {
            if (window.confirm('¿Restaurar el catálogo de ejemplo y borrar los datos locales?')) {
              void resetDemo();
            }
          }}
        >
          Restaurar catálogo
        </button>
      </section>

      <p className="muted small-print">
        Generaciones registradas: {costs.length} · Reportes: {Object.keys(reports).length} · Recursos
        rechazados: {summary.rejected}
      </p>
    </div>
  );
}
