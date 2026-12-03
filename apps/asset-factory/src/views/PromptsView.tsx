import { useMemo, useState } from 'react';
import {
  DEFAULT_PROMPT_TEMPLATES,
  KIND_ICONS,
  KIND_LABELS,
  promptForAsset,
  selectPromptTemplate,
} from '@aventura/asset-contracts';
import { useFactory } from '../factory-context';
import { Empty, formatBytes } from '../components/ui';

export default function PromptsView() {
  const { assets } = useFactory();
  const [selectedId, setSelectedId] = useState(assets[0]?.id ?? '');
  const [copied, setCopied] = useState(false);
  const asset = assets.find((item) => item.id === selectedId) ?? assets[0];
  const template = asset ? selectPromptTemplate(asset) : null;
  const prompt = asset ? promptForAsset(asset) : '';
  const grouped = useMemo(
    () => ({
      visual: DEFAULT_PROMPT_TEMPLATES.filter((item) => item.scope === 'visual'),
      audio: DEFAULT_PROMPT_TEMPLATES.filter((item) => item.scope === 'audio'),
    }),
    [],
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (!asset) {
    return (
      <Empty
        icon="✍️"
        title="No hay recursos para generar prompts"
        text="Restaura el catálogo de ejemplo desde el resumen."
      />
    );
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="toolbar">
          <label className="inline-field">
            Recurso
            <select value={asset.id} onChange={(event) => setSelectedId(event.target.value)}>
              {assets.map((item) => (
                <option key={item.id} value={item.id}>
                  {KIND_ICONS[item.kind]} {item.name}
                </option>
              ))}
            </select>
          </label>
          <span className="muted">
            {KIND_LABELS[asset.kind]} · plantilla «{template?.title}» · {formatBytes(asset.fileProcessed)}
          </span>
        </div>

        <div className="prompt-layout">
          <div className="stack tight">
            <div className="section-head">
              <h3>Prompt listo para el proveedor</h3>
              <button type="button" className="link" onClick={() => void copy()}>
                {copied ? 'Copiado' : 'Copiar prompt'}
              </button>
            </div>
            <textarea readOnly rows={10} value={prompt} />
            <p className="muted">
              El prompt combina la plantilla del tipo de recurso con nombre, descripción,
              especificación, idioma, duración y ubicación en el juego.
            </p>
            {template?.negativePrompt && (
              <div className="negative-box">
                <strong>Prompt negativo</strong>
                <p>{template.negativePrompt}</p>
              </div>
            )}
            {asset.prompt && (
              <p className="muted">
                Este recurso conserva el prompt exacto usado en su última generación. Si editas el
                recurso, el prompt borrador se recalcula automáticamente.
              </p>
            )}
          </div>

          <div className="stack tight">
            <div className="mini-card">
              <strong>Variables de la plantilla</strong>
              <ul>
                <li><code>{'{{name}}'}</code> nombre del recurso</li>
                <li><code>{'{{description}}'}</code> descripción o texto hablado</li>
                <li><code>{'{{spec}}'}</code> dimensiones, formato y transparencia</li>
                <li><code>{'{{duration}}'}</code> duración objetivo de audio</li>
                <li><code>{'{{language}}'}</code> idioma principal</li>
                <li><code>{'{{gameLocation}}'}</code> ruta final en el juego</li>
              </ul>
            </div>
            <div className="mini-card">
              <strong>Especificación aplicada</strong>
              <p>{promptForAsset(asset).includes('transparente') ? 'Solicita fondo transparente.' : 'No exige transparencia.'}</p>
              <p>Sin texto generado dentro de la imagen (regla obligatoria de la biblia visual).</p>
            </div>
          </div>
        </div>
      </section>

      <div className="two-cols align-start">
        <section className="card">
          <header className="card-head">
            <h3>Plantillas visuales</h3>
            <span className="muted">{grouped.visual.length}</span>
          </header>
          <ul className="template-list">
            {grouped.visual.map((item) => (
              <li key={item.id}>
                <strong>{item.title}</strong>
                <p>{item.template}</p>
                <small>Negativo: {item.negativePrompt}</small>
              </li>
            ))}
          </ul>
        </section>
        <section className="card">
          <header className="card-head">
            <h3>Plantillas de audio</h3>
            <span className="muted">{grouped.audio.length}</span>
          </header>
          <ul className="template-list">
            {grouped.audio.map((item) => (
              <li key={item.id}>
                <strong>{item.title}</strong>
                <p>{item.template}</p>
                <small>Negativo: {item.negativePrompt}</small>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
