import { useEffect, useState } from 'react';
import {
  PROVIDERS,
  VOICE_SAMPLE_TEXT,
  downloadPiperVoice,
  listElevenLabsVoices,
  piperStoredVoices,
  testElevenLabsVoice,
  testCloudflareImage,
  testGeminiImage,
  testPiperVoice,
  testPixelLabImage,
  testPollinationsImage,
  testScenarioImage,
} from '../core/providers';
import type { ElevenLabsVoice } from '../core/providers';
import {
  CLOUDFLARE_MODELS,
  ELEVENLABS_DEFAULT_VOICE_ID,
  ELEVENLABS_FREE_VOICES,
  ELEVENLABS_MODELS,
  ELEVENLABS_SPANISH_VOICES,
  GEMINI_MODELS,
  PIPER_ENGLISH_VOICES,
  PIPER_SPANISH_VOICES,
  POLLINATIONS_MODELS,
  SCENARIO_DEFAULT_MODEL,
  isElevenLabsFreeSafe,
} from '../core/providerSettings';
import { useFactory } from '../factory-context';

type Status = { kind: 'ok' | 'error' | 'info'; text: string } | null;

function voiceFreePlanHint(category: string): string {
  return isElevenLabsFreeSafe(category) ? 'Válida en plan Free' : 'Requiere plan de pago (HTTP 402)';
}

