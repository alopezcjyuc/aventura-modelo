import { summarizeCosts } from '@aventura/asset-contracts';
import { useFactory } from '../factory-context';
import { Empty, Stat, formatDate, formatDuration, formatMxn } from '../components/ui';

export default function CostsView() {
  const { jobs, costs, assets } = useFactory();
  const summary = summarizeCosts(jobs, assets);
  const average = summary.jobs > 0 ? summary.durationMs / summary.jobs : 0;

  return (
    <div className="stack">
      <section className="stats-grid">
        <Stat label="Generaciones" value={summary.jobs} hint="Trabajos registrados" />
        <Stat label="Créditos consumidos" value={summary.credits} hint="Proveedores simulados: 0" />
        <Stat
          label="Costo estimado"
          value={formatMxn(summary.estimatedCostMxn)}
          tone="accent"
          hint="Objetivo del proyecto: $0 MXN"
        />
        <Stat label="Errores" value={summary.errors} tone={summary.errors > 0 ? 'warn' : undefined} hint="Trabajos fallidos" />
        <Stat label="Tiempo total" value={formatDuration(summary.durationMs)} hint={`Promedio ${formatDuration(Math.round(average))}`} />
        <Stat label="Aprobados o publicados" value={summary.approved} tone="ok" hint="Recursos listos" />
        <Stat label="Rechazados" value={summary.rejected} hint="Requieren regeneración" />
        <Stat label="Registros de costo" value={costs.length} hint="Incluye errores" />
      </section>

      <section className="card">
        <header className="card-head">
          <h3>Consumo por proveedor</h3>
          <span className="muted">Control de costos · PRD §8.9</span>
        </header>
        {summary.perProvider.length === 0 ? (
          <Empty
            icon="💰"
            title="Sin consumos registrados"
            text="Cada generación deja un registro con proveedor, créditos, costo estimado, tiempo y resultado."
          />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Proveedor</th>
                <th>Trabajos</th>
                <th>Errores</th>
                <th>Créditos</th>
                <th>Costo estimado</th>
                <th>Tiempo total</th>
                <th>Tiempo promedio</th>
              </tr>
            </thead>
            <tbody>
              {summary.perProvider.map((provider) => (
                <tr key={provider.provider}>
                  <td>
                    <strong>{provider.provider}</strong>
                  </td>
                  <td>{provider.jobs}</td>
                  <td>{provider.errors}</td>
                  <td>{provider.credits}</td>
                  <td>{formatMxn(provider.estimatedCostMxn)}</td>
                  <td>{formatDuration(provider.durationMs)}</td>
                  <td>
                    {formatDuration(
                      provider.jobs > 0 ? Math.round(provider.durationMs / provider.jobs) : 0,
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card">
        <header className="card-head">
          <h3>Registro detallado</h3>
          <span className="muted">Últimos movimientos</span>
        </header>
        {costs.length === 0 ? (
          <p className="muted">
            Los registros se crean al completar o fallar una generación. El modo demostración usa
            proveedores gratuitos, por lo que el costo será $0.00 MXN.
          </p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Proveedor</th>
                <th>Medio</th>
                <th>Resultado</th>
                <th>Créditos</th>
                <th>Costo</th>
                <th>Duración</th>
                <th>Trabajo</th>
              </tr>
            </thead>
            <tbody>
              {costs.map((entry) => (
                <tr key={entry.id}>
                  <td>{formatDate(entry.createdAt)}</td>
                  <td>{entry.provider}</td>
                  <td>{entry.media === 'imagen' ? 'Visual' : 'Audio'}</td>
                  <td>
                    <span className={entry.outcome === 'completado' ? 'tag ok' : 'tag warn'}>
                      {entry.outcome === 'completado' ? 'Completado' : 'Error'}
                    </span>
                  </td>
                  <td>{entry.credits}</td>
                  <td>{formatMxn(entry.estimatedCostMxn)}</td>
                  <td>{formatDuration(entry.durationMs)}</td>
                  <td className="mono">{entry.jobId}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card intro-card">
        <h2>Reglas de consumo</h2>
        <ul className="list">
          <li>Antes de generar, la interfaz muestra proveedor, modelo, créditos y costo estimado.</li>
          <li>No se presupone generación gratuita ilimitada: cada adaptador declara su disponibilidad.</li>
          <li>La versión inicial usa proveedores simulados locales y no consume GPU ni créditos.</li>
          <li>Los proveedores externos permanecen deshabilitados hasta verificar cuota, política y licencia.</li>
        </ul>
      </section>
    </div>
  );
}
