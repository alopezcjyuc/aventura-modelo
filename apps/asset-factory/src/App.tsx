import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AssetJob,
  AssetPackageManifest,
  AssetRecord,
  AssetState,
  CostEntry,
  ValidationReport,
} from '@aventura/asset-contracts';
import {
  AssetPackageManifestSchema,
  buildManifest,
  buildValidationReport,
  canTransition,
  promptForAsset,
} from '@aventura/asset-contracts';
import { db, ensureSeeded, resetFactory } from './db';
import { FactoryContext } from './factory-context';
import type { AssetMetaPatch, FactoryNotice } from './factory-context';
import { inspectAssetFile } from './core/fileInspect';
import { providerById } from './core/providers';
import { getProviderSettings, persistProviderSettings } from './core/providerSettings';
import type { ProviderSettings } from './core/providerSettings';
import OverviewView from './views/OverviewView';
import CatalogView from './views/CatalogView';
import BiblesView from './views/BiblesView';
import PromptsView from './views/PromptsView';
import JobsView from './views/JobsView';
import ValidationView from './views/ValidationView';
import ApprovalView from './views/ApprovalView';
import ExportView from './views/ExportView';
import CostsView from './views/CostsView';
import ProvidersView from './views/ProvidersView';

type TabKey =
  | 'resumen'
  | 'catalogo'
  | 'biblias'
  | 'prompts'
  | 'trabajos'
  | 'validacion'
  | 'aprobacion'
  | 'exportar'
  | 'proveedores'
  | 'costos';