export default function ProvidersView() {
  const { providerSettings, saveProviderSettings } = useFactory();
  const stored = providerSettings.elevenlabs;
  const storedPiper = providerSettings.piper;
  const storedGemini = providerSettings.gemini;
  const storedPixelLab = providerSettings.pixellab;
  const storedScenario = providerSettings.scenario;
  const storedPollinations = providerSettings.pollinations;
  const storedCloudflare = providerSettings.cloudflare;

  const [apiKey, setApiKey] = useState(stored.apiKey);
  const [voiceId, setVoiceId] = useState(stored.voiceId);
  const [modelId, setModelId] = useState(stored.modelId);
  const [showKey, setShowKey] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const [testing, setTesting] = useState(false);
  const [voices, setVoices] = useState<ElevenLabsVoice[]>([]);
  const [loadingVoices, setLoadingVoices] = useState(false);
  const [voiceSample, setVoiceSample] = useState('');
  const [sampleBusy, setSampleBusy] = useState(false);

  const [piperVoice, setPiperVoice] = useState(storedPiper.voiceId);
  const [piperEnglishVoice, setPiperEnglishVoice] = useState(storedPiper.englishVoiceId);
  const [piperStatus, setPiperStatus] = useState<Status>(null);
  const [piperSample, setPiperSample] = useState('');
  const [piperBusy, setPiperBusy] = useState(false);
  const [piperProgress, setPiperProgress] = useState<number | null>(null);
  const [piperStored, setPiperStored] = useState<string[]>([]);

  const [pollinationsPrompt, setPollinationsPrompt] = useState(
    'Patio de juegos de kinder con árboles, estilo 2D suave, sin texto.',
  );
  const [pollinationsKey, setPollinationsKey] = useState(storedPollinations.apiKey);
  const [pollinationsModel, setPollinationsModel] = useState(storedPollinations.modelId);
  const [pollinationsStatus, setPollinationsStatus] = useState<Status>(null);
  const [pollinationsBusy, setPollinationsBusy] = useState(false);
  const [pollinationsPreview, setPollinationsPreview] = useState('');

  const [cloudflareUrl, setCloudflareUrl] = useState(storedCloudflare.proxyUrl);
  const [cloudflareToken, setCloudflareToken] = useState(storedCloudflare.proxyToken);
  const [cloudflareModel, setCloudflareModel] = useState(storedCloudflare.modelId);
  const [cloudflarePrompt, setCloudflarePrompt] = useState(
    'Patio de juegos de kínder al atardecer, gouache cálido mexicano, árboles y banderines, sin texto.',
  );
  const [cloudflareStatus, setCloudflareStatus] = useState<Status>(null);
  const [cloudflareBusy, setCloudflareBusy] = useState(false);
  const [cloudflarePreview, setCloudflarePreview] = useState('');

  const [geminiKey, setGeminiKey] = useState(storedGemini.apiKey);
  const [geminiModel, setGeminiModel] = useState(storedGemini.modelId);
  const [geminiPrompt, setGeminiPrompt] = useState(
    'Directora Ceci, directora amable de preescolar saludando, estilo pixel art suave, fondo plano.',
  );
  const [geminiStatus, setGeminiStatus] = useState<Status>(null);
  const [geminiBusy, setGeminiBusy] = useState(false);
  const [geminiPreview, setGeminiPreview] = useState('');

  const [pixelLabToken, setPixelLabToken] = useState(storedPixelLab.apiToken);
  const [pixelLabStyle, setPixelLabStyle] = useState(storedPixelLab.style);
  const [pixelLabPrompt, setPixelLabPrompt] = useState(
    'cute preschool principal sprite like Directora Ceci, warm smile, pixel art',
  );
  const [pixelLabStatus, setPixelLabStatus] = useState<Status>(null);
  const [pixelLabBusy, setPixelLabBusy] = useState(false);
  const [pixelLabPreview, setPixelLabPreview] = useState('');
  const [pixelLabBalance, setPixelLabBalance] = useState<string | null>(null);

  const [scenarioKey, setScenarioKey] = useState(storedScenario.apiKey);
  const [scenarioSecret, setScenarioSecret] = useState(storedScenario.apiSecret);
  const [scenarioModel, setScenarioModel] = useState(storedScenario.modelId);
  const [scenarioPrompt, setScenarioPrompt] = useState(
    'A friendly preschool principal like Directora Ceci waving, soft 2D game art, flat colors, plain background.',
  );
  const [scenarioStatus, setScenarioStatus] = useState<Status>(null);
  const [scenarioBusy, setScenarioBusy] = useState(false);
  const [scenarioPreview, setScenarioPreview] = useState('');

  const dirty =
    apiKey !== stored.apiKey || voiceId !== stored.voiceId || modelId !== stored.modelId;
  const keyConfigured = stored.apiKey.trim().length > 0;
  const geminiConfigured = storedGemini.apiKey.trim().length > 0;
  const pixelLabConfigured = storedPixelLab.apiToken.trim().length > 0;
  const scenarioConfigured =
    storedScenario.apiKey.trim().length > 0 && storedScenario.apiSecret.trim().length > 0;
  const pollinationsConfigured = storedPollinations.apiKey.trim().length > 0;
  const pollinationsDirty =
    pollinationsKey !== storedPollinations.apiKey || pollinationsModel !== storedPollinations.modelId;
  const cloudflareConfigured = storedCloudflare.proxyUrl.trim().length > 0;
  const cloudflareDirty =
    cloudflareUrl !== storedCloudflare.proxyUrl ||
    cloudflareToken !== storedCloudflare.proxyToken ||
    cloudflareModel !== storedCloudflare.modelId;
  const activeVoiceName =
    ELEVENLABS_FREE_VOICES.find((voice) => voice.id === voiceId)?.name ??
    ELEVENLABS_SPANISH_VOICES.find((voice) => voice.id === voiceId)?.name ??
    voices.find((voice) => voice.id === voiceId)?.name ??
    null;

  const previewFor = (id: string): string | null =>
    voices.find((voice) => voice.id === id)?.previewUrl ?? null;
  const accountVoices = voices.filter((voice) => isElevenLabsFreeSafe(voice.category));
  const hiddenLibraryCount = voices.length - accountVoices.length;

  useEffect(() => {
    void piperStoredVoices().then(setPiperStored);
  }, []);

  const save = () => {
    const nextVoice = voiceId.trim() || ELEVENLABS_DEFAULT_VOICE_ID;
    setVoiceId(nextVoice);
    saveProviderSettings({
      ...providerSettings,
      elevenlabs: {
        apiKey: apiKey.trim(),
        voiceId: nextVoice,
        modelId,
      },
    });
    setStatus({
      kind: 'ok',
      text: 'Configuración guardada solo en este navegador.',
    });
  };

  const clearKey = () => {
    setApiKey('');
    setVoices([]);
    setVoiceSample('');
    saveProviderSettings({
      ...providerSettings,
      elevenlabs: { apiKey: '', voiceId, modelId },
    });
    setStatus({ kind: 'info', text: 'API key eliminada de este navegador.' });
  };

  const useVoice = (id: string, name: string, category: string) => {
    setVoiceId(id);
    saveProviderSettings({
      ...providerSettings,
      elevenlabs: { apiKey: apiKey.trim(), voiceId: id, modelId },
    });
    setStatus({
      kind: isElevenLabsFreeSafe(category) ? 'ok' : 'info',
      text: isElevenLabsFreeSafe(category)
        ? `Voz ${name} guardada. Usa «Probar voz» para escucharla en español.`
        : `Voz ${name} guardada. Es una voz de biblioteca: el plan Free devolverá HTTP 402 al sintetizar. Escucha su muestra o elige una voz generada o Piper local.`,
    });
  };

  const testConnection = async () => {
    const key = apiKey.trim();
    if (!key) {
      setStatus({ kind: 'error', text: 'Escribe una API key antes de probar la conexión.' });
      return;
    }
    setTesting(true);
    setStatus(null);
    try {
      const list = await listElevenLabsVoices(key);
      setVoices(list);
      const usable = list.filter((voice) => isElevenLabsFreeSafe(voice.category)).length;
      const spanish = list.filter((voice) =>
        (voice.labels.language ?? '').toLowerCase().startsWith('es'),
      ).length;
      setStatus({
        kind: 'ok',
        text: `Conexión correcta. ${list.length} voces: ${usable} utilizables en el plan Free y ${spanish} en español con muestra reproducible.`,
      });
    } catch (error) {
      setStatus({ kind: 'error', text: (error as Error).message });
    } finally {
      setTesting(false);
    }
  };

  const loadVoices = async () => {
    const key = apiKey.trim();
    if (!key) {
      setStatus({ kind: 'error', text: 'Escribe la API key antes de cargar las voces.' });
      return;
    }
    setLoadingVoices(true);
    try {
      const list = await listElevenLabsVoices(key);
      setVoices(list);
      const usable = list.filter((voice) => isElevenLabsFreeSafe(voice.category)).length;
      setStatus({
        kind: 'info',
        text: `Cargadas ${list.length} voces. ${usable} se pueden sintetizar en el plan Free; las ${list.length - usable} de biblioteca muestran su muestra de audio.`,
      });
    } catch (error) {
      setStatus({ kind: 'error', text: (error as Error).message });
    } finally {
      setLoadingVoices(false);
    }
  };

  const runVoiceSample = async () => {
    const key = apiKey.trim();
    if (!key) {
      setStatus({ kind: 'error', text: 'Escribe la API key antes de probar la voz.' });
      return;
    }
    setSampleBusy(true);
    setStatus(null);
    try {
      const dataUrl = await testElevenLabsVoice(VOICE_SAMPLE_TEXT, {
        apiKey: key,
        voiceId: voiceId.trim(),
        modelId,
        languageCode: 'es',
      });
      setVoiceSample(dataUrl);
      setStatus({
        kind: 'ok',
        text: `Voz de prueba generada con ${activeVoiceName ?? voiceId} y el modelo ${modelId}.${
          modelId === 'eleven_multilingual_v2'
            ? ' Multilingual v2 detecta el español automáticamente; para forzar el idioma usa Turbo o Flash.'
            : ' Se envió language_code=es para forzar la pronunciación en español.'
        }`,
      });
    } catch (error) {
      setStatus({ kind: 'error', text: (error as Error).message });
    } finally {
      setSampleBusy(false);
    }
  };

  const savePiper = () => {
    saveProviderSettings({
      ...providerSettings,
      piper: { voiceId: piperVoice, englishVoiceId: piperEnglishVoice },
    });
    setPiperStatus({ kind: 'ok', text: 'Voces de Piper guardadas solo en este navegador.' });
  };

  const downloadPiper = async () => {
    setPiperBusy(true);
    setPiperProgress(0);
    setPiperStatus(null);
    try {
      await downloadPiperVoice(piperVoice, (loaded, total) => {
        setPiperProgress(total > 0 ? Math.round((loaded / total) * 100) : 0);
      });
      setPiperProgress(100);
      setPiperStored(await piperStoredVoices());
      setPiperStatus({
        kind: 'ok',
        text: 'Modelo descargado y guardado en este navegador. Piper ya puede generar sin conexión.',
      });
    } catch (error) {
      setPiperStatus({ kind: 'error', text: (error as Error).message });
    } finally {
      setPiperBusy(false);
    }
  };

  const runPiperSample = async (voice: string, text: string) => {
    setPiperBusy(true);
    setPiperStatus(null);
    try {
      const dataUrl = await testPiperVoice(text, voice);
      setPiperSample(dataUrl);
      setPiperStatus({
        kind: 'ok',
        text: `Voz local generada con ${voice}. La primera descarga del modelo ronda 63 MB.`,
      });
    } catch (error) {
      setPiperStatus({ kind: 'error', text: (error as Error).message });
    } finally {
      setPiperBusy(false);
    }
  };

  const savePollinations = () => {
    saveProviderSettings({
      ...providerSettings,
      pollinations: { apiKey: pollinationsKey.trim(), modelId: pollinationsModel },
    });
    setPollinationsStatus({
      kind: 'ok',
      text: 'Configuración de Pollinations guardada solo en este navegador.',
    });
  };

  const clearPollinations = () => {
    setPollinationsKey('');
    setPollinationsPreview('');
    saveProviderSettings({
      ...providerSettings,
      pollinations: { apiKey: '', modelId: pollinationsModel },
    });
    setPollinationsStatus({ kind: 'info', text: 'API key de Pollinations eliminada de este navegador.' });
  };

  const runPollinationsSample = async () => {
    if (!pollinationsKey.trim()) {
      setPollinationsStatus({
        kind: 'error',
        text: 'Escribe la API key de Pollinations antes de generar.',
      });
      return;
    }
    setPollinationsBusy(true);
    setPollinationsStatus(null);
    try {
      const image = await testPollinationsImage(pollinationsPrompt, {
        apiKey: pollinationsKey.trim(),
        modelId: pollinationsModel,
      });
      setPollinationsPreview(image);
      setPollinationsStatus({
        kind: 'ok',
        text: `Imagen de prueba generada con ${pollinationsModel}. Consumió saldo de pollen de tu cuenta.`,
      });
    } catch (error) {
      setPollinationsStatus({ kind: 'error', text: (error as Error).message });
    } finally {
      setPollinationsBusy(false);
    }
  };

  const saveCloudflare = () => {
    saveProviderSettings({
      ...providerSettings,
      cloudflare: {
        proxyUrl: cloudflareUrl.trim(),
        proxyToken: cloudflareToken.trim(),
        modelId: cloudflareModel,
      },
    });
    setCloudflareStatus({
      kind: 'ok',
      text: 'Configuración de Cloudflare Workers AI guardada solo en este navegador.',
    });
  };

  const clearCloudflare = () => {
    setCloudflareUrl('');
    setCloudflareToken('');
    setCloudflarePreview('');
    saveProviderSettings({
      ...providerSettings,
      cloudflare: { proxyUrl: '', proxyToken: '', modelId: cloudflareModel },
    });
    setCloudflareStatus({
      kind: 'info',
      text: 'Configuración de Cloudflare eliminada de este navegador.',
    });
  };

  const runCloudflareSample = async () => {
    if (!cloudflareUrl.trim()) {
      setCloudflareStatus({
        kind: 'error',
        text: 'Escribe la URL del Worker proxy antes de generar.',
      });
      return;
    }
    setCloudflareBusy(true);
    setCloudflareStatus(null);
    try {
      const image = await testCloudflareImage(cloudflarePrompt, {
        proxyUrl: cloudflareUrl.trim(),
        proxyToken: cloudflareToken.trim(),
        modelId: cloudflareModel,
      });
      setCloudflarePreview(image);
      setCloudflareStatus({
        kind: 'ok',
        text: `Imagen de prueba generada con ${cloudflareModel}. Consumió neuronas de tu cuenta de Workers AI.`,
      });
    } catch (error) {
      setCloudflareStatus({ kind: 'error', text: (error as Error).message });
    } finally {
      setCloudflareBusy(false);
    }
  };

  const saveGemini = () => {
    saveProviderSettings({
      ...providerSettings,
      gemini: { apiKey: geminiKey.trim(), modelId: geminiModel },
    });
    setGeminiStatus({ kind: 'ok', text: 'Configuración de Gemini guardada solo en este navegador.' });
  };

  const clearGemini = () => {
    setGeminiKey('');
    setGeminiPreview('');
    saveProviderSettings({
      ...providerSettings,
      gemini: { apiKey: '', modelId: geminiModel },
    });
    setGeminiStatus({ kind: 'info', text: 'API key de Gemini eliminada de este navegador.' });
  };

  const testGeminiConnection = async () => {
    const key = geminiKey.trim();
    if (!key) {
      setGeminiStatus({ kind: 'error', text: 'Escribe la API key de Gemini antes de probar.' });
      return;
    }
    setGeminiBusy(true);
    setGeminiStatus(null);
    try {
      const response = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1',
        { headers: { 'x-goog-api-key': key } },
      );
      if (!response.ok) {
        setGeminiStatus({
          kind: 'error',
          text: `Gemini respondió HTTP ${response.status}. Revisa la clave y que la API Generative Language esté habilitada.`,
        });
        return;
      }
      setGeminiStatus({
        kind: 'ok',
        text: 'Conexión correcta. La clave puede listar modelos de Gemini.',
      });
    } catch {
      setGeminiStatus({
        kind: 'error',
        text: 'No se pudo contactar a Gemini. Revisa la conexión o si el navegador bloqueó la solicitud.',
      });
    } finally {
      setGeminiBusy(false);
    }
  };

  const runGeminiSample = async () => {
    if (!geminiConfigured) {
      setGeminiStatus({ kind: 'error', text: 'Guarda la API key de Gemini antes de generar una prueba.' });
      return;
    }
    setGeminiBusy(true);
    setGeminiStatus(null);
    try {
      const image = await testGeminiImage(geminiPrompt);
      setGeminiPreview(image);
      setGeminiStatus({
        kind: 'ok',
        text: 'Imagen de prueba generada. Consumió cuota de tu cuenta de Gemini.',
      });
    } catch (error) {
      setGeminiStatus({ kind: 'error', text: (error as Error).message });
    } finally {
      setGeminiBusy(false);
    }
  };

  const savePixelLab = () => {
    saveProviderSettings({
      ...providerSettings,
      pixellab: { apiToken: pixelLabToken.trim(), style: pixelLabStyle },
    });
    setPixelLabStatus({ kind: 'ok', text: 'Configuración de PixelLab guardada solo en este navegador.' });
  };

  const clearPixelLab = () => {
    setPixelLabToken('');
    setPixelLabPreview('');
    setPixelLabBalance(null);
    saveProviderSettings({
      ...providerSettings,
      pixellab: { apiToken: '', style: pixelLabStyle },
    });
    setPixelLabStatus({ kind: 'info', text: 'Token de PixelLab eliminado de este navegador.' });
  };

  const checkPixelLabBalance = async () => {
    const token = pixelLabToken.trim();
    if (!token) {
      setPixelLabStatus({ kind: 'error', text: 'Escribe el token de PixelLab antes de consultar.' });
      return;
    }
    setPixelLabBusy(true);
    setPixelLabStatus(null);
    try {
      const response = await fetch('https://api.pixellab.ai/v1/balance', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        setPixelLabStatus({
          kind: 'error',
          text: `PixelLab respondió HTTP ${response.status}. Revisa el token de la cuenta.`,
        });
        return;
      }
      const payload = (await response.json()) as { usd?: number };
      setPixelLabBalance(typeof payload.usd === 'number' ? `USD ${payload.usd.toFixed(2)}` : 'sin dato');
      setPixelLabStatus({ kind: 'ok', text: 'Conexión correcta.' });
    } catch {
      setPixelLabStatus({
        kind: 'error',
        text: 'No se pudo contactar a PixelLab. Revisa la conexión o si el navegador bloqueó la solicitud.',
      });
    } finally {
      setPixelLabBusy(false);
    }
  };

  const runPixelLabSample = async () => {
    if (!pixelLabConfigured) {
      setPixelLabStatus({ kind: 'error', text: 'Guarda el token de PixelLab antes de generar una prueba.' });
      return;
    }
    setPixelLabBusy(true);
    setPixelLabStatus(null);
    try {
      const image = await testPixelLabImage(pixelLabPrompt);
      setPixelLabPreview(image);
      setPixelLabStatus({
        kind: 'ok',
        text: 'Sprite de prueba generado. Consumió créditos de tu cuenta de PixelLab.',
      });
    } catch (error) {
      setPixelLabStatus({ kind: 'error', text: (error as Error).message });
    } finally {
      setPixelLabBusy(false);
    }
  };

  const saveScenario = () => {
    saveProviderSettings({
      ...providerSettings,
      scenario: {
        apiKey: scenarioKey.trim(),
        apiSecret: scenarioSecret.trim(),
        modelId: scenarioModel.trim() || SCENARIO_DEFAULT_MODEL,
      },
    });
    setScenarioStatus({
      kind: 'ok',
      text: 'Credenciales de Scenario guardadas solo en este navegador.',
    });
  };

  const clearScenario = () => {
    setScenarioKey('');
    setScenarioSecret('');
    setScenarioPreview('');
    saveProviderSettings({
      ...providerSettings,
      scenario: {
        apiKey: '',
        apiSecret: '',
        modelId: scenarioModel.trim() || SCENARIO_DEFAULT_MODEL,
      },
    });
    setScenarioStatus({ kind: 'info', text: 'Credenciales de Scenario eliminadas de este navegador.' });
  };

  const testScenarioConnection = async () => {
    const key = scenarioKey.trim();
    const secret = scenarioSecret.trim();
    if (!key || !secret) {
      setScenarioStatus({ kind: 'error', text: 'Escribe la API key y el secreto de Scenario.' });
      return;
    }
    setScenarioBusy(true);
    setScenarioStatus(null);
    try {
      const response = await fetch('https://api.cloud.scenario.com/v1/models?pageSize=1', {
        headers: {
          Authorization: `Basic ${btoa(`${key}:${secret}`)}`,
          Accept: 'application/json',
        },
      });
      if (!response.ok) {
        setScenarioStatus({
          kind: 'error',
          text: `Scenario respondió HTTP ${response.status}. Revisa la API key, el secreto y sus permisos.`,
        });
        return;
      }
      setScenarioStatus({ kind: 'ok', text: 'Conexión correcta con Scenario.' });
    } catch {
      setScenarioStatus({
        kind: 'error',
        text: 'No se pudo contactar a Scenario. Revisa la conexión o si el navegador bloqueó la solicitud.',
      });
    } finally {
      setScenarioBusy(false);
    }
  };

  const runScenarioSample = async () => {
    if (!scenarioConfigured) {
      setScenarioStatus({
        kind: 'error',
        text: 'Guarda las credenciales de Scenario antes de generar una prueba.',
      });
      return;
    }
    setScenarioBusy(true);
    setScenarioStatus(null);
    try {
      const image = await testScenarioImage(scenarioPrompt);
      setScenarioPreview(image);
      setScenarioStatus({
        kind: 'ok',
        text: 'Imagen de prueba generada con Scenario. Consumió créditos de tu cuenta.',
      });
    } catch (error) {
      setScenarioStatus({ kind: 'error', text: (error as Error).message });
    } finally {
      setScenarioBusy(false);
    }
  };

  return (
    <div className="stack">
      <section className="card">
        <header className="card-head">
          <h3>Estado de proveedores</h3>
          <span className="muted">Intercambiables</span>
        </header>
        <p className="muted">
          Claves y configuración se guardan solo en este navegador. Nunca se incluyen en los
          metadatos ni en el paquete exportado.
        </p>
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
              <span className={provider.available ? 'tag ok' : 'tag'}>
                {provider.available ? 'Disponible' : 'Sin configurar'}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <header className="card-head">
          <h3>ElevenLabs · voces reutilizables</h3>
          <span className={keyConfigured ? 'tag ok' : 'tag warn'}>
            {keyConfigured ? 'Configurado' : 'Sin API key'}
          </span>
        </header>
        <p className="muted">
          ElevenLabs lee la descripción del recurso de audio: escribe ahí el texto exacto que debe
          pronunciar la voz. Las 10 voces gratuitas de abajo funcionan en el plan Free, pero son
          nativas en inglés: al leer español conservan acento extranjero. Para forzar la
          pronunciación en español con esas voces, elige <strong>Turbo v2.5</strong> o{' '}
          <strong>Flash v2.5</strong>: la fábrica envía <code>language_code=es</code> en el request.
          El acento nativo no se puede cambiar por API. Para español latino auténtico hay dos
          caminos: las voces de biblioteca de la tabla «Voces en español latino» (puedes escuchar su
          muestra, pero sintetizarlas por API requiere plan de pago) o Piper local con una voz es_MX,
          sin costo. Tus voces generadas o clonadas sí funcionan en Free. Se solicita MP3 y la
          fábrica lo convierte a WAV de 16 bits en el navegador. Aviso: las cuentas Free creadas
          después de marzo de 2026 pierden el acceso a la API de voz el 31 de diciembre de 2026;
          para producción a largo plazo usa Piper local.
        </p>
        <div className="field-grid">
          <label className="wide">
            API key
            <div className="field-row">
              <input
                type={showKey ? 'text' : 'password'}
                aria-label="ElevenLabs API key"
                value={apiKey}
                onChange={(event) => {
                  setApiKey(event.target.value);
                  setStatus(null);
                }}
                placeholder="xi-api-key de ElevenLabs"
                autoComplete="off"
                spellCheck={false}
              />
              <button type="button" className="btn" onClick={() => setShowKey((value) => !value)}>
                {showKey ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
            <small className="muted">
              Se envía únicamente a api.elevenlabs.io. No se registra en trabajos, consola ni
              exportaciones.
            </small>
          </label>
          <label>
            Voz (voice ID)
            <input
              aria-label="ElevenLabs voice ID"
              value={voiceId}
              onChange={(event) => setVoiceId(event.target.value)}
              placeholder={ELEVENLABS_DEFAULT_VOICE_ID}
              spellCheck={false}
            />
            <small className="muted">
              {activeVoiceName
                ? `Voz activa: ${activeVoiceName}. Guarda o usa una voz de las tablas para cambiarla.`
                : 'Elige una voz de las tablas o pega un voice ID propio.'}
            </small>
          </label>
          <label>
            Modelo
            <select
              aria-label="ElevenLabs model"
              value={modelId}
              onChange={(event) => setModelId(event.target.value)}
            >
              {ELEVENLABS_MODELS.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="actions">
          <button type="button" className="btn primary" onClick={save} disabled={!dirty}>
            Guardar configuración
          </button>
          <button type="button" className="btn" onClick={() => void testConnection()} disabled={testing}>
            {testing ? 'Probando…' : 'Probar conexión'}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => void loadVoices()}
            disabled={loadingVoices || !apiKey.trim()}
          >
            {loadingVoices ? 'Cargando voces…' : 'Cargar voces y muestras'}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => void runVoiceSample()}
            disabled={sampleBusy || !apiKey.trim()}
          >
            {sampleBusy ? 'Generando voz…' : 'Probar voz'}
          </button>
          <button
            type="button"
            className="btn danger"
            onClick={clearKey}
            disabled={!keyConfigured && apiKey.length === 0}
          >
            Borrar clave
          </button>
        </div>
        {status && (
          <div className={`notice ${status.kind}`} role="status">
            <span>{status.text}</span>
          </div>
        )}
        {voiceSample && (
          <div className="audio-sample">
            <span className="muted">Muestra de voz:</span>
            <audio controls preload="metadata" src={voiceSample} />
          </div>
        )}
        <div className="section-head">
          <h3>Voces gratuitas incluidas</h3>
          <span className="tag ok">10 voces</span>
        </div>
        <p className="muted">
          Elige una y se guarda al instante. El modelo multilingüe usa la misma voz para español e
          inglés, pero estas voces son nativas en inglés: en español suenan con acento extranjero.
          Para forzar la pronunciación en español, selecciona Turbo v2.5 o Flash v2.5: la fábrica
          envía <code>language_code=es</code> (o <code>en</code> en recursos en inglés) en cada
          solicitud. El acento nativo de la voz no cambia.
        </p>
        <table className="table">
          <thead>
            <tr>
              <th>Voz</th>
              <th>Estilo</th>
              <th>ID</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {ELEVENLABS_FREE_VOICES.map((voice) => (
              <tr key={voice.id}>
                <td>
                  <strong>{voice.name}</strong>
                </td>
                <td>
                  <small>{voice.style}</small>
                </td>
                <td>
                  <small>{voice.id}</small>
                </td>
                <td>
                  {voiceId === voice.id ? (
                    <span className="tag ok">En uso</span>
                  ) : (
                    <button
                      type="button"
                      className="link"
                      onClick={() => useVoice(voice.id, voice.name, 'premade')}
                    >
                      Usar
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="section-head">
          <h3>Voces en español latino</h3>
          <span className="tag warn">{ELEVENLABS_SPANISH_VOICES.length} de biblioteca</span>
        </div>
        <p className="muted">
          Voces reales en español de México, Colombia y Latinoamérica. Su muestra se puede escuchar
          sin costo; sintetizarlas por API requiere plan de pago y en Free responde HTTP 402. Pulsa
          «Cargar voces y muestras» para traer los audios de tu cuenta. Para español gratis sin
          cuenta, usa Piper local con una voz es_MX.
        </p>
        <table className="table">
          <thead>
            <tr>
              <th>Voz</th>
              <th>Acento</th>
              <th>Estilo</th>
              <th>Muestra</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {ELEVENLABS_SPANISH_VOICES.map((voice) => {
              const preview = previewFor(voice.id);
              return (
                <tr key={voice.id}>
                  <td>
                    <strong>{voice.name}</strong>
                    <br />
                    <small>{voice.id}</small>
                  </td>
                  <td>
                    <small>
                      {voice.accent} · {voice.gender}
                    </small>
                  </td>
                  <td>
                    <small>{voice.style}</small>
                  </td>
                  <td>
                    {preview ? (
                      <audio controls preload="none" src={preview} />
                    ) : (
                      <small className="muted">Carga las voces para escuchar</small>
                    )}
                  </td>
                  <td>
                    {voiceId === voice.id ? (
                      <span className="tag ok">En uso</span>
                    ) : (
                      <button
                        type="button"
                        className="link"
                        onClick={() => useVoice(voice.id, voice.name, 'professional')}
                      >
                        Usar y guardar
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {voices.length > 0 && (
          <>
            <div className="section-head">
              <h3>Voces de tu cuenta</h3>
              <span className="tag ok">{accountVoices.length} utilizables en Free</span>
            </div>
            <p className="muted">
              Voces premade, generadas o clonadas en tu cuenta. Al pulsar «Usar y guardar» la voz
              queda activa para «Probar voz» y para generar recursos.
            </p>
            {accountVoices.length === 0 ? (
              <p className="muted">
                No hay voces propias utilizables en Free. Crea una con Voice Design o clona una voz
                desde el sitio de ElevenLabs.
              </p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Voz</th>
                    <th>Categoría</th>
                    <th>Etiquetas</th>
                    <th>Muestra</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {accountVoices.map((voice) => (
                    <tr key={voice.id}>
                      <td>
                        {voice.name}
                        <br />
                        <small>{voice.id}</small>
                      </td>
                      <td>
                        <span className="tag ok">
                          {voice.category || 'desconocida'} · {voiceFreePlanHint(voice.category)}
                        </span>
                      </td>
                      <td>
                        <small>
                          {Object.entries(voice.labels ?? {})
                            .filter(([, value]) => value)
                            .map(([key, value]) => `${key}: ${value}`)
                            .join(' · ') || '—'}
                        </small>
                      </td>
                      <td>
                        {voice.previewUrl ? (
                          <audio controls preload="none" src={voice.previewUrl} />
                        ) : (
                          <small className="muted">—</small>
                        )}
                      </td>
                      <td>
                        {voiceId === voice.id ? (
                          <span className="tag ok">En uso</span>
                        ) : (
                          <button
                            type="button"
                            className="link"
                            onClick={() => useVoice(voice.id, voice.name, voice.category)}
                          >
                            Usar y guardar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {hiddenLibraryCount > 0 && (
              <p className="muted">
                {hiddenLibraryCount} voces profesionales de otros idiomas no se listan aquí; las de
                español latino aparecen en su propia tabla.
              </p>
            )}
          </>
        )}
      </section>

      <section className="card">
        <header className="card-head">
          <h3>Piper local · voces gratis</h3>
          <span className="tag ok">Sin cuenta</span>
        </header>
        <p className="muted">
          Síntesis de voz que corre dentro del navegador con modelos Piper (VITS). No usa API key,
          no envía el texto a internet y funciona sin conexión después de descargar el modelo
          (~63 MB por voz). Ideal para saludos, diálogos e instrucciones con costo $0. Revisa la
          licencia de cada voz antes de publicarla.
        </p>
        <div className="field-grid">
          <label>
            Voz en español
            <select
              aria-label="Piper Spanish voice"
              value={piperVoice}
              onChange={(event) => setPiperVoice(event.target.value)}
            >
              {PIPER_SPANISH_VOICES.map((voice) => (
                <option key={voice.id} value={voice.id}>
                  {voice.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Voz en inglés
            <select
              aria-label="Piper English voice"
              value={piperEnglishVoice}
              onChange={(event) => setPiperEnglishVoice(event.target.value)}
            >
              {PIPER_ENGLISH_VOICES.map((voice) => (
                <option key={voice.id} value={voice.id}>
                  {voice.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="actions">
          <button type="button" className="btn primary" onClick={savePiper}>
            Guardar configuración
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => void downloadPiper()}
            disabled={piperBusy}
          >
            {piperProgress !== null && piperBusy
              ? `Descargando ${piperProgress}%`
              : 'Descargar modelo'}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => void runPiperSample(piperVoice, VOICE_SAMPLE_TEXT)}
            disabled={piperBusy}
          >
            Probar español
          </button>
          <button
            type="button"
            className="btn"
            onClick={() =>
              void runPiperSample(
                piperEnglishVoice,
                'Hello! I am Miss Nat. Let us learn English together.',
              )
            }
            disabled={piperBusy}
          >
            Probar inglés
          </button>
        </div>
        {piperStatus && (
          <div className={`notice ${piperStatus.kind}`} role="status">
            <span>{piperStatus.text}</span>
          </div>
        )}
        {piperSample && (
          <div className="audio-sample">
            <span className="muted">Muestra local:</span>
            <audio controls preload="metadata" src={piperSample} />
          </div>
        )}
        <p className="muted">
          Voces guardadas en este equipo:{' '}
          {piperStored.length ? piperStored.join(', ') : 'ninguna todavía'}.
        </p>
      </section>

      <section className="card">
        <header className="card-head">
          <h3>Google Gemini · imágenes</h3>
          <span className={geminiConfigured ? 'tag ok' : 'tag warn'}>
            {geminiConfigured ? 'Configurado' : 'Sin API key'}
          </span>
        </header>
        <p className="muted">
          Genera imágenes con los modelos de imagen de Gemini (Nano Banana). La fábrica las ajusta
          al tamaño de la especificación y recorta el fondo plano cuando el recurso pide
          transparencia. Obtén la clave en Google AI Studio; se envía solo a
          generativelanguage.googleapis.com. Importante: el plan gratuito suele tener cuota 0 para
          modelos de imagen (HTTP 429 «limit: 0»); para usarlo hay que activar facturación. Si no
          quieres pagar, usa Pollinations o PixelLab.
        </p>
        <div className="field-grid">
          <label className="wide">
            API key
            <input
              type="password"
              aria-label="Gemini API key"
              value={geminiKey}
              onChange={(event) => {
                setGeminiKey(event.target.value);
                setGeminiStatus(null);
              }}
              placeholder="AIza… de Google AI Studio"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <label>
            Modelo
            <select
              aria-label="Gemini model"
              value={geminiModel}
              onChange={(event) => setGeminiModel(event.target.value)}
            >
              {GEMINI_MODELS.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.label}
                </option>
              ))}
            </select>
          </label>
          <label className="wide">
            Prompt de prueba
            <input
              aria-label="Gemini test prompt"
              value={geminiPrompt}
              onChange={(event) => setGeminiPrompt(event.target.value)}
              spellCheck={false}
            />
          </label>
        </div>
        <div className="actions">
          <button type="button" className="btn primary" onClick={saveGemini}>
            Guardar configuración
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => void testGeminiConnection()}
            disabled={geminiBusy}
          >
            Probar conexión
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => void runGeminiSample()}
            disabled={geminiBusy || !geminiConfigured}
          >
            {geminiBusy ? 'Generando…' : 'Generar imagen de prueba'}
          </button>
          <button
            type="button"
            className="btn danger"
            onClick={clearGemini}
            disabled={!geminiConfigured && geminiKey.length === 0}
          >
            Borrar clave
          </button>
        </div>
        {geminiStatus && (
          <div className={`notice ${geminiStatus.kind}`} role="status">
            <span>{geminiStatus.text}</span>
          </div>
        )}
        {geminiPreview && (
          <div className="sample-image">
            <img src={geminiPreview} alt="Imagen de prueba generada con Gemini" />
          </div>
        )}
      </section>

      <section className="card">
        <header className="card-head">
          <h3>PixelLab · pixel art</h3>
          <span className={pixelLabConfigured ? 'tag ok' : 'tag warn'}>
            {pixelLabConfigured ? 'Configurado' : 'Sin token'}
          </span>
        </header>
        <p className="muted">
          PixelLab genera sprites y escenarios en pixel art con transparencia nativa. El estilo
          Pixflux acepta lienzos de hasta 400×400; Bitforge es una alternativa estilizada de menor
          tamaño. Cada generación consume créditos de tu cuenta.
        </p>
        <div className="field-grid">
          <label className="wide">
            Token de API
            <input
              type="password"
              aria-label="PixelLab token"
              value={pixelLabToken}
              onChange={(event) => {
                setPixelLabToken(event.target.value);
                setPixelLabStatus(null);
              }}
              placeholder="Token de api.pixellab.ai"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <label>
            Estilo
            <select
              aria-label="PixelLab style"
              value={pixelLabStyle}
              onChange={(event) => setPixelLabStyle(event.target.value === 'bitforge' ? 'bitforge' : 'pixflux')}
            >
              <option value="pixflux">Pixflux · rápido</option>
              <option value="bitforge">Bitforge · alternativo</option>
            </select>
          </label>
          <label className="wide">
            Descripción de prueba
            <input
              aria-label="PixelLab test prompt"
              value={pixelLabPrompt}
              onChange={(event) => setPixelLabPrompt(event.target.value)}
              spellCheck={false}
            />
          </label>
        </div>
        <div className="actions">
          <button type="button" className="btn primary" onClick={savePixelLab}>
            Guardar configuración
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => void checkPixelLabBalance()}
            disabled={pixelLabBusy}
          >
            Consultar saldo
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => void runPixelLabSample()}
            disabled={pixelLabBusy || !pixelLabConfigured}
          >
            {pixelLabBusy ? 'Generando…' : 'Generar sprite de prueba'}
          </button>
          <button
            type="button"
            className="btn danger"
            onClick={clearPixelLab}
            disabled={!pixelLabConfigured && pixelLabToken.length === 0}
          >
            Borrar token
          </button>
        </div>
        {pixelLabStatus && (
          <div className={`notice ${pixelLabStatus.kind}`} role="status">
            <span>{pixelLabStatus.text}</span>
            {pixelLabBalance && <strong> · Saldo: {pixelLabBalance}</strong>}
          </div>
        )}
        {pixelLabPreview && (
          <div className="sample-image pixel">
            <img src={pixelLabPreview} alt="Sprite de prueba generado con PixelLab" />
          </div>
        )}
      </section>

      <section className="card">
        <header className="card-head">
          <h3>Cloudflare Workers AI · imágenes</h3>
          <span className={cloudflareConfigured ? 'tag ok' : 'tag warn'}>
            {cloudflareConfigured ? 'Configurado' : 'Sin configurar'}
          </span>
        </header>
        <p className="muted">
          Cloudflare no permite llamar a <code>api.cloudflare.com</code> desde el navegador (CORS).
          Por eso este proveedor usa el Worker incluido en{' '}
          <code>workers/cloudflare-ai-image</code>: se despliega una vez con{' '}
          <code>npx wrangler deploy</code> dentro de esa carpeta y la fábrica solo le envía el
          prompt y el modelo. El Worker usa el binding AI de tu cuenta y no guarda imágenes ni
          claves. FLUX.1 schnell entra en la cuota diaria de Workers AI; Lucid Origin es un modelo
          partner de pago por uso. Sirve para fondos, edificios, interiores y objetos; para
          personajes animados conviene PixelLab.
        </p>
        <div className="field-grid">
          <label className="wide">
            URL del Worker proxy
            <input
              aria-label="Cloudflare Worker URL"
              value={cloudflareUrl}
              onChange={(event) => {
                setCloudflareUrl(event.target.value);
                setCloudflareStatus(null);
              }}
              placeholder="https://aventura-ai-image.TU-USUARIO.workers.dev"
              autoComplete="off"
              spellCheck={false}
            />
            <small className="muted">
              Se envía el prompt solo a esta URL. El token de Cloudflare vive dentro del Worker, no
              en el navegador.
            </small>
          </label>
          <label>
            Token del proxy (opcional)
            <input
              type="password"
              aria-label="Cloudflare proxy token"
              value={cloudflareToken}
              onChange={(event) => {
                setCloudflareToken(event.target.value);
                setCloudflareStatus(null);
              }}
              placeholder="PROXY_TOKEN del Worker"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <label>
            Modelo
            <select
              aria-label="Cloudflare model"
              value={cloudflareModel}
              onChange={(event) => setCloudflareModel(event.target.value)}
            >
              {CLOUDFLARE_MODELS.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.label}
                </option>
              ))}
            </select>
          </label>
          <label className="wide">
            Prompt de prueba
            <input
              aria-label="Cloudflare test prompt"
              value={cloudflarePrompt}
              onChange={(event) => setCloudflarePrompt(event.target.value)}
              spellCheck={false}
            />
          </label>
        </div>
        <div className="actions">
          <button
            type="button"
            className="btn primary"
            onClick={saveCloudflare}
            disabled={!cloudflareDirty}
          >
            Guardar configuración
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => void runCloudflareSample()}
            disabled={cloudflareBusy || !cloudflareUrl.trim()}
          >
            {cloudflareBusy ? 'Generando…' : 'Generar imagen de prueba'}
          </button>
          <button
            type="button"
            className="btn danger"
            onClick={clearCloudflare}
            disabled={!cloudflareConfigured && !cloudflareUrl}
          >
            Borrar configuración
          </button>
        </div>
        <p className="muted">
          FLUX.1 schnell devuelve imágenes cuadradas y la fábrica las ajusta al tamaño del recurso;
          Lucid Origin acepta ancho y alto. Si el Worker responde 401/403, revisa su{' '}
          <code>PROXY_TOKEN</code> y la variable <code>ALLOWED_ORIGIN</code>.
        </p>
        {cloudflareStatus && (
          <div className={`notice ${cloudflareStatus.kind}`} role="status">
            <span>{cloudflareStatus.text}</span>
          </div>
        )}
        {cloudflarePreview && (
          <div className="sample-image">
            <img src={cloudflarePreview} alt="Imagen de prueba generada con Cloudflare Workers AI" />
          </div>
        )}
      </section>

      <section className="card">
        <header className="card-head">
          <h3>Pollinations · imágenes con clave</h3>
          <span className={pollinationsConfigured ? 'tag ok' : 'tag warn'}>
            {pollinationsConfigured ? 'Configurado' : 'Sin API key'}
          </span>
        </header>
        <p className="muted">
          Pollinations ahora exige una API key gratuita y cobra en «pollen». Obtén la clave en{' '}
          <a href="https://auth.pollinations.ai" target="_blank" rel="noreferrer">
            auth.pollinations.ai
          </a>{' '}
          y guárdala aquí: se envía solo a gen.pollinations.ai y vive en este navegador. Sirve para
          fondos, edificios, interiores, objetos y decoración; para personajes usa PixelLab. No
          escribas datos personales en los prompts.
        </p>
        <div className="field-grid">
          <label className="wide">
            API key
            <input
              type="password"
              aria-label="Pollinations API key"
              value={pollinationsKey}
              onChange={(event) => {
                setPollinationsKey(event.target.value);
                setPollinationsStatus(null);
              }}
              placeholder="API key de gen.pollinations.ai"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <label>
            Modelo
            <select
              aria-label="Pollinations model"
              value={pollinationsModel}
              onChange={(event) => setPollinationsModel(event.target.value)}
            >
              {POLLINATIONS_MODELS.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.label}
                </option>
              ))}
            </select>
          </label>
          <label className="wide">
            Prompt de prueba
            <input
              aria-label="Pollinations test prompt"
              value={pollinationsPrompt}
              onChange={(event) => setPollinationsPrompt(event.target.value)}
              spellCheck={false}
            />
          </label>
        </div>
        <div className="actions">
          <button
            type="button"
            className="btn primary"
            onClick={savePollinations}
            disabled={!pollinationsDirty}
          >
            Guardar configuración
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => void runPollinationsSample()}
            disabled={pollinationsBusy || !pollinationsKey.trim()}
          >
            {pollinationsBusy ? 'Generando…' : 'Generar imagen de prueba'}
          </button>
          <button
            type="button"
            className="btn danger"
            onClick={clearPollinations}
            disabled={!pollinationsConfigured && pollinationsKey.length === 0}
          >
            Borrar clave
          </button>
        </div>
        <p className="muted">
          La prueba usa la clave y el modelo del formulario. Guarda la configuración para que la
          generación de recursos los use.
        </p>
        {pollinationsStatus && (
          <div className={`notice ${pollinationsStatus.kind}`} role="status">
            <span>{pollinationsStatus.text}</span>
          </div>
        )}
        {pollinationsPreview && (
          <div className="sample-image">
            <img src={pollinationsPreview} alt="Imagen de prueba generada con Pollinations" />
          </div>
        )}
      </section>

      <section className="card">
        <header className="card-head">
          <h3>Scenario · modelos hospedados</h3>
          <span className={scenarioConfigured ? 'tag ok' : 'tag warn'}>
            {scenarioConfigured ? 'Configurado' : 'Sin credenciales'}
          </span>
        </header>
        <p className="muted">
          Scenario permite usar modelos de imagen hospedados. La autenticación es básica: API key y
          secreto. El modelo debe ser el ID exacto de Scenario (por ejemplo,
          «model_google-gemini-nano-banana-2-1»). La generación puede tardar hasta 3 minutos.
        </p>
        <div className="field-grid">
          <label>
            API key
            <input
              type="password"
              aria-label="Scenario API key"
              value={scenarioKey}
              onChange={(event) => {
                setScenarioKey(event.target.value);
                setScenarioStatus(null);
              }}
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <label>
            Secreto
            <input
              type="password"
              aria-label="Scenario secret"
              value={scenarioSecret}
              onChange={(event) => {
                setScenarioSecret(event.target.value);
                setScenarioStatus(null);
              }}
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <label className="wide">
            Modelo
            <input
              aria-label="Scenario model"
              value={scenarioModel}
              onChange={(event) => setScenarioModel(event.target.value)}
              placeholder={SCENARIO_DEFAULT_MODEL}
              spellCheck={false}
            />
          </label>
          <label className="wide">
            Prompt de prueba
            <input
              aria-label="Scenario test prompt"
              value={scenarioPrompt}
              onChange={(event) => setScenarioPrompt(event.target.value)}
              spellCheck={false}
            />
          </label>
        </div>
        <div className="actions">
          <button type="button" className="btn primary" onClick={saveScenario}>
            Guardar configuración
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => void testScenarioConnection()}
            disabled={scenarioBusy}
          >
            Probar conexión
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => void runScenarioSample()}
            disabled={scenarioBusy || !scenarioConfigured}
          >
            {scenarioBusy ? 'Generando (hasta 3 min)…' : 'Generar imagen de prueba'}
          </button>
          <button
            type="button"
            className="btn danger"
            onClick={clearScenario}
            disabled={!scenarioConfigured && scenarioKey.length === 0 && scenarioSecret.length === 0}
          >
            Borrar credenciales
          </button>
        </div>
        {scenarioStatus && (
          <div className={`notice ${scenarioStatus.kind}`} role="status">
            <span>{scenarioStatus.text}</span>
          </div>
        )}
        {scenarioPreview && (
          <div className="sample-image">
            <img src={scenarioPreview} alt="Imagen de prueba generada con Scenario" />
          </div>
        )}
      </section>

      <section className="card">
        <header className="card-head">
          <h3>Costo y privacidad</h3>
        </header>
        <p className="muted">
          El registro de costos es informativo: el importe real depende de tu plan y no se deduce en
          esta aplicación. Las claves viven en localStorage de este navegador y se envían solo al
          proveedor que elijas. Los archivos generados se guardan dentro de IndexedDB en este equipo
          y no se suben a otros servicios.
        </p>
      </section>
    </div>
  );
}
