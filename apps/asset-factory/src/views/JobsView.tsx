import { useMemo, useState } from 'react';
import { JOB_STATUS_LABELS } from '@aventura/asset-contracts';
import type { JobStatus } from '@aventura/asset-contracts';
import { useFactory } from '../factory-context';
import {
  Empty,
  formatDate,
  formatDuration,
  formatMxn,
} from '../components/ui';

export default function JobsView() {
  const { jobs } = useFactory();
  const [status, setStatus] = useState<'todos' | JobStatus>('todos');
  const [provider, setProvider] = useState('todos');

  const providers = useMemo(
    () => [...new Set(jobs.map((job) => job.provider))].sort(),
    [jobs],
  );

  const filtered = useMemo(
    () =>
      jobs.filter((job) => {
        if (status !== 'todos' && job.status !== status) return false;
        if (provider !== 'todos' && job.provider !== provider) return false;
        return true;
      }),
    [jobs, provider, status],
  );

  const counts = useMemo(() => {
    return {
      total: jobs.length,
      done: jobs.filter((job) => job.status === 'completado').length,
      running: jobs.filter((job) => job.status === 'en-cola' || job.status === 'en-proceso').length,
      errors: jobs.filter((job) => job.status === 'error').length,
    };
  }, [jobs]);

  return (
    <div className="stack">
      <section className="card">
        <div className="toolbar">
          <div className="chips">
            <span className="chip">🧾 {counts.total} trabajos</span>
            <span className="chip">✅ {counts.done} completados</span>
            <span className="chip">⏳ {counts.running} activos</span>
            <span className="chip">⚠️ {counts.errors} con error</span>
          </div>
          <div className="toolbar-right">
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as 'todos' | JobStatus)}
              aria-label="Filtrar por estado del trabajo"
            >
              <option value="todos">Todos los estados</option>
              {Object.entries(JOB_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <select
              value={provider}
              onChange={(event) => setProvider(event.target.value)}
              aria-label="Filtrar por proveedor"
            >
              <option value="todos">Todos los proveedores</option>
              {providers.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <Empty
            icon="⚙️"
            title="No hay trabajos que coincidan"
            text="Las generaciones aparecerán aquí con proveedor, modelo, duración, créditos y errores."
          />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Recurso</th>
                <th>Proveedor / modelo</th>
                <th>Estado</th>
                <th>Creado</th>
                <th>Duración</th>
                <th>Consumo</th>
                <th>Mensaje</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((job) => (
                <tr key={job.id}>
                  <td>
                    <strong>{job.assetName}</strong>
                    <small>{job.media === 'imagen' ? 'Visual' : 'Audio'} · {job.id}</small>
                  </td>
                  <td>
                    {job.provider}
                    <small>{job.model}</small>
                  </td>
                  <td>
                    <span className={`tag job-${job.status}`}>{JOB_STATUS_LABELS[job.status]}</span>
                  </td>
                  <td>{formatDate(job.createdAt)}</td>
                  <td>{formatDuration(job.durationMs)}</td>
                  <td>
                    {formatMxn(job.estimatedCostMxn)}
                    <small>{job.credits} créditos</small>
                  </td>
                  <td>
                    {job.error ? (
                      <span className="error-text">{job.error}</span>
                    ) : (
                      <span className="muted">{job.message}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card">
        <h3>Cómo se procesa un trabajo</h3>
        <ol className="steps-inline">
          <li><span>1</span>Se revisa el costo estimado y el proveedor antes de confirmar.</li>
          <li><span>2</span>El gestor crea el trabajo y lo deja en cola.</li>
          <li><span>3</span>El adaptador del proveedor genera el archivo original.</li>
          <li><span>4</span>El procesador crea la versión utilizable y registra metadatos.</li>
          <li><span>5</span>El motor de validación emite un reporte y el recurso espera revisión humana.</li>
        </ol>
      </section>
    </div>
  );
}