const TABS: Array<{ key: TabKey; label: string; icon: string; hint: string }> = [
  {
    key: 'resumen',
    label: 'Resumen',
    icon: '🏭',
    hint: 'Estado general de la fábrica y del flujo de producción.',
  },
  {
    key: 'catalogo',
    label: 'Catálogo',
    icon: '🗂️',
    hint: 'Recursos visuales y sonoros, especificaciones y versiones.',
  },
  {
    key: 'biblias',
    label: 'Biblias',
    icon: '📖',
    hint: 'Reglas visuales y de audio que toda generación debe respetar.',
  },
  {
    key: 'prompts',
    label: 'Prompts',
    icon: '✍️',
    hint: 'Plantillas por tipo de recurso y prompt listo para revisar.',
  },
  {
    key: 'trabajos',
    label: 'Trabajos',
    icon: '⚙️',
    hint: 'Gestor de generaciones, proveedores y resultados.',
  },
  {
    key: 'validacion',
    label: 'Validación',
    icon: '✅',
    hint: 'Dimensiones, transparencia, formato, duración y metadatos.',
  },
  {
    key: 'aprobacion',
    label: 'Aprobación',
    icon: '🔎',
    hint: 'Revisión humana antes de publicar recursos en el juego.',
  },
  {
    key: 'exportar',
    label: 'Exportar',
    icon: '📦',
    hint: 'Paquete JSON con recursos aprobados y su procedencia.',
  },
  {
    key: 'proveedores',
    label: 'Proveedores',
    icon: '🔑',
    hint: 'Piper local gratis; Cloudflare Workers AI vía Worker; Pollinations con clave gratuita; claves de ElevenLabs, Gemini, PixelLab y Scenario guardadas solo en este navegador.',
  },
  {
    key: 'costos',
    label: 'Costos',
    icon: '💰',
    hint: 'Generaciones, créditos, tiempos y errores registrados.',
  },
];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function App() {
  const [tab, setTab] = useState<TabKey>('resumen');
  const [ready, setReady] = useState(false);
  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [jobs, setJobs] = useState<AssetJob[]>([]);
  const [costs, setCosts] = useState<CostEntry[]>([]);
  const [reports, setReports] = useState<Record<string, ValidationReport>>({});
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<FactoryNotice | null>(null);
  const [lastExport, setLastExport] = useState<AssetPackageManifest | null>(null);
  const [providerSettings, setProviderSettings] = useState<ProviderSettings>(() =>
    getProviderSettings(),
  );

  const refresh = useCallback(async () => {
    const [nextAssets, nextJobs, nextCosts, nextReports] = await Promise.all([
      db.assets.toArray(),
      db.jobs.orderBy('createdAt').reverse().toArray(),
      db.costs.orderBy('createdAt').reverse().toArray(),
      db.reports.toArray(),
    ]);
    nextAssets.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    setAssets(nextAssets);
    setJobs(nextJobs);
    setCosts(nextCosts);
    setReports(Object.fromEntries(nextReports.map((report) => [report.assetId, report])));
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        await ensureSeeded();
        if (cancelled) return;
        await refresh();
        setReady(true);
      } catch (error) {
        if (!cancelled) {
          setNotice({
            kind: 'error',
            text: `No se pudo abrir el almacenamiento local: ${(error as Error).message}`,
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 6500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const generate = useCallback(
    async (assetId: string, providerId: string) => {
      const asset = await db.assets.get(assetId);
      if (!asset) return;
      const adapter = providerById(providerId);
      if (!adapter) {
        setNotice({ kind: 'error', text: 'El proveedor seleccionado no existe.' });
        return;
      }
      if (!adapter.available) {
        setNotice({
          kind: 'error',
          text: `${adapter.label} no está configurado. Revisa la disponibilidad y las licencias del proveedor.`,
        });
        return;
      }
      if (adapter.media !== asset.media) {
        setNotice({ kind: 'error', text: 'El proveedor no corresponde al tipo de recurso.' });
        return;
      }
      const estimate = adapter.estimate(asset);
      const startedAt = new Date().toISOString();
      const jobId = `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const prompt = promptForAsset(asset);
      const job: AssetJob = {
        id: jobId,
        assetId: asset.id,
        assetName: asset.name,
        provider: adapter.id,
        model: adapter.model,
        media: asset.media,
        status: 'en-cola',
        prompt,
        credits: estimate.credits,
        estimatedCostMxn: estimate.estimatedCostMxn,
        durationMs: null,
        createdAt: startedAt,
        finishedAt: null,
        message: 'Trabajo en cola. Revisa el costo estimado antes de confirmar.',
        error: null,
      };
      const previousState = asset.state;
      setBusyIds((previous) => [...previous, assetId]);
      try {
        await db.jobs.put(job);
        await db.assets.update(assetId, {
          state: 'en-generacion',
          provider: adapter.id,
          model: adapter.model,
          updatedAt: startedAt,
        });
        await refresh();
        await sleep(220);
        await db.jobs.update(jobId, {
          status: 'en-proceso',
          message: `Generando con ${adapter.label} (${adapter.model}).`,
        });
        await refresh();
        const clock = performance.now();
        const output = await adapter.generate(asset);
        const durationMs = Math.round(performance.now() - clock);
        const finishedAt = new Date().toISOString();
        const nextVersion = asset.fileProcessed ? asset.version + 1 : 1;
        const updated: AssetRecord = {
          ...asset,
          state: 'generado',
          provider: adapter.id,
          model: adapter.model,
          prompt,
          generatedAt: finishedAt,
          version: nextVersion,
          fileOriginal: output.fileOriginal,
          fileProcessed: output.fileProcessed,
          license: asset.license.trim() || 'CC0-1.0',
          provenance: `${adapter.label} · ${adapter.model} · producido en Asset Factory`,
          versions: [
            ...asset.versions,
            {
              version: nextVersion,
              createdAt: finishedAt,
              note: `Generación con ${adapter.label}. ${output.notes}`,
              fileProcessed: output.fileProcessed,
            },
          ],
          updatedAt: finishedAt,
        };
        let report: ValidationReport;
        try {
          const findings = await inspectAssetFile(updated);
          report = buildValidationReport(updated, findings);
        } catch (inspectionError) {
          report = buildValidationReport(updated, {});
          report.issues.unshift({
            code: 'inspect-error',
            level: 'error',
            message: `No se pudo inspeccionar el archivo: ${(inspectionError as Error).message}`,
          });
          report.ok = false;
        }
        await db.transaction('rw', db.assets, db.jobs, db.costs, db.reports, async () => {
          await db.assets.put(updated);
          await db.reports.put(report);
          await db.jobs.update(jobId, {
            status: 'completado',
            durationMs,
            finishedAt,
            message: report.ok
              ? 'Generación completada y validación aprobada.'
              : 'Generación completada con observaciones de validación.',
          });
          await db.costs.put({
            id: `cost-${jobId}`,
            jobId,
            provider: adapter.id,
            media: asset.media,
            credits: estimate.credits,
            estimatedCostMxn: estimate.estimatedCostMxn,
            durationMs,
            outcome: 'completado',
            createdAt: finishedAt,
          });
        });
        await refresh();
        setNotice({
          kind: report.ok ? 'ok' : 'info',
          text: report.ok
            ? `${asset.name}: generación y validación completadas.`
            : `${asset.name}: generación completada; hay observaciones por revisar.`,
        });
      } catch (error) {
        const message = (error as Error).message;
        const finishedAt = new Date().toISOString();
        await db.assets.update(assetId, {
          state: previousState,
          updatedAt: finishedAt,
        });
        await db.jobs.update(jobId, {
          status: 'error',
          finishedAt,
          message: 'La generación no se pudo completar.',
          error: message,
        });
        await db.costs.put({
          id: `cost-${jobId}`,
          jobId,
          provider: adapter.id,
          media: asset.media,
          credits: estimate.credits,
          estimatedCostMxn: estimate.estimatedCostMxn,
          durationMs: 0,
          outcome: 'error',
          createdAt: finishedAt,
        });
        await refresh();
        setNotice({ kind: 'error', text: `Error al generar ${asset.name}: ${message}` });
      } finally {
        setBusyIds((previous) => previous.filter((id) => id !== assetId));
      }
    },
    [refresh],
  );

  const validate = useCallback(
    async (assetId: string) => {
      const asset = await db.assets.get(assetId);
      if (!asset) return;
      if (!asset.fileProcessed) {
        setNotice({ kind: 'error', text: 'Genera el recurso antes de validarlo.' });
        return;
      }
      try {
        const findings = await inspectAssetFile(asset);
        const report = buildValidationReport(asset, findings);
        await db.reports.put(report);
        setNotice({
          kind: report.ok ? 'ok' : 'info',
          text: report.ok
            ? `${asset.name}: validación aprobada.`
            : `${asset.name}: la validación encontró ${report.issues.length} observaciones.`,
        });
      } catch (error) {
        const report = buildValidationReport(asset, {});
        report.issues.unshift({
          code: 'inspect-error',
          level: 'error',
          message: (error as Error).message,
        });
        report.ok = false;
        await db.reports.put(report);
        setNotice({ kind: 'error', text: `No se pudo validar ${asset.name}.` });
      }
      await refresh();
    },
    [refresh],
  );

  const move = useCallback(
    async (assetId: string, target: AssetState) => {
      const asset = await db.assets.get(assetId);
      if (!asset) return;
      if (!canTransition(asset.state, target)) {
        setNotice({
          kind: 'error',
          text: `No se puede pasar de «${asset.state}» a «${target}» directamente.`,
        });
        return;
      }
      if ((target === 'aprobado' || target === 'publicado') && !asset.fileProcessed) {
        setNotice({ kind: 'error', text: 'El recurso debe tener un archivo generado para aprobarse.' });
        return;
      }
      if (target === 'aprobado' || target === 'publicado') {
        const report = await db.reports.get(assetId);
        if (!report || !report.ok) {
          setNotice({
            kind: 'error',
            text: 'La validación debe aprobarse antes de avanzar a revisión final o publicación.',
          });
          return;
        }
      }
      const updatedAt = new Date().toISOString();
      await db.assets.update(assetId, { state: target, updatedAt });
      setNotice({
        kind: target === 'publicado' ? 'ok' : 'info',
        text:
          target === 'publicado'
            ? `${asset.name} publicado. Ya puede incluirse en el paquete del juego.`
            : `${asset.name}: estado actualizado.`,
      });
      await refresh();
    },
    [refresh],
  );

  const deleteAsset = useCallback(
    async (assetId: string) => {
      const asset = await db.assets.get(assetId);
      if (!asset) return;
      const jobs = await db.jobs.where('assetId').equals(assetId).toArray();
      const jobIds = new Set(jobs.map((job) => job.id));
      const costs = await db.costs.toArray();
      const costIds = costs
        .filter((cost) => jobIds.has(cost.jobId))
        .map((cost) => cost.id);
      await db.transaction(
        'rw',
        db.assets,
        db.jobs,
        db.costs,
        db.reports,
        db.removals,
        async () => {
          await db.removals.put({ id: assetId });
          await db.assets.delete(assetId);
          await db.reports.delete(assetId);
          await db.jobs.bulkDelete([...jobIds]);
          await db.costs.bulkDelete(costIds);
        },
      );
      setNotice({
        kind: 'info',
        text: `${asset.name} eliminado. Vuelve a exportar el manifiesto para actualizar el juego.`,
      });
      await refresh();
    },
    [refresh],
  );

  const saveMeta = useCallback(
    async (assetId: string, patch: AssetMetaPatch) => {
      await db.assets.update(assetId, {
        ...patch,
        updatedAt: new Date().toISOString(),
      });
      setNotice({ kind: 'ok', text: 'Metadatos guardados.' });
      await refresh();
    },
    [refresh],
  );

  const exportManifest = useCallback(async () => {
    const manifest = buildManifest(assets);
    if (manifest.totals.assets === 0) {
      setNotice({
        kind: 'info',
        text: 'Aún no hay recursos aprobados o publicados con archivo para exportar.',
      });
      return;
    }
    try {
      AssetPackageManifestSchema.parse(manifest);
    } catch (error) {
      setNotice({ kind: 'error', text: `El manifiesto no es válido: ${(error as Error).message}` });
      return;
    }
    const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `aventura-assets-${manifest.generatedAt.slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setLastExport(manifest);
    setNotice({
      kind: 'ok',
      text: `Paquete exportado con ${manifest.totals.assets} recurso(s).`,
    });
  }, [assets]);

  const resetDemo = useCallback(async () => {
    await resetFactory();
    setLastExport(null);
    setNotice({ kind: 'info', text: 'Catálogo de ejemplo restaurado.' });
    await refresh();
  }, [refresh]);

  const saveProviderSettings = useCallback((settings: ProviderSettings) => {
    const next = persistProviderSettings(settings);
    setProviderSettings(next);
    const ready = [
      next.elevenlabs.apiKey.trim() && next.elevenlabs.voiceId.trim() ? 'ElevenLabs' : '',
      next.gemini.apiKey.trim() ? 'Gemini' : '',
      next.pixellab.apiToken.trim() ? 'PixelLab' : '',
      next.scenario.apiKey.trim() && next.scenario.apiSecret.trim() ? 'Scenario' : '',
      next.pollinations.apiKey.trim() ? 'Pollinations' : '',
      next.cloudflare.proxyUrl.trim() ? 'Cloudflare Workers AI' : '',
    ].filter(Boolean);
    setNotice({
      kind: 'ok',
      text: ready.length
        ? `Configuración guardada. Proveedores activos: ${ready.join(', ')}. Piper local sigue gratis y sin cuenta.`
        : 'Configuración guardada. Piper local funciona gratis sin credenciales.',
    });
  }, []);

  const value = useMemo(
    () => ({
      ready,
      assets,
      jobs,
      costs,
      reports,
      busyIds,
      notice,
      lastExport,
      providerSettings,
      saveProviderSettings,
      generate,
      validate,
      move,
      deleteAsset,
      saveMeta,
      exportManifest,
      resetDemo,
      dismissNotice: () => setNotice(null),
    }),
    [
      ready,
      assets,
      jobs,
      costs,
      reports,
      busyIds,
      notice,
      lastExport,
      providerSettings,
      saveProviderSettings,
      generate,
      validate,
      move,
      deleteAsset,
      saveMeta,
      exportManifest,
      resetDemo,
    ],
  );

  const current = TABS.find((item) => item.key === tab)!;
  const approved = assets.filter(
    (asset) => asset.state === 'aprobado' || asset.state === 'publicado',
  ).length;
  const inReview = assets.filter(
    (asset) => asset.state === 'en-revision' || asset.state === 'generado',
  ).length;

  const view = (() => {
    switch (tab) {
      case 'catalogo':
        return <CatalogView />;
      case 'biblias':
        return <BiblesView />;
      case 'prompts':
        return <PromptsView />;
      case 'trabajos':
        return <JobsView />;
      case 'validacion':
        return <ValidationView />;
      case 'aprobacion':
        return <ApprovalView />;
      case 'exportar':
        return <ExportView />;
      case 'proveedores':
        return <ProvidersView />;
      case 'costos':
        return <CostsView />;
      default:
        return <OverviewView onNavigate={setTab} />;
    }
  })();

  return (
    <FactoryContext.Provider value={value}>
      <div className="app">
        <aside className="sidebar">
          <div className="brand">
            <div className="brand-mark">AF</div>
            <div>
              <strong>Asset Factory</strong>
              <span>Aventura Modelo</span>
            </div>
          </div>
          <nav className="nav" aria-label="Secciones de la fábrica">
            {TABS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={item.key === tab ? 'nav-item active' : 'nav-item'}
                onClick={() => setTab(item.key)}
              >
                <span aria-hidden="true">{item.icon}</span>
                {item.label}
                {item.key === 'aprobacion' && inReview > 0 && (
                  <em className="nav-count">{inReview}</em>
                )}
                {item.key === 'exportar' && approved > 0 && (
                  <em className="nav-count ok">{approved}</em>
                )}
              </button>
            ))}
          </nav>
          <div className="sidebar-foot">
            <span className="dot ok" /> Almacenamiento local listo
            <small>IndexedDB · sin GPU local · costo $0 MXN</small>
          </div>
        </aside>

        <main className="main">
          <header className="topbar">
            <div>
              <h1>{current.label}</h1>
              <p>{current.hint}</p>
            </div>
            <div className="chips">
              <span className="chip">☁️ Independiente del juego</span>
              <span className="chip">🔌 Phaser no requerido</span>
              <span className="chip accent">💸 Costo objetivo $0</span>
            </div>
          </header>

          {notice && (
            <div className={`notice ${notice.kind}`} role="status">
              <span>{notice.text}</span>
              <button type="button" onClick={() => setNotice(null)} aria-label="Cerrar aviso">
                ×
              </button>
            </div>
          )}

          {ready ? <div className="view">{view}</div> : <div className="loading">Preparando catálogo…</div>}
        </main>
      </div>
    </FactoryContext.Provider>
  );
}
