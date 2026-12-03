import { ART_DIRECTION_ES, ART_PALETTE, DEFAULT_BIBLE_RULES } from '@aventura/asset-contracts';
import { useFactory } from '../factory-context';

export default function BiblesView() {
  const { assets } = useFactory();
  const visual = DEFAULT_BIBLE_RULES.filter((rule) => rule.scope === 'visual');
  const audio = DEFAULT_BIBLE_RULES.filter((rule) => rule.scope === 'audio');
  const pendingVisual = assets.filter((asset) => asset.media === 'imagen').length;
  const pendingAudio = assets.filter((asset) => asset.media === 'audio').length;

  return (
    <div className="stack">
      <section className="card intro-card">
        <h2>Una sola identidad para todas las generaciones</h2>
        <p>
          Las biblias son el contrato creativo de la fábrica. Cada prompt, recurso aprobado y
          exportación debe respetarlas. Las reglas obligatorias bloquean la aprobación si el recurso
          no cumple la especificación.
        </p>
        <div className="chips">
          <span className="chip">🎨 {visual.length} reglas visuales</span>
          <span className="chip">🔊 {audio.length} reglas de audio</span>
          <span className="chip accent">
            {DEFAULT_BIBLE_RULES.filter((rule) => rule.mandatory).length} obligatorias
          </span>
        </div>
      </section>

      <section className="card">
        <header className="card-head">
          <h3>Dirección de arte</h3>
          <span className="tag accent">No genérica</span>
        </header>
        <p>{ART_DIRECTION_ES}</p>
        <div className="palette-grid">
          {ART_PALETTE.map((color) => (
            <span key={color.hex} className="palette-swatch">
              <i style={{ background: color.hex }} />
              {color.name}
              <small>{color.hex}</small>
            </span>
          ))}
        </div>
        <p className="muted">
          Esta dirección se añade a todos los prompts visuales de la fábrica, además de la
          plantilla del tipo de recurso. Mantenerla evita mezclar estilos y que el juego parezca
          clipart genérico.
        </p>
      </section>

      <div className="two-cols align-start">
        <section className="card">
          <header className="card-head">
            <h3>Biblia Visual</h3>
            <span className="muted">{pendingVisual} recursos visuales</span>
          </header>
          <ol className="rule-list">
            {visual.map((rule) => (
              <li key={rule.id}>
                <div className="rule-head">
                  <strong>{rule.title}</strong>
                  <span className={rule.mandatory ? 'tag ok' : 'tag'}>
                    {rule.mandatory ? 'Obligatoria' : 'Recomendada'}
                  </span>
                </div>
                <p>{rule.rule}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="card">
          <header className="card-head">
            <h3>Biblia de Audio</h3>
            <span className="muted">{pendingAudio} recursos de audio</span>
          </header>
          <ol className="rule-list">
            {audio.map((rule) => (
              <li key={rule.id}>
                <div className="rule-head">
                  <strong>{rule.title}</strong>
                  <span className={rule.mandatory ? 'tag ok' : 'tag'}>
                    {rule.mandatory ? 'Obligatoria' : 'Recomendada'}
                  </span>
                </div>
                <p>{rule.rule}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className="card">
        <h3>Requisitos específicos que aplica la validación</h3>
        <div className="three-cols">
          <div className="mini-card">
            <strong>Personajes y animaciones</strong>
            <ul>
              <li>Referencias maestras aprobadas.</li>
              <li>Proporciones, colores, vestimenta y accesorios consistentes.</li>
              <li>Reposo, caminar en cuatro direcciones, interacción y celebración.</li>
            </ul>
          </div>
          <div className="mini-card">
            <strong>Escenarios</strong>
            <ul>
              <li>Mapas modulares construidos con Tiled.</li>
              <li>Tilesets, objetos, edificios y decoración separados.</li>
              <li>Capas de profundidad y transparencia cuando aplique.</li>
            </ul>
          </div>
          <div className="mini-card">
            <strong>Audio educativo</strong>
            <ul>
              <li>Claro, comprensible, breve y adecuado para 5 años.</li>
              <li>Sin ruido excesivo; volumen normalizado.</li>
              <li>WAV o MP3 con licencia y procedencia registradas.</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
