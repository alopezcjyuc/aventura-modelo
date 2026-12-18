import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import type {
  ActivityAttempt,
  Area,
  PackState,
  PlayerInventory,
  PlayerProfile,
  RestoreSummary,
  Settings,
  SkillStatus,
} from '@aventura/shared-types';
import { AREA_LABELS, DEFAULT_SETTINGS, SKILL_STATUS_LABELS } from '@aventura/shared-types';
import type { MissionView, SkillProgressView, StoryStats, SyncStatus } from '@aventura/data-store';
import {
  backupToJson,
  changePin,
  clearAllData,
  createFamily,
  deletePlayerData,
  deleteStory,
  exportBackup,
  getInventory,
  getMissionViews,
  getPackStates,
  getReadStoryIds,
  getRecentAttempts,
  getSettings,
  getSkillProgressViews,
  getStoryStats,
  getSyncStatus,
  hasPin,
  importBackup,
  initStorage,
  isValidPin,
  linkFamily,
  listAllStories,
  listProfiles,
  rotateFamily,
  setPin as storePin,
  syncNow,
  unlinkDevice,
  updateProfile,
  updateSettings,
  verifyPin,
} from '@aventura/data-store';
import QRCode from 'qrcode';
import type { StoryRecord } from '@aventura/story-contracts';
import {
  STORY_THEME_LABELS,
  resolveStoryText,
} from '@aventura/story-contracts';
import { storyCompanionById } from '@aventura/game-data';
import {
  ACTIVITY_BY_ID,
  HAIR_COLORS,
  ITEM_BY_ID,
  MISSIONS,
  PACK_CATALOG,
  SHIRT_COLORS,
  SKIN_TONES,
  SKILLS,
  characterById,
  STORY_PACK_ID,
} from '@aventura/game-data';
import { iconUrl } from '../icons';
import { ensurePack } from '../packs';
import { markStoryPackReady, storySceneUrl } from '../story/sceneAssets';
import {
  formatRemainingMs,
  normalizePlayLimitMinutes,
  PLAY_LIMIT_PRESETS,
  PLAY_LIMIT_STORAGE_KEY,
  readPlayLimitState,
  resetPlayLimitState,
  type PlayLimitState,
} from '../game/playLimitState';

type AuthState = 'loading' | 'setup' | 'locked' | 'unlocked';
type Tab = 'players' | 'time' | 'progress' | 'activity' | 'stories' | 'sync' | 'settings';
type NoticeKind = 'success' | 'error' | 'info';

interface Notice {
  kind: NoticeKind;
  text: string;
}

interface ConfirmState {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  action: () => Promise<void> | void;
}

interface PlayerData {
  progress: SkillProgressView[];
  attempts: ActivityAttempt[];
  missions: MissionView[];
  inventory: PlayerInventory[];
}

interface PinStatus {
  kind: 'error' | 'success';
  text: string;
}

const AREAS: Area[] = ['lectura', 'matematicas', 'ingles'];

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'players', label: 'Jugadores' },
  { id: 'time', label: 'Tiempo' },
  { id: 'progress', label: 'Progreso' },
  { id: 'activity', label: 'Actividad' },
  { id: 'stories', label: 'Cuentos' },
  { id: 'sync', label: 'Familia' },
  { id: 'settings', label: 'Ajustes' },
];

const STATUS_CLASS: Record<SkillStatus, string> = {
  'no-explorada': 'status-discover',
  introducida: 'status-introduced',
  practica: 'status-practice',
  consolidacion: 'status-consolidating',
  dominada: 'status-mastered',
};

const dateTimeFormatter = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'medium',
  timeStyle: 'short',
});
const dateFormatter = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' });

function formatDateTime(value: number): string {
  return dateTimeFormatter.format(new Date(value));
}

function formatDate(value: number | null): string {
  return value ? dateFormatter.format(new Date(value)) : 'Sin fecha';
}

function formatPlaytime(totalSeconds: number): string {
  if (totalSeconds < 60) return `${totalSeconds} s`;
  const minutes = Math.floor(totalSeconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

function familyLink(code: string): string {
  return `${window.location.origin}${window.location.pathname}?familia=${encodeURIComponent(code)}`;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'Ocurrió un error inesperado. Inténtalo de nuevo.';
}

function summaryText(summary: RestoreSummary): string {
  return `Respaldo restaurado: ${summary.profiles} perfiles, ${summary.skillProgress} avances y ${summary.attempts} intentos.`;
}

function Avatar({ profile, size = 64 }: { profile: PlayerProfile; size?: number }) {
  const { customization } = profile;
  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        background: SKIN_TONES[customization.skinTone].hex,
      }}
      aria-hidden="true"
    >
      <span
        className="avatar-body"
        style={{ background: SHIRT_COLORS[customization.shirtColor].hex }}
      />
      <span
        className={`avatar-hair hair-${customization.hairStyle}`}
        style={{ background: HAIR_COLORS[customization.hairColor].hex }}
      />
      <span className="avatar-eye avatar-eye-left" />
      <span className="avatar-eye avatar-eye-right" />
      <span className="avatar-mouth" />
      {customization.accessory !== 'ninguno' && (
        <span className={`avatar-accessory accessory-${customization.accessory}`} />
      )}
    </span>
  );
}

