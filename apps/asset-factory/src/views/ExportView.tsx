import {
  KIND_LABELS,
  buildManifest,
} from '@aventura/asset-contracts';
import { useFactory } from '../factory-context';
import { downloadAssetFile, Empty, formatBytes, formatDate, StateBadge } from '../components/ui';

function dataUrlBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  const payload = comma >= 0 ? dataUrl.length - comma - 1 : dataUrl.length;
  return Math.round((payload * 3) / 4);
}

export default function ExportView() {
  const { assets, lastExport, exportManifest } = useFactory();
  const manifest = buildManifest(assets);
  const eligible = assets.filter(
    (asset) => (asset.state === 'aprobado' || asset.state === 'publicado') && asset.fileProcessed,
  );
  const totalBytes = eligible.reduce(
    (sum, asset) => sum + dataUrlBytes(asset.fileProcessed ?? ''),
    0,
  );
  const preview = {
    schemaVersion: manifest.schemaVersion,
    game: manifest.game,
    generatedAt: manifest.generatedAt,
    totals: manifest.totals,
    entries: manifest.entries.map((entry) => ({
      ...entry,
      file: '<data URL del recurso procesado>',
    })),
  };

  return (
    <div className="stack">
      <section className="card intro-card">
        <h2>Paquete estandarizado para el juego</h2>
        <p>
          El exportador incluye únicamente recursos aprobados o publicados, con su archivo procesado,
          ruta final, versión, licencia, procedencia y checksum. Los PNG y WAV no se guardan como
          archivos sueltos: viajan embebidos como data URLs dentro del JSON. El contrato se valida
          con Zod antes de descargar.
        </p>
        <div className="chips">
          <span className="chip">🧾 schemaVersion 1</span>
          <span className="chip">🎮 game: aventura-modelo</span>
          <span className="chip">🔐 checksum FNV-1a</span>
          <span className="chip accent">📦 {eligible.length} recursos listos</span>
        </div>
        <div className="actions">
          <button
            type="button"
            className="btn primary"
            disabled={eligible.length === 0}
            onClick={() => void exportManifest()}
          >
            Generar y descargar paquete
          </button>
          {eligible.length > 0 && (
            <span className="muted">
              {formatBytes(`data:,${'x'.repeat(totalBytes)}`)} aproximados en archivos
            </span>
          )}
        </div>
      </section>

      {lastExport && (
        <section className="card success-card">
          <div>
            <strong>Última exportación</strong>
            <p className="muted">
              {lastExport.generatedAt && formatDate(lastExport.generatedAt)} · {lastExport.totals.assets}{' '}
              recursos · schemaVersion {lastExport.schemaVersion}
            </p>
          </div>
          <span className="tag ok">Descargada en este navegador</span>
        </section>
      )}

      <section className="card">
        <header className="card-head">
          <h3>Recursos incluidos</h3>
          <span className="muted">{eligible.length}</span>
        </header>
        {eligible.length === 0 ? (
          <Empty
            icon="📦"
            title="El paquete está vacío"
            text="Genera recursos, valídalos y apruébalos. Solo los estados «Aprobado» y «Publicado» entran al paquete."
          />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Recurso</th>
                <th>Tipo</th>
                <th>Ruta en el juego</th>
                <th>Versión</th>
                <th>Licencia</th>
                <th>Tamaño</th>
                <th>Checksum</th>
                <th>Archivo</th>
              </tr>
            </thead>
            <tbody>
              {manifest.entries.map((entry) => {
                const asset = eligible.find((item) => item.id === entry.id);
                return (
                  <tr key={entry.id}>
                    <td>
                      <strong>{entry.name}</strong>
                      <small>{asset ? <StateBadge state={asset.state} /> : null}</small>
                    </td>
                    <td>{KIND_LABELS[entry.kind]}</td>
                    <td className="mono">{entry.gameLocation}</td>
                    <td>v{entry.version}</td>
                    <td>{entry.license}</td>
                    <td>{formatBytes(asset?.fileProcessed ?? null)}</td>
                    <td className="mono">{entry.checksum}</td>
                    <td>
                      {asset ? (
                        <button
                          type="button"
                          className="link"
                          onClick={() => downloadAssetFile(asset)}
                        >
                          Descargar
                        </button>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      <div className="two-cols align-start">
        <section className="card">
          <h3>Vista previa del manifiesto</h3>
          <p className="muted">
            Los archivos se incluyen como data URLs en el JSON descargado, incluidos los WAV; aquí se
            muestran abreviados. Para obtener un PNG o WAV suelto usa la columna «Archivo» o el botón
            «Descargar archivo» del catálogo.
          </p>
          <pre className="code-block">{JSON.stringify(preview, null, 2)}</pre>
        </section>
        <section className="card">
          <h3>Consumo desde el juego</h3>
          <ol className="steps-inline">
            <li><span>1</span>Guarda el JSON descargado como <code>apps/game/public/assets/manifest.json</code>. Los audios pueden ir incrustados como data URL o como archivos en <code>assets/audio/...</code>; el juego resuelve ambos.</li>
            <li><span>2</span>El juego lo lee al iniciar, decodifica los data URLs y reproduce los WAV grabados. Cada audio incluye su campo <code>text</code> para que el juego encuentre el clip exacto de preguntas, diálogos e instrucciones.</li>
            <li><span>3</span>Si una frase aún no tiene clip aprobado, el juego usa el audio de instrucción de la actividad y, como último recurso temporal, la voz del navegador. Puedes apagarla en «Ajustes y datos» cuando termines de generar todos los audios.</li>
            <li><span>4</span>Para tener un WAV o PNG suelto en la ruta <code>gameLocation</code>, descárgalo desde la columna «Archivo» o desde el catálogo.</li>
            <li><span>5</span>El sprite <code>personaje-nina</code> aprobado aparece como mascota de la portada; los personajes jugables siguen dibujándose por código para conservar colores y animaciones.</li>
          </ol>
          <div className="mini-card">
            <strong>Independencia</strong>
            <p>
              Esta aplicación no importa Phaser ni depende del motor. Solo comparte contratos y
              formatos con Aventura Modelo, tal como pide el PRD §8 y §9.2.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