function EmptyState({
  icon,
  title,
  children,
}: {
  icon: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon" aria-hidden="true">
        {icon}
      </span>
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}

function LoadingCard({ label }: { label: string }) {
  return (
    <div className="loading-card">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

function StatCard({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="stat-card">
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      <span className="stat-note">{note}</span>
    </div>
  );
}

function PinGate({
  mode,
  busy,
  error,
  onSubmit,
}: {
  mode: 'setup' | 'locked';
  busy: boolean;
  error: string | null;
  onSubmit: (pin: string, confirmation?: string) => void | Promise<void>;
}) {
  const [pin, setPin] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [localError, setLocalError] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError('');
    if (!isValidPin(pin)) {
      setLocalError('Usa entre 4 y 8 dígitos.');
      return;
    }
    if (mode === 'setup' && pin !== confirmation) {
      setLocalError('Los dos PIN no coinciden.');
      return;
    }
    void onSubmit(pin, mode === 'setup' ? confirmation : undefined);
  };

  const sanitize = (value: string) => value.replace(/\D/g, '').slice(0, 8);

  return (
    <div className="gate-wrap">
      <section className="gate-card">
        <span className="gate-badge">Acceso para adultos</span>
        <h2>{mode === 'setup' ? 'Crea tu PIN' : 'Panel protegido'}</h2>
        <p className="gate-copy">
          {mode === 'setup'
            ? 'Elige un PIN de 4 a 8 dígitos para revisar el progreso y cambiar los ajustes del juego.'
            : 'Ingresa tu PIN para ver el progreso, los ajustes y los respaldos de Aventura Modelo.'}
        </p>
        <form className="pin-form" onSubmit={handleSubmit}>
          <label>
            <span>{mode === 'setup' ? 'Nuevo PIN' : 'PIN'}</span>
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              maxLength={8}
              value={pin}
              onChange={(event) => setPin(sanitize(event.target.value))}
              placeholder="4 a 8 dígitos"
              autoFocus
            />
          </label>
          {mode === 'setup' && (
            <label>
              <span>Confirma el PIN</span>
              <input
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                maxLength={8}
                value={confirmation}
                onChange={(event) => setConfirmation(sanitize(event.target.value))}
                placeholder="Repite el PIN"
              />
            </label>
          )}
          {(localError || error) && (
            <p className="form-error" role="alert">
              {localError || error}
            </p>
          )}
          <button className="button primary wide" type="submit" disabled={busy || pin.length < 4}>
            {busy ? 'Verificando…' : mode === 'setup' ? 'Crear PIN y entrar' : 'Entrar al panel'}
          </button>
        </form>
        <p className="fineprint">
          El PIN se guarda cifrado en este dispositivo con PBKDF2. No se envía a internet.
        </p>
        <a className="button secondary wide" href="./index.html">
          Volver al juego
        </a>
      </section>
      <aside className="gate-side">
        <h3>Todo el progreso, en un solo lugar</h3>
        <ul className="check-list">
          <li>Revisa estrellas, habilidades y tiempo de juego de cada niño.</li>
          <li>Ajusta el volumen, la música y la voz.</li>
          <li>Exporta un respaldo o restaura uno anterior.</li>
          <li>Los datos viven solo en este navegador. Sin anuncios ni compras.</li>
        </ul>
        <div className="gate-note">
          <strong>Consejo</strong>
          <p>Usa un PIN que los niños no conozcan, pero que puedas recordar.</p>
        </div>
      </aside>
    </div>
  );
}

export function App() {
  const [auth, setAuth] = useState<AuthState>('loading');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('players');
  const [players, setPlayers] = useState<PlayerProfile[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [playerData, setPlayerData] = useState<PlayerData | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [settings, setSettings] = useState<Settings>({ ...DEFAULT_SETTINGS });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [pinForm, setPinForm] = useState({ current: '', next: '', confirmation: '' });
  const [pinStatus, setPinStatus] = useState<PinStatus | null>(null);
  const [pinBusy, setPinBusy] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const [stories, setStories] = useState<StoryRecord[]>([]);
  const [storyReadIds, setStoryReadIds] = useState<string[]>([]);
  const [storyStats, setStoryStats] = useState<StoryStats | null>(null);
  const [storyPreview, setStoryPreview] = useState<StoryRecord | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null);
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncInfo, setSyncInfo] = useState<string | null>(null);
  const [linkCode, setLinkCode] = useState(
    () => new URLSearchParams(window.location.search).get('familia') ?? '',
  );
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [packStates, setPackStates] = useState<PackState[]>([]);
  const [packBusy, setPackBusy] = useState<string | null>(null);
  const [playLimitState, setPlayLimitState] = useState<PlayLimitState | null>(null);
  const [customMinutes, setCustomMinutes] = useState('');

  const settingsTimer = useRef<number | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const loadPlayers = useCallback(async () => {
    const list = await listProfiles();
    setPlayers(list);
    setSelectedId((previous) =>
      previous && list.some((profile) => profile.id === previous)
        ? previous
        : (list[0]?.id ?? null),
    );
  }, []);

  const loadSettings = useCallback(async () => {
    setSettings(await getSettings());
  }, []);

  const lockPanel = useCallback(() => {
    setAuth('locked');
    setAuthError(null);
    setNotice(null);
    setTab('players');
    setPlayerData(null);
    setEditingId(null);
    setEditName('');
    setPinStatus(null);
    setPinForm({ current: '', next: '', confirmation: '' });
    setStories([]);
    setStoryStats(null);
    setStoryReadIds([]);
    setStoryPreview(null);
    setSyncInfo(null);
    setSyncError(null);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await initStorage();
        const protectedPanel = await hasPin();
        if (active) setAuth(protectedPanel ? 'locked' : 'setup');
      } catch (error) {
        if (active) {
          setAuth('setup');
          setAuthError(errorMessage(error));
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (auth !== 'unlocked') return;
    let active = true;
    getSyncStatus()
      .then((status) => {
        if (active) setSyncStatus(status);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [auth, refreshKey]);

  useEffect(() => {
    if (auth !== 'unlocked') return;
    let active = true;
    getPackStates()
      .then((states) => {
        if (!active) return;
        markStoryPackReady(states.some((state) => state.id === STORY_PACK_ID));
        setPackStates(states);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [auth, refreshKey]);

  useEffect(() => {
    const code = syncStatus?.code;
    if (!code) {
      setQrDataUrl(null);
      return;
    }
    let active = true;
    QRCode.toDataURL(familyLink(code), {
      width: 480,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#14324e', light: '#fffdf8' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [syncStatus?.code]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 7000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (auth !== 'unlocked') return;
    const refresh = () => setPlayLimitState(readPlayLimitState());
    refresh();
    const timer = window.setInterval(refresh, 500);
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === PLAY_LIMIT_STORAGE_KEY) refresh();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('storage', onStorage);
    };
  }, [auth]);

  useEffect(() => {
    const limit = settings.playLimitMinutes;
    if (limit !== null) setCustomMinutes(String(limit));
  }, [settings.playLimitMinutes]);

  useEffect(() => {
    if (!confirm) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !confirmBusy) setConfirm(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirm, confirmBusy]);

  useEffect(() => {
    return () => {
      if (settingsTimer.current !== null) window.clearTimeout(settingsTimer.current);
    };
  }, []);

  useEffect(() => {
    if (auth !== 'unlocked' || !selectedId) {
      setPlayerData(null);
      return;
    }
    let active = true;
    setDataLoading(true);
    Promise.all([
      getSkillProgressViews(selectedId, SKILLS),
      getRecentAttempts(selectedId, 80),
      getMissionViews(selectedId, MISSIONS),
      getInventory(selectedId),
    ])
      .then(([progress, attempts, missions, inventory]) => {
        if (!active) return;
        setPlayerData({ progress, attempts, missions, inventory });
      })
      .catch((error) => {
        if (!active) return;
        setPlayerData(null);
        setNotice({ kind: 'error', text: errorMessage(error) });
      })
      .finally(() => {
        if (active) setDataLoading(false);
      });
    return () => {
      active = false;
    };
  }, [auth, selectedId, refreshKey]);

  useEffect(() => {
    if (auth !== 'unlocked') return;
    let active = true;
    listAllStories()
      .then((list) => {
        if (active) setStories(list);
      })
      .catch((error) => {
        if (active) setNotice({ kind: 'error', text: errorMessage(error) });
      });
    return () => {
      active = false;
    };
  }, [auth, refreshKey]);

  useEffect(() => {
    if (auth !== 'unlocked' || !selectedId) {
      setStoryStats(null);
      setStoryReadIds([]);
      return;
    }
    let active = true;
    Promise.all([getStoryStats(selectedId), getReadStoryIds(selectedId)])
      .then(([stats, reads]) => {
        if (!active) return;
        setStoryStats(stats);
        setStoryReadIds(reads);
      })
      .catch(() => {
        if (active) {
          setStoryStats(null);
          setStoryReadIds([]);
        }
      });
    return () => {
      active = false;
    };
  }, [auth, selectedId, refreshKey, stories]);

  useEffect(() => {
    if (auth !== 'unlocked') return;
    let lastActivity = Date.now();
    const bump = () => {
      lastActivity = Date.now();
    };
    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'focus'];
    events.forEach((event) => window.addEventListener(event, bump));
    const timer = window.setInterval(() => {
      if (Date.now() - lastActivity > 10 * 60 * 1000) {
        lockPanel();
      }
    }, 60_000);
    return () => {
      events.forEach((event) => window.removeEventListener(event, bump));
      window.clearInterval(timer);
    };
  }, [auth, lockPanel]);

  const selectedProfile = useMemo(
    () => players.find((profile) => profile.id === selectedId) ?? null,
    [players, selectedId],
  );

  const handleSetup = async (pin: string, confirmation?: string) => {
    setAuthError(null);
    if (confirmation !== undefined && pin !== confirmation) {
      setAuthError('Los dos PIN no coinciden.');
      return;
    }
    if (!isValidPin(pin)) {
      setAuthError('El PIN debe tener entre 4 y 8 dígitos.');
      return;
    }
    setAuthBusy(true);
    try {
      await storePin(pin);
      await loadPlayers();
      await loadSettings();
      setAuth('unlocked');
      setNotice({ kind: 'success', text: 'PIN creado. El panel quedó protegido.' });
    } catch (error) {
      setAuthError(errorMessage(error));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleUnlock = async (pin: string) => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const valid = await verifyPin(pin);
      if (!valid) {
        setAuthError('Ese PIN no coincide. Inténtalo de nuevo.');
        return;
      }
      await loadPlayers();
      await loadSettings();
      setAuth('unlocked');
    } catch (error) {
      setAuthError(errorMessage(error));
    } finally {
      setAuthBusy(false);
    }
  };

  const beginRename = (profile: PlayerProfile) => {
    setEditingId(profile.id);
    setEditName(profile.nickname);
  };

  const saveRename = async (event: FormEvent<HTMLFormElement>, profileId: string) => {
    event.preventDefault();
    const nickname = editName.trim().slice(0, 14);
    if (!nickname) {
      setNotice({ kind: 'error', text: 'El nombre no puede quedar vacío.' });
      return;
    }
    try {
      await updateProfile(profileId, { nickname });
      setEditingId(null);
      setEditName('');
      await loadPlayers();
      setRefreshKey((value) => value + 1);
      setNotice({ kind: 'success', text: 'Nombre actualizado.' });
    } catch (error) {
      setNotice({ kind: 'error', text: errorMessage(error) });
    }
  };

  const requestDeletePlayer = (profile: PlayerProfile) => {
    setConfirm({
      title: `¿Borrar a ${profile.nickname}?`,
      message:
        'Se eliminarán sus estrellas, avances, misiones, insignias y cuentos. Esta acción no se puede deshacer.',
      confirmLabel: 'Borrar jugador',
      danger: true,
      action: async () => {
        await deletePlayerData(profile.id);
        await loadPlayers();
        setRefreshKey((value) => value + 1);
        setNotice({ kind: 'success', text: `Borramos el perfil de ${profile.nickname}.` });
      },
    });
  };

  const requestDeleteStory = (story: StoryRecord) => {
    setConfirm({
      title: `¿Borrar «${story.title}»?`,
      message:
        'El cuento se quitará de Mis cuentos y de este dispositivo. Esta acción no se puede deshacer.',
      confirmLabel: 'Borrar cuento',
      danger: true,
      action: async () => {
        await deleteStory(story.id);
        setStories((previous) => previous.filter((entry) => entry.id !== story.id));
        setStoryPreview(null);
        setRefreshKey((value) => value + 1);
        setNotice({ kind: 'success', text: 'El cuento se borró del dispositivo.' });
      },
    });
  };

  const exportStory = (story: StoryRecord) => {
    try {
      const blob = new Blob([JSON.stringify(story, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${story.title.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')}.json`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setNotice({ kind: 'success', text: 'Exportamos el cuento como JSON.' });
    } catch (error) {
      setNotice({ kind: 'error', text: errorMessage(error) });
    }
  };

  const refreshAfterSync = async () => {
    await loadPlayers();
    await loadSettings();
    setRefreshKey((value) => value + 1);
    setSyncStatus(await getSyncStatus());
  };

  const handleCreateFamily = async () => {
    setSyncBusy(true);
    setSyncError(null);
    setSyncInfo(null);
    try {
      await createFamily();
      await refreshAfterSync();
      setSyncInfo(
        'Familia creada. Comparte el código o el QR con los otros dispositivos de la casa.',
      );
    } catch (error) {
      setSyncError(errorMessage(error));
    } finally {
      setSyncBusy(false);
    }
  };

  const handleLinkFamily = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSyncBusy(true);
    setSyncError(null);
    setSyncInfo(null);
    try {
      await linkFamily(linkCode);
      await refreshAfterSync();
      setLinkCode('');
      setSyncInfo('Este dispositivo quedó enlazado y sus datos ya viajan cifrados.');
    } catch (error) {
      setSyncError(errorMessage(error));
    } finally {
      setSyncBusy(false);
    }
  };

  const handleSyncNow = async () => {
    setSyncBusy(true);
    setSyncError(null);
    setSyncInfo(null);
    try {
      const result = await syncNow();
      await refreshAfterSync();
      setSyncInfo(
        result.pushed === 0 && result.pulled === 0
          ? 'Todo estaba al día.'
          : `Sincronizado: ${result.pushed} datos enviados y ${result.pulled} recibidos.`,
      );
    } catch (error) {
      setSyncError(errorMessage(error));
    } finally {
      setSyncBusy(false);
    }
  };

  const copyFamilyCode = async () => {
    const code = syncStatus?.code;
    if (!code) return;
    setSyncError(null);
    try {
      await navigator.clipboard.writeText(code);
      setSyncInfo('Código copiado al portapapeles.');
    } catch {
      setSyncError('No se pudo copiar. Mantén pulsado el código para copiarlo a mano.');
    }
  };

  const requestRotateCode = () => {
    setConfirm({
      title: '¿Cambiar el código familiar?',
      message:
        'Se generará un código nuevo y los otros dispositivos deberán enlazarse otra vez. Los datos locales y de la nube no se borran.',
      confirmLabel: 'Cambiar código',
      action: async () => {
        setSyncError(null);
        setSyncInfo(null);
        await rotateFamily();
        await refreshAfterSync();
        setSyncInfo('Código actualizado. Vuelve a enlazar los demás dispositivos con el nuevo.');
      },
    });
  };

  const requestUnlinkDevice = () => {
    setConfirm({
      title: '¿Desvincular este dispositivo?',
      message:
        'Este dispositivo dejará de enviar y recibir datos de la familia. El progreso guardado aquí se queda como está.',
      confirmLabel: 'Desvincular',
      action: async () => {
        setSyncError(null);
        setSyncInfo(null);
        await unlinkDevice();
        await refreshAfterSync();
        setNotice({ kind: 'success', text: 'Este dispositivo ya no está enlazado a la familia.' });
      },
    });
  };

  const requestClearAll = () => {
    setConfirm({
      title: '¿Borrar todos los datos?',
      message:
        'Se eliminarán los dos perfiles, todo el progreso, los ajustes y el PIN de este dispositivo. No se puede deshacer. Te recomendamos exportar un respaldo antes.',
      confirmLabel: 'Borrar todo',
      danger: true,
      action: async () => {
        await clearAllData();
        resetPlayLimitState(null);
        setPlayLimitState(null);
        setCustomMinutes('');
        setPlayers([]);
        setSelectedId(null);
        setPlayerData(null);
        setSettings({ ...DEFAULT_SETTINGS });
        setAuth('setup');
        setAuthError(null);
        setTab('players');
        setNotice({
          kind: 'success',
          text: 'Todos los datos fueron eliminados. Puedes crear un PIN nuevo cuando quieras.',
        });
      },
    });
  };

  const runConfirm = async () => {
    if (!confirm || confirmBusy) return;
    setConfirmBusy(true);
    try {
      await confirm.action();
      setConfirm(null);
    } catch (error) {
      setConfirm(null);
      setNotice({ kind: 'error', text: errorMessage(error) });
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleVolume = (key: 'volume' | 'musicVolume', value: number) => {
    const patch = key === 'volume' ? { volume: value } : { musicVolume: value };
    setSettings((previous) => ({ ...previous, ...patch }));
    if (settingsTimer.current !== null) window.clearTimeout(settingsTimer.current);
    settingsTimer.current = window.setTimeout(() => {
      void updateSettings(patch).catch((error) => {
        setNotice({ kind: 'error', text: errorMessage(error) });
      });
    }, 250);
  };

  const handleToggle = (
    key: 'muted' | 'speechEnabled' | 'browserVoiceFallback' | 'reducedMotion',
    value: boolean,
  ) => {
    const patch = { [key]: value };
    setSettings((previous) => ({ ...previous, ...patch }));
    void updateSettings(patch).catch((error) => {
      setNotice({ kind: 'error', text: errorMessage(error) });
    });
  };

  const applyPlayLimit = async (minutes: number | null) => {
    const normalized = normalizePlayLimitMinutes(minutes);
    try {
      const next = await updateSettings({ playLimitMinutes: normalized });
      setSettings(next);
      const state = resetPlayLimitState(normalized);
      setPlayLimitState(state);
      if (normalized === null) setCustomMinutes('');
      else setCustomMinutes(String(normalized));
      setNotice({
        kind: 'success',
        text:
          normalized === null
            ? 'Límite de tiempo desactivado. El juego ya no se bloqueará por tiempo.'
            : `Límite guardado: ${normalized} ${normalized === 1 ? 'minuto' : 'minutos'}. El contador se reinició.`,
      });
    } catch (error) {
      setNotice({ kind: 'error', text: errorMessage(error) });
    }
  };

  const handleResetPlayLimit = () => {
    const limit = settings.playLimitMinutes;
    if (limit === null) return;
    const state = resetPlayLimitState(limit);
    setPlayLimitState(state);
    setNotice({
      kind: 'success',
      text: 'Contador reiniciado. El juego se desbloqueó y volverá a correr al pulsar «Jugar».',
    });
  };

  const handleCustomPlayLimit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = Number.parseInt(customMinutes, 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 240) {
      setNotice({ kind: 'error', text: 'Escribe un límite entre 1 y 240 minutos.' });
      return;
    }
    void applyPlayLimit(parsed);
  };

  const handleDownloadPack = async (id: string) => {
    if (packBusy) return;
    setPackBusy(id);
    try {
      const result = await ensurePack(id);
      const states = await getPackStates();
      markStoryPackReady(states.some((state) => state.id === STORY_PACK_ID));
      setPackStates(states);
      setNotice({
        kind: 'success',
        text: result.downloaded
          ? 'Paquete descargado. Ya funciona sin conexión en este dispositivo.'
          : 'El paquete ya estaba actualizado.',
      });
    } catch (error) {
      console.warn(error);
      setNotice({
        kind: 'error',
        text: 'No se pudo descargar el paquete. Revisa la conexión e inténtalo de nuevo.',
      });
    } finally {
      setPackBusy(null);
    }
  };

  const handleExport = async () => {
    setBackupBusy(true);
    try {
      const backup = await exportBackup();
      const blob = new Blob([backupToJson(backup)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      link.href = url;
      link.download = `aventura-modelo-respaldo-${stamp}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setNotice({ kind: 'success', text: 'Respaldo descargado. Guárdalo en un lugar seguro.' });
    } catch (error) {
      setNotice({ kind: 'error', text: errorMessage(error) });
    } finally {
      setBackupBusy(false);
    }
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const raw: unknown = JSON.parse(await file.text());
      setConfirm({
        title: 'Restaurar respaldo',
        message: `Se reemplazarán los datos actuales con el archivo "${file.name}". El PIN actual se conserva.`,
        confirmLabel: 'Restaurar respaldo',
        action: async () => {
          const previousLimit = (await getSettings()).playLimitMinutes;
          const summary = await importBackup(raw);
          await loadPlayers();
          await loadSettings();
          const nextSettings = await getSettings();
          if (nextSettings.playLimitMinutes !== previousLimit) {
            setPlayLimitState(resetPlayLimitState(nextSettings.playLimitMinutes));
          }
          setRefreshKey((value) => value + 1);
          setNotice({ kind: 'success', text: summaryText(summary) });
        },
      });
    } catch {
      setNotice({
        kind: 'error',
        text: 'No pudimos leer el archivo. Elige un respaldo .json creado por Aventura Modelo.',
      });
    }
  };

  const handleChangePin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPinStatus(null);
    if (!isValidPin(pinForm.next)) {
      setPinStatus({ kind: 'error', text: 'El PIN nuevo debe tener entre 4 y 8 dígitos.' });
      return;
    }
    if (pinForm.next !== pinForm.confirmation) {
      setPinStatus({ kind: 'error', text: 'El PIN nuevo y su confirmación no coinciden.' });
      return;
    }
    setPinBusy(true);
    try {
      const changed = await changePin(pinForm.current, pinForm.next);
      if (!changed) {
        setPinStatus({ kind: 'error', text: 'El PIN actual no es correcto.' });
        return;
      }
      setPinForm({ current: '', next: '', confirmation: '' });
      setPinStatus({ kind: 'success', text: 'PIN actualizado correctamente.' });
    } catch (error) {
      setPinStatus({ kind: 'error', text: errorMessage(error) });
    } finally {
      setPinBusy(false);
    }
  };

  const totalStars = players.reduce((sum, profile) => sum + profile.stars, 0);
  const totalPlaytime = players.reduce((sum, profile) => sum + profile.playSeconds, 0);

  const progressViews = playerData?.progress ?? [];
  const attempts = playerData?.attempts ?? [];
  const missions = playerData?.missions ?? [];
  const inventory = playerData?.inventory ?? [];
  const masteredCount = progressViews.filter(
    (view) => view.progress?.status === 'dominada',
  ).length;
  const attemptsCorrect = attempts.filter((attempt) => attempt.correct).length;
  const accuracy = attempts.length
    ? Math.round((attemptsCorrect / attempts.length) * 100)
    : 0;

  const groupedSkills = useMemo(
    () =>
      AREAS.map((area) => ({
        area,
        entries: progressViews.filter((view) => view.skill.area === area),
      })),
    [progressViews],
  );

  const renderPlayerSwitcher = () => (
    <label className="player-switcher">
      <span>Jugador</span>
      <select
        value={selectedId ?? ''}
        onChange={(event) => setSelectedId(event.target.value || null)}
      >
        {players.map((profile) => (
          <option key={profile.id} value={profile.id}>
            {profile.nickname}
          </option>
        ))}
      </select>
    </label>
  );

  const renderPlayersTab = () => (
    <section className="tab-panel">
      <div className="section-heading">
        <div>
          <h2>Jugadores</h2>
          <p>Dos perfiles independientes, cada uno con su propio progreso.</p>
        </div>
        <span className="muted">{players.length} de 2 perfiles</span>
      </div>

      <div className="stat-grid">
        <StatCard label="Jugadores" value={`${players.length} / 2`} note="Perfiles locales" />
        <StatCard label="Estrellas totales" value={`${totalStars}`} note="Ganadas explorando" />
        <StatCard
          label="Tiempo de juego"
          value={formatPlaytime(totalPlaytime)}
          note="Tiempo acumulado"
        />
      </div>

      {players.length === 0 ? (
        <EmptyState icon="+" title="Todavía no hay jugadores">
          Abre el juego y toca “Nuevo jugador” en la pantalla de perfiles para crear el primero.
          Después vuelve aquí para revisar su progreso.
        </EmptyState>
      ) : (
        <div className="player-grid">
          {players.map((profile) => {
            const character = characterById(profile.characterId);
            const isSelected = profile.id === selectedId;
            const isEditing = editingId === profile.id;
            return (
              <article className={`player-card${isSelected ? ' selected' : ''}`} key={profile.id}>
                <div className="player-main">
                  <Avatar profile={profile} size={76} />
                  <div className="player-copy">
                    {isEditing ? (
                      <form
                        className="rename-form"
                        onSubmit={(event) => void saveRename(event, profile.id)}
                      >
                        <label>
                          <span className="sr-only">Nombre del jugador</span>
                          <input
                            value={editName}
                            maxLength={14}
                            onChange={(event) => setEditName(event.target.value)}
                            autoFocus
                          />
                        </label>
                        <div className="rename-actions">
                          <button className="button primary small" type="submit">
                            Guardar
                          </button>
                          <button
                            className="button secondary small"
                            type="button"
                            onClick={() => setEditingId(null)}
                          >
                            Cancelar
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <h3>{profile.nickname}</h3>
                        <p className="muted">
                          {character.name} · {character.tagline}
                        </p>
                      </>
                    )}
                    <dl className="mini-stats">
                      <div>
                        <dt>Estrellas</dt>
                        <dd>
                          <span className="star-glyph" aria-hidden="true">
                            ★
                          </span>{' '}
                          {profile.stars}
                        </dd>
                      </div>
                      <div>
                        <dt>Tiempo de juego</dt>
                        <dd>{formatPlaytime(profile.playSeconds)}</dd>
                      </div>
                      <div>
                        <dt>Personalización</dt>
                        <dd>{HAIR_COLORS[profile.customization.hairColor].name}</dd>
                      </div>
                    </dl>
                  </div>
                </div>
                <div className="player-actions">
                  {isSelected && <span className="selected-tag">Perfil en revisión</span>}
                  <button
                    className="button ghost small"
                    type="button"
                    onClick={() => {
                      setSelectedId(profile.id);
                      setTab('progress');
                    }}
                  >
                    Ver progreso
                  </button>
                  <button
                    className="button ghost small"
                    type="button"
                    onClick={() => beginRename(profile)}
                  >
                    Editar nombre
                  </button>
                  <button
                    className="button danger-ghost small"
                    type="button"
                    onClick={() => requestDeletePlayer(profile)}
                  >
                    Borrar
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="card callout">
        <h3>¿Quieres cambiar el personaje?</h3>
        <p>
          Abre el juego con este perfil y visita el espejo de la escuela para ajustar peinado,
          colores y accesorios. Los cambios se guardan solos.
        </p>
        <a className="button secondary small" href="./index.html">
          Abrir el juego
        </a>
      </div>
    </section>
  );

  const renderProgressTab = () => {
    if (players.length === 0) {
      return (
        <section className="tab-panel">
          <EmptyState icon="★" title="Aún no hay progreso">
            Cuando se cree un perfil en el juego, aquí verás sus habilidades de lectura,
            matemáticas e inglés.
          </EmptyState>
        </section>
      );
    }
    if (!selectedProfile) {
      return <LoadingCard label="Cargando jugador…" />;
    }
    return (
      <section className="tab-panel">
        <div className="section-heading">
          <div>
            <h2>Progreso de {selectedProfile.nickname}</h2>
            <p>Habilidades practicadas y su nivel actual. Sin comparaciones entre jugadores.</p>
          </div>
          {renderPlayerSwitcher()}
        </div>

        <div className="stat-grid">
          <StatCard label="Estrellas" value={`${selectedProfile.stars}`} note="Recompensas ganadas" />
          <StatCard
            label="Habilidades dominadas"
            value={`${masteredCount} / ${progressViews.length || SKILLS.length}`}
            note="Meta de aprendizaje"
          />
          <StatCard
            label="Aciertos recientes"
            value={attempts.length ? `${accuracy}%` : 'Sin datos'}
            note={attempts.length ? `${attemptsCorrect} de ${attempts.length} intentos` : 'Aún sin actividad'}
          />
          <StatCard
            label="Tiempo de juego"
            value={formatPlaytime(selectedProfile.playSeconds)}
            note="Acumulado en este perfil"
          />
        </div>

        {dataLoading && !playerData ? (
          <LoadingCard label="Cargando progreso…" />
        ) : (
          <div className="area-grid">
            {groupedSkills.map(({ area, entries }) => (
              <section className="card area-card" key={area}>
                <header className={`area-header area-${area}`}>
                  <h3>{AREA_LABELS[area]}</h3>
                  <span>{entries.filter((entry) => entry.progress?.status === 'dominada').length} dominadas</span>
                </header>
                <div className="skill-list">
                  {entries.map(({ skill, progress }) => {
                    const status = progress?.status ?? 'no-explorada';
                    const mastery = Math.round((progress?.masteryScore ?? 0) * 100);
                    const skillAttempts = progress?.attempts ?? 0;
                    return (
                      <div className="skill-row" key={skill.id}>
                        <span className="skill-icon" aria-hidden="true">
                          <img className="icon-svg" src={iconUrl(skill.icon)} alt="" />
                        </span>
                        <div className="skill-info">
                          <div className="skill-title">
                            <strong>{skill.name}</strong>
                            <span className={`pill ${STATUS_CLASS[status]}`}>
                              {SKILL_STATUS_LABELS[status]}
                            </span>
                          </div>
                          <p className="muted">{skill.description}</p>
                          <div
                            className="bar"
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={mastery}
                            aria-label={`Dominio de ${skill.name}`}
                          >
                            <span style={{ width: `${mastery}%` }} />
                          </div>
                          <div className="skill-meta">
                            <span>Nivel {progress?.difficulty ?? 1} de 4</span>
                            <span>
                              {skillAttempts === 0
                                ? 'Aún sin practicar'
                                : `${skillAttempts} intento${skillAttempts === 1 ? '' : 's'}`}
                            </span>
                            <span>Repaso: {formatDate(progress?.nextReviewAt ?? null)}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {entries.length === 0 && (
                    <p className="muted">Esta área todavía no tiene habilidades registradas.</p>
                  )}
                </div>
              </section>
            ))}
          </div>
        )}

        <div className="card callout">
          <h3>Cómo leer esta información</h3>
          <p>
            “No explorada” significa que la habilidad aún no se practicó. “Introducida” es el primer
            contacto. “En práctica” indica que se está aprendiendo. “En consolidación” se alcanza
            con aciertos en actividades distintas y “Dominada” exige además días distintos de
            práctica. La dificultad se adapta al ritmo de cada niño y nunca resta estrellas por un
            error.
          </p>
        </div>
      </section>
    );
  };

  const renderActivityTab = () => {
    if (players.length === 0) {
      return (
        <section className="tab-panel">
          <EmptyState icon="✓" title="Sin actividad todavía">
            El historial aparece cuando el niño completa actividades en el juego.
          </EmptyState>
        </section>
      );
    }
    if (!selectedProfile) {
      return <LoadingCard label="Cargando actividad…" />;
    }
    return (
      <section className="tab-panel">
        <div className="section-heading">
          <div>
            <h2>Actividad de {selectedProfile.nickname}</h2>
            <p>Misiones, insignias e intentos recientes. Todo se guarda en este dispositivo.</p>
          </div>
          {renderPlayerSwitcher()}
        </div>

        <div className="stat-grid">
          <StatCard
            label="Intentos recientes"
            value={`${attempts.length}`}
            note="Últimos 80 guardados"
          />
          <StatCard
            label="Aciertos recientes"
            value={attempts.length ? `${accuracy}%` : 'Sin datos'}
            note="Sin penalizaciones por error"
          />
          <StatCard
            label="Misiones completadas"
            value={`${missions.filter((mission) => mission.status === 'completed').length} / ${missions.length || MISSIONS.length}`}
            note="Retos de la escuela"
          />
          <StatCard
            label="Insignias"
            value={`${inventory.length}`}
            note="Logros desbloqueados"
          />
        </div>

        {dataLoading && !playerData ? (
          <LoadingCard label="Cargando historial…" />
        ) : (
          <>
            <div className="two-col">
              <section className="card">
                <div className="card-head">
                  <h3>Misiones</h3>
                  <span className="muted">Sin competencias</span>
                </div>
                <div className="mission-list">
                  {missions.map((mission) => (
                    <div className="mission-row" key={mission.definition.id}>
                      <span className="mission-icon" aria-hidden="true">
                        <img className="icon-svg" src={iconUrl(mission.definition.icon)} alt="" />
                      </span>
                      <div className="mission-info">
                        <div className="mission-title">
                          <strong>{mission.definition.name}</strong>
                          <span
                            className={`pill ${mission.status === 'completed' ? 'status-mastered' : 'status-practice'}`}
                          >
                            {mission.status === 'completed' ? 'Completada' : 'En curso'}
                          </span>
                        </div>
                        <p className="muted">{mission.definition.description}</p>
                        <div className="bar mission-bar">
                          <span
                            style={{
                              width: `${Math.min(100, Math.round((mission.progress / mission.target) * 100))}%`,
                            }}
                          />
                        </div>
                        <span className="skill-meta">
                          {mission.progress} de {mission.target} pasos
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="card">
                <div className="card-head">
                  <h3>Insignias</h3>
                  <span className="muted">{inventory.length} logradas</span>
                </div>
                {inventory.length === 0 ? (
                  <p className="muted">
                    Las insignias se ganan al completar misiones. Aparecerán aquí con su nombre y
                    descripción.
                  </p>
                ) : (
                  <ul className="badge-list">
                    {inventory.map((entry) => {
                      const item = ITEM_BY_ID[entry.itemId];
                      return (
                        <li key={entry.id}>
                          <span className="badge-icon" aria-hidden="true">
                            <img
                              className="icon-svg"
                              src={iconUrl(item?.icon ?? 'star')}
                              alt=""
                            />
                          </span>
                          <div>
                            <strong>{item?.name ?? entry.itemId}</strong>
                            <p className="muted">
                              {item?.description ?? `Desbloqueada el ${formatDate(entry.unlockedAt)}`}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>

            <section className="card">
              <div className="card-head">
                <h3>Historial reciente</h3>
                <span className="muted">
                  {attempts.length === 0
                    ? 'Sin intentos guardados'
                    : `Últimos ${attempts.length} intentos`}
                </span>
              </div>
              {attempts.length === 0 ? (
                <p className="muted">
                  Cuando {selectedProfile.nickname} complete actividades, aquí verás el detalle de
                  cada intento.
                </p>
              ) : (
                <ul className="attempt-list">
                  {attempts.map((attempt) => {
                    const activity = ACTIVITY_BY_ID[attempt.activityId];
                    const label = attempt.isEvaluation
                      ? 'Evaluación inicial'
                      : (activity?.name ?? 'Actividad');
                    const seconds = Math.max(1, Math.round(attempt.durationMs / 1000));
                    return (
                      <li key={attempt.id ?? `${attempt.completedAt}-${attempt.activityId}`}>
                        <span className={`area-dot area-${attempt.area}`} aria-hidden="true" />
                        <div className="attempt-main">
                          <strong>{label}</strong>
                          <span className="attempt-sub">
                            {AREA_LABELS[attempt.area]} · Nivel {attempt.difficulty} ·{' '}
                            {formatDateTime(attempt.completedAt)}
                          </span>
                        </div>
                        <div className="attempt-meta">
                          <span className={attempt.correct ? 'result ok' : 'result retry'}>
                            {attempt.correct ? 'Acierto' : 'Por practicar'}
                          </span>
                          {attempt.hintsUsed > 0 && (
                            <span className="attempt-tag">{attempt.hintsUsed} pista{attempt.hintsUsed === 1 ? '' : 's'}</span>
                          )}
                          {attempt.isEvaluation && (
                            <span className="attempt-tag evaluation">Evaluación</span>
                          )}
                          <span className="attempt-tag">{seconds} s</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        )}
      </section>
    );
  };

  const previewStoryText = (story: StoryRecord, text: string) =>
    resolveStoryText(text, {
      protagonist: selectedProfile?.nickname ?? 'la niña',
      companion: storyCompanionById(story.companionId)?.name ?? null,
      lesson: story.lesson,
    });

  const renderStoriesTab = () => {
    if (players.length === 0) {
      return (
        <section className="tab-panel">
          <EmptyState icon="✦" title="Aún no hay cuentos">
            Los cuentos aparecen aquí cuando el niño crea uno en el rincón de cuentos de la escuela.
          </EmptyState>
        </section>
      );
    }
    if (!selectedProfile) {
      return <LoadingCard label="Cargando cuentos…" />;
    }
    const profileStories = stories.filter((story) => story.profileId === selectedProfile.id);
    return (
      <section className="tab-panel">
        <div className="section-heading">
          <div>
            <h2>Cuentos de {selectedProfile.nickname}</h2>
            <p>
              Los cuentos se crean en la escuela y se guardan en este dispositivo. Se pueden leer
              sin conexión.
            </p>
          </div>
          {renderPlayerSwitcher()}
        </div>

        <div className="stat-grid">
          <StatCard
            label="Cuentos creados"
            value={`${storyStats?.total ?? profileStories.length}`}
            note="Guardados en este perfil"
          />
          <StatCard
            label="Cuentos leídos"
            value={`${storyStats?.read ?? storyReadIds.length}`}
            note="Con estrellas entregadas"
          />
          <StatCard
            label="Estrellas por leer"
            value={`${(storyStats?.read ?? storyReadIds.length) * 3}`}
            note="3 por cuento la primera vez"
          />
          <StatCard
            label="Último cuento"
            value={storyStats?.lastCreatedAt ? formatDate(storyStats.lastCreatedAt) : 'Sin cuentos'}
            note="Fecha de creación"
          />
        </div>

        {profileStories.length === 0 ? (
          <EmptyState icon="✦" title="Todavía sin cuentos">
            Abre el juego, visita el rincón de cuentos de la escuela y crea el primero.
          </EmptyState>
        ) : (
          <div className="story-panel-grid">
            {profileStories.map((story) => {
              const read = storyReadIds.includes(story.id);
              const companion = storyCompanionById(story.companionId);
              return (
                <article className="card story-panel-card" key={story.id}>
                  <div
                    className="story-panel-thumb"
                    style={{
                      backgroundImage: `url(${storySceneUrl(story.coverKey ?? story.pages[0]?.sceneId ?? 'jardin-flores')})`,
                    }}
                  >
                    <span className={`pill ${read ? 'status-mastered' : 'status-practice'}`}>
                      {read ? 'Leído' : 'Sin leer'}
                    </span>
                  </div>
                  <div className="story-panel-body">
                    <h3>{previewStoryText(story, story.title)}</h3>
                    <p className="muted">
                      {STORY_THEME_LABELS[story.theme]} · {story.pages.length} páginas ·{' '}
                      {formatDate(story.createdAt)}
                    </p>
                    <p className="muted">
                      {companion ? `Con ${companion.name}` : 'Sin acompañante'}
                    </p>
                  </div>
                  <div className="story-panel-actions">
                    <button
                      className="button secondary small"
                      type="button"
                      onClick={() => setStoryPreview(story)}
                    >
                      Leer
                    </button>
                    <button
                      className="button secondary small"
                      type="button"
                      onClick={() => exportStory(story)}
                    >
                      Exportar
                    </button>
                    <button
                      className="button danger-ghost small"
                      type="button"
                      onClick={() => requestDeleteStory(story)}
                    >
                      Borrar
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    );
  };

  const renderSyncTab = () => {
    if (!syncStatus) {
      return (
        <section className="tab-panel">
          <LoadingCard label="Cargando el estado de sincronización…" />
        </section>
      );
    }

    const linked = syncStatus.linked;

    return (
      <section className="tab-panel">
        <div className="section-heading">
          <div>
            <h2>Sincronización familiar</h2>
            <p>
              Une varios dispositivos de la casa con un código familiar. El progreso viaja cifrado
              desde este navegador; el servidor solo guarda datos cifrados.
            </p>
          </div>
        </div>

        {syncError && (
          <p className="form-note error" role="alert">
            {syncError}
          </p>
        )}
        {syncInfo && (
          <p className="form-note success" role="status">
            {syncInfo}
          </p>
        )}

        {!linked ? (
          <div className="sync-grid">
            <section className="card">
              <h3>Crear una familia</h3>
              <p className="muted">
                Genera un código de seis palabras y cuatro dígitos para esta casa. Después podrás
                enlazar el celular de cada adulto.
              </p>
              <div className="button-row">
                <button
                  className="button primary"
                  type="button"
                  onClick={() => void handleCreateFamily()}
                  disabled={syncBusy}
                >
                  {syncBusy ? 'Creando…' : 'Crear familia'}
                </button>
              </div>
              <p className="fineprint">
                Solo se necesita internet para crear la familia y enviar el primer cambio.
              </p>
            </section>

            <section className="card">
              <h3>Enlazar este dispositivo</h3>
              <p className="muted">
                Si la familia ya existe en otro dispositivo, escribe aquí su código familiar.
              </p>
              <form className="sync-form" onSubmit={(event) => void handleLinkFamily(event)}>
                <label>
                  <span>Código familiar</span>
                  <input
                    value={linkCode}
                    onChange={(event) => setLinkCode(event.target.value)}
                    placeholder="foca-luna-verde-sol-nube-paz-4821"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                </label>
                <button
                  className="button secondary"
                  type="submit"
                  disabled={syncBusy || linkCode.trim().length === 0}
                >
                  {syncBusy ? 'Enlazando…' : 'Enlazar'}
                </button>
              </form>
              <p className="fineprint">
                El código nunca se envía al servidor: solo una huella para reconocer a la familia.
              </p>
            </section>
          </div>
        ) : (
          <div className="sync-grid">
            <section className="card">
              <h3>Tu código familiar</h3>
              <p className="muted">
                Quien tenga este código y acceso al panel puede ver el progreso de la familia.
                Compártelo solo con adultos de confianza.
              </p>
              <p className="sync-code">{syncStatus.code}</p>
              <div className="button-row">
                <button
                  className="button secondary"
                  type="button"
                  onClick={() => void copyFamilyCode()}
                >
                  Copiar código
                </button>
                {qrDataUrl && (
                  <a
                    className="button secondary"
                    href={qrDataUrl}
                    download="familia-aventura.png"
                  >
                    Descargar QR
                  </a>
                )}
              </div>
              {qrDataUrl ? (
                <img
                  className="sync-qr"
                  src={qrDataUrl}
                  alt="Código QR con el enlace para enlazar otro dispositivo"
                />
              ) : (
                <p className="fineprint">Generando el QR…</p>
              )}
              <p className="fineprint">
                Escanea el QR desde el otro dispositivo para abrir el panel con el código listo.
              </p>
            </section>

            <section className="card">
              <h3>Estado</h3>
              <ul className="sync-status-list">
                <li>
                  <span>Cambios por enviar</span>
                  <strong>{syncStatus.pending}</strong>
                </li>
                <li>
                  <span>Última sincronización</span>
                  <strong>
                    {syncStatus.lastPushedAt ? formatDateTime(syncStatus.lastPushedAt) : 'Nunca'}
                  </strong>
                </li>
                <li>
                  <span>Última recepción</span>
                  <strong>
                    {syncStatus.lastPullCheckAt
                      ? formatDateTime(syncStatus.lastPullCheckAt)
                      : 'Nunca'}
                  </strong>
                </li>
              </ul>
              <div className="button-row">
                <button
                  className="button primary"
                  type="button"
                  onClick={() => void handleSyncNow()}
                  disabled={syncBusy}
                >
                  {syncBusy ? 'Sincronizando…' : 'Sincronizar ahora'}
                </button>
                <button
                  className="button secondary"
                  type="button"
                  onClick={requestRotateCode}
                  disabled={syncBusy}
                >
                  Cambiar código
                </button>
                <button
                  className="button danger-ghost"
                  type="button"
                  onClick={requestUnlinkDevice}
                  disabled={syncBusy}
                >
                  Desvincular
                </button>
              </div>
              <p className="fineprint">
                Sin conexión, los cambios quedan en una cola local y se envían solos al volver la
                red o al abrir el juego en otro dispositivo.
              </p>
            </section>
          </div>
        )}
      </section>
    );
  };

  const renderTimeTab = () => {
    const limit = settings.playLimitMinutes;
    const state =
      playLimitState && limit !== null && playLimitState.limitMinutes === limit
        ? playLimitState
        : null;
    const isPreset = limit !== null && PLAY_LIMIT_PRESETS.some((value) => value === limit);
    let clock = 'Sin límite';
    let status = 'El juego no tiene límite de tiempo configurado.';
    let tone = 'idle';
    if (limit !== null) {
      if (state?.locked) {
        clock = '0:00';
        status = 'Tiempo agotado. El juego está bloqueado en este dispositivo.';
        tone = 'locked';
      } else if (state) {
        clock = formatRemainingMs(state.remainingMs);
        status =
          state.remainingMs >= limit * 60_000
            ? 'Listo. El contador empezará cuando el niño pulse «Jugar».'
            : 'Tiempo restante de la sesión. El contador corre solo mientras el juego está abierto y visible.';
        tone = state.remainingMs <= 60_000 ? 'soon' : 'running';
      } else {
        clock = formatRemainingMs(limit * 60_000);
        status = 'Sin iniciar. El contador empezará cuando el niño pulse «Jugar».';
      }
    }

    return (
      <section className="tab-panel">
        <div className="section-heading">
          <div>
            <h2>Tiempo de juego</h2>
            <p>
              Controla cuánto tiempo puede jugar tu hij@ en cada sesión. El contador empieza al
              pulsar «Jugar» y el juego se bloquea al llegar a cero.
            </p>
          </div>
        </div>

        <div className="time-grid">
          <section className="card time-card">
            <h3>Límite de tiempo</h3>
            <p>
              Elige un límite rápido o escribe tus propios minutos. Cambiar el límite reinicia el
              contador.
            </p>
            <div className="time-presets" role="group" aria-label="Límites rápidos">
              {PLAY_LIMIT_PRESETS.map((minutes) => (
                <button
                  key={minutes}
                  type="button"
                  className={`time-preset${limit === minutes ? ' active' : ''}`}
                  aria-pressed={limit === minutes}
                  onClick={() => void applyPlayLimit(minutes)}
                >
                  {minutes} min
                </button>
              ))}
              <button
                type="button"
                className={`time-preset${limit !== null && !isPreset ? ' active' : ''}`}
                aria-pressed={limit !== null && !isPreset}
                onClick={() => document.getElementById('play-limit-custom')?.focus()}
              >
                Personalizado
              </button>
            </div>
            <form className="time-custom" onSubmit={handleCustomPlayLimit} noValidate>
              <label htmlFor="play-limit-custom">
                <span>Minutos personalizados (1 a 240)</span>
                <input
                  id="play-limit-custom"
                  type="number"
                  min={1}
                  max={240}
                  step={1}
                  inputMode="numeric"
                  value={customMinutes}
                  placeholder="Ej. 15"
                  onChange={(event) =>
                    setCustomMinutes(event.target.value.replace(/\D/g, '').slice(0, 3))
                  }
                />
              </label>
              <button className="button primary" type="submit">
                Guardar límite
              </button>
            </form>
            <button
              type="button"
              className="button secondary"
              onClick={() => void applyPlayLimit(null)}
              disabled={limit === null}
            >
              Quitar límite (sin bloqueo)
            </button>
          </section>

          <section className={`card time-card time-status ${tone}`}>
            <h3>Contador</h3>
            <p className="time-clock">{clock}</p>
            <p className="time-state">{status}</p>
            <p className="time-limit-label">
              {limit === null
                ? 'Sin límite configurado'
                : `Límite actual: ${limit} ${limit === 1 ? 'minuto' : 'minutos'}`}
            </p>
            {limit !== null && (
              <button type="button" className="button primary" onClick={handleResetPlayLimit}>
                {state?.locked ? 'Reiniciar tiempo y desbloquear' : 'Reiniciar contador'}
              </button>
            )}
            <ul className="time-notes">
              <li>El contador solo corre mientras el juego está abierto y visible.</li>
              <li>Al llegar a cero se muestra un aviso y el juego queda bloqueado.</li>
              <li>Para volver a jugar, un adulto reinicia el contador desde este panel.</li>
              <li>El límite es para este dispositivo y aplica a todos los perfiles.</li>
            </ul>
          </section>
        </div>
      </section>
    );
  };

  const renderSettingsTab = () => (
    <section className="tab-panel">
      <div className="section-heading">
        <div>
          <h2>Ajustes y datos</h2>
          <p>Sonido, seguridad y respaldos. Los cambios se guardan automáticamente.</p>
        </div>
      </div>

      <div className="settings-grid">
        <section className="card">
          <h3>Sonido y voz</h3>
          <p className="muted">Aplica al abrir o recargar el juego.</p>
          <label className="range-row">
            <span>
              Volumen general <strong>{Math.round(settings.volume * 100)}%</strong>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(settings.volume * 100)}
              onChange={(event) => handleVolume('volume', Number(event.target.value) / 100)}
            />
          </label>
          <label className="range-row">
            <span>
              Música <strong>{Math.round(settings.musicVolume * 100)}%</strong>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(settings.musicVolume * 100)}
              onChange={(event) => handleVolume('musicVolume', Number(event.target.value) / 100)}
            />
          </label>
          <label className="switch-row">
            <span>
              <strong>Silenciar todo</strong>
              <small>Desactiva efectos, música y voz.</small>
            </span>
            <input
              type="checkbox"
              checked={settings.muted}
              onChange={(event) => handleToggle('muted', event.target.checked)}
            />
          </label>
          <label className="switch-row">
            <span>
              <strong>Voz de las instrucciones</strong>
              <small>Reproduce las voces grabadas en español e inglés.</small>
            </span>
            <input
              type="checkbox"
              checked={settings.speechEnabled}
              onChange={(event) => handleToggle('speechEnabled', event.target.checked)}
            />
          </label>
          <label className="switch-row">
            <span>
              <strong>Voz temporal del navegador</strong>
              <small>
                Solo si no hay audio grabado. Apágala cuando termines de generar todos los audios.
              </small>
            </span>
            <input
              type="checkbox"
              checked={settings.browserVoiceFallback}
              onChange={(event) => handleToggle('browserVoiceFallback', event.target.checked)}
            />
          </label>
          <label className="switch-row">
            <span>
              <strong>Menos movimiento</strong>
              <small>Quita animaciones y balanceos; respeta también el ajuste del dispositivo.</small>
            </span>
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={(event) => handleToggle('reducedMotion', event.target.checked)}
            />
          </label>
        </section>

        <section className="card">
          <h3>Paquetes de contenido</h3>
          <p className="muted">
            Contenido extra que se guarda en este dispositivo. Una vez descargado funciona sin
            conexión.
          </p>
          {PACK_CATALOG.map((pack) => {
            const state = packStates.find((entry) => entry.id === pack.id);
            return (
              <div className="pack-row" key={pack.id}>
                <span>
                  <strong>{pack.name}</strong>
                  <small>
                    {state
                      ? `Descargado · ${Math.max(1, Math.round(state.bytes / 1024))} KB · ${formatDate(state.downloadedAt)}`
                      : pack.description}
                  </small>
                </span>
                <button
                  className="button secondary small"
                  type="button"
                  disabled={packBusy !== null}
                  onClick={() => void handleDownloadPack(pack.id)}
                >
                  {packBusy === pack.id ? 'Descargando…' : state ? 'Actualizar' : 'Descargar'}
                </button>
              </div>
            );
          })}
        </section>

        <section className="card">
          <h3>Seguridad</h3>
          <p className="muted">
            El PIN protege este panel. Si lo cambias, los niños no podrán entrar sin el nuevo.
          </p>
          <form className="pin-change-form" onSubmit={(event) => void handleChangePin(event)}>
            <label>
              <span>PIN actual</span>
              <input
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                maxLength={8}
                value={pinForm.current}
                onChange={(event) =>
                  setPinForm((previous) => ({
                    ...previous,
                    current: event.target.value.replace(/\D/g, '').slice(0, 8),
                  }))
                }
              />
            </label>
            <div className="pin-pair">
              <label>
                <span>PIN nuevo</span>
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  maxLength={8}
                  value={pinForm.next}
                  onChange={(event) =>
                    setPinForm((previous) => ({
                      ...previous,
                      next: event.target.value.replace(/\D/g, '').slice(0, 8),
                    }))
                  }
                />
              </label>
              <label>
                <span>Confirmar PIN nuevo</span>
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  maxLength={8}
                  value={pinForm.confirmation}
                  onChange={(event) =>
                    setPinForm((previous) => ({
                      ...previous,
                      confirmation: event.target.value.replace(/\D/g, '').slice(0, 8),
                    }))
                  }
                />
              </label>
            </div>
            {pinStatus && (
              <p className={`form-note ${pinStatus.kind}`} role="status">
                {pinStatus.text}
              </p>
            )}
            <button className="button secondary" type="submit" disabled={pinBusy}>
              {pinBusy ? 'Guardando…' : 'Cambiar PIN'}
            </button>
          </form>
        </section>

        <section className="card">
          <h3>Respaldo</h3>
          <p className="muted">
            Exporta todo el progreso, ajustes e insignias en un archivo. Sirve para cambiar de
            navegador o guardar una copia.
          </p>
          <div className="button-row">
            <button
              className="button primary"
              type="button"
              onClick={() => void handleExport()}
              disabled={backupBusy}
            >
              {backupBusy ? 'Preparando…' : 'Exportar respaldo'}
            </button>
            <button
              className="button secondary"
              type="button"
              onClick={() => importInputRef.current?.click()}
            >
              Restaurar respaldo
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              hidden
              onChange={(event) => void handleImportFile(event)}
            />
          </div>
          <p className="fineprint">
            Restaurar reemplaza los datos actuales. El PIN actual no se modifica.
          </p>
        </section>

        <section className="card danger-card">
          <h3>Borrar todos los datos</h3>
          <p>
            Elimina los dos perfiles, el progreso, las estrellas, las insignias, los ajustes y el
            PIN. Esta acción no se puede deshacer.
          </p>
          <button className="button danger" type="button" onClick={requestClearAll}>
            Borrar todos los datos
          </button>
        </section>
      </div>

      <div className="card callout">
        <h3>Privacidad</h3>
        <p>
          Aventura Modelo no tiene anuncios, compras ni registros en línea. Los datos se guardan en
          el almacenamiento local de este navegador y solo salen de él cuando tú exportas un
          respaldo.
        </p>
      </div>
    </section>
  );

  const renderUnlocked = () => (
    <>
      <div className="panel-intro">
        <div>
          <h2>Hola, familia</h2>
          <p>
            Este espacio es para adultos. Revisa el avance con calma y celebra los logros de cada
            niño.
          </p>
        </div>
        <span className="privacy-pill">100% local</span>
      </div>

      <nav className="tabs" aria-label="Secciones del panel">
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            className={`tab${tab === entry.id ? ' active' : ''}`}
            aria-current={tab === entry.id ? 'page' : undefined}
            onClick={() => setTab(entry.id)}
          >
            {entry.label}
          </button>
        ))}
      </nav>

      {tab === 'players' && renderPlayersTab()}
      {tab === 'time' && renderTimeTab()}
      {tab === 'progress' && renderProgressTab()}
      {tab === 'activity' && renderActivityTab()}
      {tab === 'stories' && renderStoriesTab()}
      {tab === 'sync' && renderSyncTab()}
      {tab === 'settings' && renderSettingsTab()}
    </>
  );

  return (
    <div className="parent-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            AM
          </span>
          <div>
            <h1>Aventura Modelo</h1>
            <p>Panel de adultos</p>
          </div>
        </div>
        <div className="topbar-actions">
          <span className="privacy-pill">Sin anuncios</span>
          <a className="button secondary small" href="./index.html">
            Volver al juego
          </a>
          {auth === 'unlocked' && (
            <button className="button secondary small" type="button" onClick={lockPanel}>
              Bloquear
            </button>
          )}
        </div>
      </header>

      {notice && (
        <div className={`notice ${notice.kind}`} role="status">
          <span>{notice.text}</span>
          <button type="button" className="notice-close" onClick={() => setNotice(null)} aria-label="Cerrar aviso">
            ×
          </button>
        </div>
      )}

      {auth === 'loading' && <LoadingCard label="Cargando el panel…" />}

      {(auth === 'setup' || auth === 'locked') && (
        <PinGate
          key={auth}
          mode={auth}
          busy={authBusy}
          error={authError}
          onSubmit={auth === 'setup' ? handleSetup : handleUnlock}
        />
      )}

      {auth === 'unlocked' && renderUnlocked()}

      <footer className="footer">
        <p>Aventura Modelo · Escuela Modelo de Mérida</p>
        <p>Los datos se guardan solo en este navegador. Sin anuncios, sin compras, sin conexión.</p>
      </footer>

      {storyPreview && (
        <div
          className="dialog-backdrop"
          role="presentation"
          onClick={() => setStoryPreview(null)}
        >
          <div
            className="dialog story-preview-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="story-preview-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="story-preview-head">
              <div>
                <h2 id="story-preview-title">
                  {previewStoryText(storyPreview, storyPreview.title)}
                </h2>
                <p className="muted">
                  {STORY_THEME_LABELS[storyPreview.theme]} · {storyPreview.pages.length} páginas ·{' '}
                  {formatDate(storyPreview.createdAt)}
                </p>
              </div>
              <button
                type="button"
                className="notice-close"
                onClick={() => setStoryPreview(null)}
                aria-label="Cerrar la vista previa"
              >
                ×
              </button>
            </div>
            <div className="story-preview-pages">
              {storyPreview.pages.map((page) => (
                <article className="story-preview-page" key={page.index}>
                  <div
                    className="story-preview-thumb"
                    style={{ backgroundImage: `url(${storySceneUrl(page.sceneId)})` }}
                    aria-hidden="true"
                  />
                  <p>{previewStoryText(storyPreview, page.text)}</p>
                </article>
              ))}
            </div>
            <div className="dialog-actions">
              <button
                className="button secondary"
                type="button"
                onClick={() => exportStory(storyPreview)}
              >
                Exportar
              </button>
              <button
                className="button primary"
                type="button"
                onClick={() => setStoryPreview(null)}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {confirm && (
        <div
          className="dialog-backdrop"
          role="presentation"
          onClick={() => {
            if (!confirmBusy) setConfirm(null);
          }}
        >
          <div
            className="dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="confirm-title">{confirm.title}</h2>
            <p>{confirm.message}</p>
            <div className="dialog-actions">
              <button
                className="button secondary"
                type="button"
                onClick={() => setConfirm(null)}
                disabled={confirmBusy}
              >
                Cancelar
              </button>
              <button
                className={`button ${confirm.danger ? 'danger' : 'primary'}`}
                type="button"
                onClick={() => void runConfirm()}
                disabled={confirmBusy}
              >
                {confirmBusy ? 'Un momento…' : confirm.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
