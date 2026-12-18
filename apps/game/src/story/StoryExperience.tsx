import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Customization, PlayerProfile, UiIconId } from '@aventura/shared-types';
import type {
  ClassicBook,
  StoryLesson,
  StoryLength,
  StoryRecord,
  StoryTheme,
} from '@aventura/story-contracts';
import {
  STORY_LENGTHS,
  STORY_LENGTH_LABELS,
  STORY_LESSON_LABELS,
  STORY_LESSONS,
  STORY_THEMES,
  STORY_THEME_LABELS,
  classicBooksForShelf,
  getScene,
  resolveStoryText,
  scenesForTheme,
} from '@aventura/story-contracts';
import type { StoryReadResult } from '@aventura/data-store';
import {
  autoSync,
  createStory,
  deleteStory,
  getReadStoryIds,
  getStoryCover,
  getSyncStatus,
  listStories,
  markStoryRead,
  saveStoryCover,
} from '@aventura/data-store';
import {
  STORY_COMPANIONS,
  storyCompanionById,
} from '@aventura/game-data';
import { audio } from '../game/audio';
import {
  AiStoryError,
  buildClassicStory,
  buildTemplateStory,
  classicStoryId,
  requestAiStory,
  requestStoryCover,
} from './create';
import {
  checkStoryPackInstalled,
  ensureStoryPack,
  markStoryPackReady,
  storySceneUrl,
} from './sceneAssets';
import type { StoryChoice } from './create';

export type StoryEntry = 'workshop' | 'classics';

export interface StoryExperienceProps {
  profile: PlayerProfile;
  avatarFor: (customization: Customization) => string;
  initialView: StoryEntry;
  salonId: string;
  onClose: () => void;
}

type View = StoryEntry | 'library' | 'reader';
type ReaderOrigin = 'library' | 'classics';

const THEME_ICONS: Record<StoryTheme, UiIconId> = {
  animales: 'paw',
  espacio: 'star',
  mar: 'globe',
  selva: 'sprout',
  escuela: 'school',
  emociones: 'chat',
};

const LESSON_ICONS: Record<StoryLesson, UiIconId> = {
  letras: 'letters',
  numeros: 'math',
  colores: 'palette',
  ingles: 'globe',
  ninguna: 'star',
};

const THEME_SCENE: Record<StoryTheme, string> = Object.fromEntries(
  STORY_THEMES.map((theme) => [theme, scenesForTheme(theme)[0].id]),
) as Record<StoryTheme, string>;

function sceneUrl(sceneId: string): string {
  return storySceneUrl(sceneId);
}

function uiIcon(name: string): string {
  return new URL(`icons/ui/${name}.svg`, document.baseURI).toString();
}

function formatDate(timestamp: number): string {
  return new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short' }).format(
    new Date(timestamp),
  );
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function sameCustomization(a: Customization, b: Customization): boolean {
  return (
    a.hairStyle === b.hairStyle &&
    a.hairColor === b.hairColor &&
    a.shirtColor === b.shirtColor &&
    a.skinTone === b.skinTone &&
    a.accessory === b.accessory &&
    a.topStyle === b.topStyle &&
    a.bottomStyle === b.bottomStyle
  );
}

export function StoryExperience({
  profile,
  avatarFor,
  initialView,
  salonId,
  onClose,
}: StoryExperienceProps) {
  const [view, setView] = useState<View>(initialView);
  const [readerOrigin, setReaderOrigin] = useState<ReaderOrigin>('library');
  const [stories, setStories] = useState<StoryRecord[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [activeStory, setActiveStory] = useState<StoryRecord | null>(null);
  const [creating, setCreating] = useState(false);
  const [confirmStory, setConfirmStory] = useState<StoryRecord | null>(null);
  const [coverSrc, setCoverSrc] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [packReady, setPackReady] = useState<boolean | null>(null);
  const [packProgress, setPackProgress] = useState<{ done: number; total: number } | null>(null);
  const mounted = useRef(true);
  const introDone = useRef(false);
  const coverAttempts = useRef(new Set<string>());
  const classics = classicBooksForShelf(salonId);
  const libraryStories = stories.filter((story) => story.source !== 'classic');

  const refresh = useCallback(async () => {
    const [list, reads] = await Promise.all([
      listStories(profile.id),
      getReadStoryIds(profile.id),
    ]);
    if (!mounted.current) return;
    setStories(list);
    setReadIds(reads);
  }, [profile.id]);

  useEffect(() => {
    mounted.current = true;
    document.body.classList.add('story-open');
    void refresh().catch(() => {
      if (mounted.current) {
        setError('No pudimos cargar tus cuentos. Inténtalo otra vez.');
      }
    });
    return () => {
      mounted.current = false;
      document.body.classList.remove('story-open');
      audio.cancelVoice();
    };
  }, [refresh]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const installed = await checkStoryPackInstalled();
      if (cancelled) return;
      if (installed) {
        markStoryPackReady(true);
        setPackReady(true);
        return;
      }
      const ok = await ensureStoryPack((done, total) => {
        if (!cancelled && total > 0) setPackProgress({ done, total });
      });
      if (cancelled) return;
      markStoryPackReady(ok);
      setPackReady(ok);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (view !== 'classics' || introDone.current) return;
    introDone.current = true;
    audio.speak('Cuentos clásicos. Toca uno para leerlo juntos.', 'es-MX');
  }, [view]);

  useEffect(() => {
    if (view !== 'workshop' || introDone.current) return;
    introDone.current = true;
    audio.speak(
      'Taller de cuentos. Elige un tema, quién te acompaña, lo que quieres aprender y cuánto dura.',
      'es-MX',
    );
  }, [view]);

  useEffect(() => {
    if (view !== 'library') return;
    audio.speak('Estos son tus cuentos. Toca uno para leerlo.', 'es-MX');
  }, [view]);

  const avatarForStory = useCallback(
    (story: StoryRecord): string => {
      if (profile.mascotImage && sameCustomization(story.mascot.customization, profile.customization)) {
        return profile.mascotImage;
      }
      return avatarFor(story.mascot.customization);
    },
    [avatarFor, profile.customization, profile.mascotImage],
  );

  // Portada ilustrada: primero la copia local; si no existe, se pide una vez.
  useEffect(() => {
    if (view !== 'reader' || !activeStory) return;
    const story = activeStory;
    setCoverSrc(null);
    if (story.source === 'classic') return;
    let active = true;
    void (async () => {
      try {
        const cached = await getStoryCover(story.id);
        if (!active) return;
        if (cached) {
          setCoverSrc(cached);
          return;
        }
        if (coverAttempts.current.has(story.id)) return;
        coverAttempts.current.add(story.id);
        const generated = await requestStoryCover(story, avatarForStory(story));
        if (!active || !generated) return;
        try {
          await saveStoryCover(story.id, generated);
        } catch {
          // La portada es un extra; si no se puede guardar, igual se muestra.
        }
        if (active) setCoverSrc(generated);
      } catch {
        // Sin portada generada se mantiene la composición con escena y avatar.
      }
    })();
    return () => {
      active = false;
    };
  }, [activeStory, avatarForStory, view]);

  const handleCreate = useCallback(
    async (choice: StoryChoice) => {
      if (creating) return;
      setCreating(true);
      setError(null);
      audio.playSfx('star');
      try {
        await wait(500);
        let story: StoryRecord;
        try {
          const sync = await getSyncStatus();
          story = await requestAiStory(profile, choice, sync.familyId);
        } catch (aiError) {
          if (aiError instanceof AiStoryError && aiError.reason === 'quota') {
            if (mounted.current) setError(aiError.message);
            return;
          }
          story = buildTemplateStory(profile, choice);
        }
        await createStory(story);
        void autoSync();
        await refresh();
        if (!mounted.current) return;
        setReaderOrigin('library');
        setActiveStory(story);
        setView('reader');
      } catch {
        if (mounted.current) {
          setError('No pudimos guardar el cuento. Inténtalo otra vez.');
        }
      } finally {
        if (mounted.current) setCreating(false);
      }
    },
    [creating, profile, refresh],
  );

  const openStory = useCallback((story: StoryRecord) => {
    audio.cancelVoice();
    setReaderOrigin('library');
    setActiveStory(story);
    setView('reader');
  }, []);

  const openClassic = useCallback(
    async (book: ClassicBook) => {
      audio.cancelVoice();
      const id = classicStoryId(profile.id, book.id);
      let story = stories.find((entry) => entry.id === id);
      const stale =
        story?.source === 'classic' &&
        (story.pages.length !== book.pages.length ||
          story.pages.some((page, index) => page.sceneId !== book.pages[index]?.sceneId));
      try {
        if (!story || stale) {
          story = buildClassicStory(profile, book);
          await createStory(story);
          void autoSync();
          await refresh();
        }
      } catch {
        if (mounted.current) setError('No pudimos abrir el cuento. Inténtalo otra vez.');
        return;
      }
      if (!mounted.current || !story) return;
      setReaderOrigin('classics');
      setActiveStory(story);
      setView('reader');
    },
    [profile, refresh, stories],
  );

  const handleRead = useCallback(
    async (storyId: string): Promise<StoryReadResult> => {
      const result = await markStoryRead(storyId);
      void autoSync();
      return result;
    },
    [],
  );

  const handleReadFinished = useCallback(
    (storyId: string, result: StoryReadResult) => {
      setReadIds((previous) =>
        previous.includes(storyId) ? previous : [...previous, storyId],
      );
      if (result.first) audio.playSfx('celebrate');
    },
    [],
  );

  const handleDelete = useCallback(async () => {
    if (!confirmStory) return;
    const story = confirmStory;
    setConfirmStory(null);
    try {
      await deleteStory(story.id);
      await refresh();
      audio.speak('El cuento se borró.', 'es-MX');
    } catch {
      setError('No pudimos borrar el cuento.');
    }
  }, [confirmStory, refresh]);

  const backToOrigin = useCallback(() => {
    audio.cancelVoice();
    setView(readerOrigin);
  }, [readerOrigin]);

  const handleEscape = useCallback(() => {
    if (confirmStory) {
      setConfirmStory(null);
      return;
    }
    if (view === 'reader') {
      backToOrigin();
      return;
    }
    if (view === 'library') {
      audio.cancelVoice();
      setError(null);
      setView('workshop');
      return;
    }
    onClose();
  }, [backToOrigin, confirmStory, onClose, view]);

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleEscape();
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [handleEscape]);

  const shell = (content: ReactNode, className = '') => (
    <div className="story-overlay" role="dialog" aria-modal="true" aria-label="Cuentos">
      {packReady === false && (
        <div className="story-pack-warning" role="status">
          Las ilustraciones están en el paquete «Cuentos ilustrados». Pide a un adulto que lo
          descargue en Ajustes.
        </div>
      )}
      <div className={`story-shell ${className}`.trim()}>{content}</div>
    </div>
  );

  if (packReady === null) {
    const percent =
      packProgress && packProgress.total > 0
        ? Math.round((packProgress.done / packProgress.total) * 100)
        : 0;
    return shell(
      <div className="story-pack-gate">
        <h2>Preparando los cuentos…</h2>
        <p>Descargando ilustraciones {percent}%</p>
        <button className="story-secondary" type="button" onClick={onClose}>
          Cerrar
        </button>
      </div>,
    );
  }

  if (view === 'reader' && activeStory) {
    return shell(
      <StoryReader
        story={activeStory}
        profile={profile}
        mascotSrc={avatarForStory(activeStory)}
        coverSrc={coverSrc}
        packReady={packReady}
        onRead={handleRead}
        onReadFinished={handleReadFinished}
        onExit={backToOrigin}
        onCreateAnother={
          activeStory.source === 'classic'
            ? undefined
            : () => {
                audio.cancelVoice();
                setView('workshop');
              }
        }
        onClose={onClose}
      />,
      'story-shell-reader',
    );
  }

  const bar = (title: string, back: () => void, close = onClose) => (
    <header className="story-bar">
      <button className="story-bar-button" type="button" onClick={back} aria-label="Volver">
        <img src={uiIcon('back')} alt="" aria-hidden="true" />
      </button>
      <h1 className="story-bar-title">{title}</h1>
      <button className="story-bar-button" type="button" onClick={close} aria-label="Cerrar cuentos">
        <img src={uiIcon('close')} alt="" aria-hidden="true" />
      </button>
    </header>
  );

  if (view === 'classics') {
    return shell(
      <>
        {bar('Cuentos clásicos', onClose)}
        <div className="story-scroll">
          <p className="story-lead story-lead-shelf">
            Cinco libros para leer juntos. Elige uno y compártelo en voz alta.
          </p>
          <div className="story-grid story-grid-classics">
            {classics.map((book) => {
              const storyId = classicStoryId(profile.id, book.id);
              return (
                <article className="story-card" key={book.id}>
                  <button
                    className="story-card-open"
                    type="button"
                    onClick={() => void openClassic(book)}
                    aria-label={`Leer ${book.title}`}
                  >
                    <span className="story-card-art">
                      <img src={sceneUrl(book.pages[0].sceneId)} alt="" aria-hidden="true" />
                      {readIds.includes(storyId) && (
                        <span className="story-card-read" title="Ya leído">
                          ★
                        </span>
                      )}
                    </span>
                    <span className="story-card-body">
                      <strong>{book.title}</strong>
                      <span>Cuento clásico · 7 páginas</span>
                    </span>
                  </button>
                </article>
              );
            })}
          </div>
        </div>
        {error && (
          <p className="story-error story-error-shelf" role="alert">
            {error}
          </p>
        )}
      </>,
      'story-shell-library',
    );
  }

  if (view === 'library') {
    return shell(
      <>
        {bar('Mis cuentos', () => setView('workshop'))}
        <div className="story-scroll">
          {libraryStories.length === 0 ? (
            <div className="story-empty">
              <img src={uiIcon('book')} alt="" aria-hidden="true" />
              <h2>Todavía no hay cuentos</h2>
              <p>Crea tu primer cuento y guárdalo aquí para leerlo cuando quieras.</p>
              <button className="story-primary" type="button" onClick={() => setView('workshop')}>
                Crear mi primer cuento
              </button>
            </div>
          ) : (
            <div className="story-grid">
              {libraryStories.map((story) => (
                <article className="story-card" key={story.id}>
                  <button
                    className="story-card-open"
                    type="button"
                    onClick={() => openStory(story)}
                    aria-label={`Leer ${story.title}`}
                  >
                    <span className="story-card-art">
                      <img src={sceneUrl(story.pages[0].sceneId)} alt="" aria-hidden="true" />
                      <img
                        className="story-card-avatar"
                        src={avatarForStory(story)}
                        alt=""
                        aria-hidden="true"
                      />
                      {readIds.includes(story.id) && (
                        <span className="story-card-read" title="Ya leído">
                          ★
                        </span>
                      )}
                    </span>
                    <span className="story-card-body">
                      <strong>{story.title}</strong>
                      <span>
                        {STORY_THEME_LABELS[story.theme]} · {story.pages.length} páginas ·{' '}
                        {formatDate(story.createdAt)}
                      </span>
                    </span>
                  </button>
                  <button
                    className="story-card-delete"
                    type="button"
                    aria-label={`Borrar ${story.title}`}
                    onClick={() => setConfirmStory(story)}
                  >
                    <img src={uiIcon('close')} alt="" aria-hidden="true" />
                  </button>
                </article>
              ))}
            </div>
          )}
        </div>
        <footer className="story-footer">
          <button className="story-primary" type="button" onClick={() => setView('workshop')}>
            Crear otro cuento
          </button>
        </footer>
        {error && (
          <p className="story-error story-error-shelf" role="alert">
            {error}
          </p>
        )}
        {confirmStory && (
          <div
            className="story-confirm-backdrop"
            role="presentation"
            onClick={() => setConfirmStory(null)}
          >
            <div
              className="story-confirm"
              role="dialog"
              aria-modal="true"
              aria-labelledby="story-delete-title"
              onClick={(event) => event.stopPropagation()}
            >
              <h2 id="story-delete-title">¿Borrar «{confirmStory.title}»?</h2>
              <p>El cuento saldrá de Mis cuentos. Esta acción no se puede deshacer.</p>
              <div className="story-confirm-actions">
                <button
                  className="story-secondary"
                  type="button"
                  onClick={() => setConfirmStory(null)}
                >
                  Cancelar
                </button>
                <button className="story-danger" type="button" onClick={() => void handleDelete()}>
                  Borrar
                </button>
              </div>
            </div>
          </div>
        )}
      </>,
      'story-shell-library',
    );
  }

  return shell(
    <>
      {bar('Taller de cuentos', onClose)}
      <Workshop
        onCreate={handleCreate}
        creating={creating}
        avatarFor={avatarFor}
        error={error}
        onOpenLibrary={() => setView('library')}
      />
      {creating && (
        <div className="story-creating" role="status" aria-live="polite">
          <div className="story-creating-art">
            <img src={uiIcon('sparkle')} alt="" aria-hidden="true" />
            <span className="story-creating-star">★</span>
          </div>
          <h2>Escribiendo tu cuento…</h2>
          <p>Estamos pintando las ilustraciones. Puede tardar un poquito.</p>
        </div>
      )}
    </>,
    'story-shell-workshop',
  );
}

interface WorkshopProps {
  onCreate: (choice: StoryChoice) => void;
  creating: boolean;
  avatarFor: (customization: Customization) => string;
  error: string | null;
  onOpenLibrary: () => void;
}

function Workshop({ onCreate, creating, avatarFor, error, onOpenLibrary }: WorkshopProps) {
  const [theme, setTheme] = useState<StoryTheme>('animales');
  const [lesson, setLesson] = useState<StoryLesson>('ninguna');
  const [length, setLength] = useState<StoryLength>('corta');
  const [companionId, setCompanionId] = useState<string | null>(null);

  const chooseTheme = (next: StoryTheme) => {
    setTheme(next);
    audio.playSfx('click');
  };

  return (
    <>
      <div className="story-scroll">
        <h2 className="story-workshop-title">¿Qué cuento quieres crear?</h2>
        <section className="story-section">
          <h3>
            <span className="story-step">1</span> Elige un tema
          </h3>
          <div className="story-themes">
            {STORY_THEMES.map((entry) => (
              <button
                key={entry}
                type="button"
                className={`story-theme${theme === entry ? ' selected' : ''}`}
                aria-pressed={theme === entry}
                onClick={() => chooseTheme(entry)}
              >
                <img src={sceneUrl(THEME_SCENE[entry])} alt="" aria-hidden="true" />
                <span>
                  <img src={uiIcon(THEME_ICONS[entry])} alt="" aria-hidden="true" />
                  {STORY_THEME_LABELS[entry]}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="story-section">
          <h3>
            <span className="story-step">2</span> ¿Quién te acompaña?
          </h3>
          <div className="story-companions">
            <button
              type="button"
              className={`story-companion${companionId === null ? ' selected' : ''}`}
              aria-pressed={companionId === null}
              onClick={() => {
                setCompanionId(null);
                audio.playSfx('click');
              }}
            >
              <span className="story-companion-avatar story-companion-solo" aria-hidden="true">
                ★
              </span>
              <span>Solo</span>
            </button>
            {STORY_COMPANIONS.map((companion) => (
              <button
                key={companion.id}
                type="button"
                className={`story-companion${companionId === companion.id ? ' selected' : ''}`}
                aria-pressed={companionId === companion.id}
                onClick={() => {
                  setCompanionId(companion.id);
                  audio.playSfx('click');
                }}
              >
                <img
                  className="story-companion-avatar"
                  src={avatarFor(companion.look.customization)}
                  alt=""
                  aria-hidden="true"
                />
                <span>{companion.name}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="story-section">
          <h3>
            <span className="story-step">3</span> ¿Qué quieres aprender?
          </h3>
          <div className="story-chips">
            {STORY_LESSONS.map((entry) => (
              <button
                key={entry}
                type="button"
                className={`story-chip${lesson === entry ? ' selected' : ''}`}
                aria-pressed={lesson === entry}
                onClick={() => {
                  setLesson(entry);
                  audio.playSfx('click');
                }}
              >
                <img src={uiIcon(LESSON_ICONS[entry])} alt="" aria-hidden="true" />
                {STORY_LESSON_LABELS[entry]}
              </button>
            ))}
          </div>
        </section>

        <section className="story-section">
          <h3>
            <span className="story-step">4</span> ¿Cuánto dura?
          </h3>
          <div className="story-lengths">
            {STORY_LENGTHS.map((entry) => (
              <button
                key={entry}
                type="button"
                className={`story-length${length === entry ? ' selected' : ''}`}
                aria-pressed={length === entry}
                onClick={() => {
                  setLength(entry);
                  audio.playSfx('click');
                }}
              >
                <strong>{STORY_LENGTH_LABELS[entry]}</strong>
                <span>{entry === 'corta' ? '5 páginas' : '7 páginas'}</span>
              </button>
            ))}
          </div>
        </section>

        {error && (
          <p className="story-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <footer className="story-footer">
        <button className="story-secondary" type="button" onClick={onOpenLibrary}>
          <img src={uiIcon('book')} alt="" aria-hidden="true" />
          Mis cuentos
        </button>
        <button
          className="story-primary story-primary-big"
          type="button"
          disabled={creating}
          onClick={() => onCreate({ theme, lesson, length, companionId })}
        >
          <img src={uiIcon('sparkle')} alt="" aria-hidden="true" />
          Crear mi cuento
        </button>
      </footer>
    </>
  );
}

interface StoryReaderProps {
  story: StoryRecord;
  profile: PlayerProfile;
  mascotSrc: string;
  coverSrc: string | null;
  packReady: boolean;
  onRead: (storyId: string) => Promise<StoryReadResult>;
  onReadFinished: (storyId: string, result: StoryReadResult) => void;
  onExit: () => void;
  onCreateAnother?: () => void;
  onClose: () => void;
}

function StoryReader({
  story,
  profile,
  mascotSrc,
  coverSrc,
  packReady,
  onRead,
  onReadFinished,
  onExit,
  onCreateAnother,
  onClose,
}: StoryReaderProps) {
  const total = story.pages.length;
  const endStep = total + 1;
  const [step, setStep] = useState(0);
  const [award, setAward] = useState<StoryReadResult | null>(null);
  const companion = storyCompanionById(story.companionId);
  const isClassic = story.source === 'classic';
  const page = step >= 1 && step <= total ? story.pages[step - 1] : null;
  const sceneId = page?.sceneId ?? story.pages[0].sceneId;
  const scene = getScene(sceneId);
  const endScene = getScene('celebracion-final');

  useEffect(() => {
    if (!packReady) return;
    const ids = new Set(story.pages.map((entry) => entry.sceneId));
    ids.add('celebracion-final');
    for (const id of ids) {
      const image = new Image();
      image.src = sceneUrl(id);
      void image.decode().catch(() => undefined);
    }
  }, [packReady, story]);

  const text = page
    ? resolveStoryText(page.text, {
        protagonist: profile.nickname,
        companion: companion?.name ?? null,
        lesson: story.lesson,
      })
    : '';

  useEffect(() => {
    if (step === 0) {
      audio.speak(
        isClassic
          ? `${story.title}. Toca comenzar cuando quieras.`
          : `${story.title}. Una aventura de ${profile.nickname}. Toca comenzar cuando quieras.`,
        'es-MX',
      );
    } else if (page) {
      audio.speak(text, 'es-MX');
    } else {
      audio.speak('¡Fin del cuento! Puedes leerlo otra vez o elegir otro.', 'es-MX');
    }
    return () => audio.cancelVoice();
  }, [isClassic, page, profile.nickname, step, story.title, text]);

  useEffect(() => {
    if (step !== endStep || award !== null) return;
    let active = true;
    void onRead(story.id)
      .then((result) => {
        if (!active) return;
        setAward(result);
        onReadFinished(story.id, result);
      })
      .catch(() => {
        if (active) setAward({ first: false, stars: 0 });
      });
    return () => {
      active = false;
    };
  }, [award, endStep, onRead, onReadFinished, step, story.id]);

  const repeat = () => {
    if (page) audio.speak(text, 'es-MX');
    else if (step === 0) {
      audio.speak(`${story.title}. Toca comenzar cuando quieras.`, 'es-MX');
    }
  };

  if (step === 0) {
    return (
      <div className="story-cover">
        <img className="story-cover-bg" src={coverSrc ?? sceneUrl(sceneId)} alt="" aria-hidden="true" />
        <div className="story-cover-shade" aria-hidden="true" />
        <div className="story-cover-content">
          <p className="story-kicker">
            {isClassic ? 'Cuento clásico' : STORY_THEME_LABELS[story.theme]} · {total} páginas
          </p>
          <h1>{story.title}</h1>
          <p className="story-cover-by">
            {isClassic ? 'Un cuento para leer juntos' : `Una aventura de ${profile.nickname}`}
          </p>
          <button className="story-primary story-primary-big" type="button" onClick={() => setStep(1)}>
            <img src={uiIcon('play-white')} alt="" aria-hidden="true" />
            Comenzar
          </button>
        </div>
        {!isClassic && !coverSrc && scene && (
          <img
            className="story-character story-character-cover"
            src={mascotSrc}
            alt=""
            aria-hidden="true"
            style={{
              left: `${(scene.safeArea.x + scene.safeArea.width / 2) * 100}%`,
              bottom: `${(1 - scene.safeArea.y - scene.safeArea.height) * 100 + 2}%`,
              height: `${Math.min(62, Math.max(34, scene.safeArea.height * 64))}%`,
            }}
          />
        )}
        <ReaderTop onBack={onExit} onClose={onClose} title="" />
      </div>
    );
  }

  if (step === endStep) {
    return (
      <div className="story-end">
        <img className="story-end-bg" src={sceneUrl('celebracion-final')} alt="" aria-hidden="true" />
        <div className="story-cover-shade" aria-hidden="true" />
        <div className="story-end-card">
          <div className="story-end-stars" aria-hidden="true">
            <span>★</span>
            <span>★</span>
            <span>★</span>
          </div>
          <h1>¡Fin del cuento!</h1>
          <p>
            {award?.first
              ? `¡Ganaste ${award.stars} estrellas por leer «${story.title}»!`
              : 'Ya leíste este cuento. ¡Puedes leerlo otra vez cuando quieras!'}
          </p>
          <div className="story-end-actions">
            <button className="story-primary" type="button" onClick={() => setStep(0)}>
              <img src={uiIcon('repeat')} alt="" aria-hidden="true" />
              Leer otra vez
            </button>
            {onCreateAnother && (
              <button className="story-secondary" type="button" onClick={onCreateAnother}>
                Crear otro cuento
              </button>
            )}
            <button className="story-secondary" type="button" onClick={onExit}>
              {isClassic ? 'Más cuentos clásicos' : 'Mis cuentos'}
            </button>
            <button className="story-ghost" type="button" onClick={onClose}>
              Volver a la escuela
            </button>
          </div>
        </div>
        {!isClassic && endScene && (
          <img
            className="story-character story-character-cover story-end-character"
            src={mascotSrc}
            alt=""
            aria-hidden="true"
            style={{
              left: `${(endScene.safeArea.x + endScene.safeArea.width / 2) * 100}%`,
              bottom: `${(1 - endScene.safeArea.y - endScene.safeArea.height) * 100 + 2}%`,
              height: `${Math.min(58, Math.max(32, endScene.safeArea.height * 60))}%`,
            }}
          />
        )}
        <ReaderTop onBack={onExit} onClose={onClose} title="" />
      </div>
    );
  }

  return (
    <div className="story-reader">
      <ReaderTop onBack={onExit} onClose={onClose} title={story.title} />
      <div className="story-illustration">
        <img src={sceneUrl(sceneId)} alt="" aria-hidden="true" />
        {!isClassic && scene && (
          <img
            className="story-character"
            src={mascotSrc}
            alt=""
            aria-hidden="true"
            style={{
              left: `${(scene.safeArea.x + scene.safeArea.width / 2) * 100}%`,
              bottom: `${(1 - scene.safeArea.y - scene.safeArea.height) * 100 + 2}%`,
              height: `${Math.min(58, Math.max(30, scene.safeArea.height * 60))}%`,
            }}
          />
        )}
        <span className="story-page-count">
          {step} / {total}
        </span>
        <button className="story-repeat" type="button" onClick={repeat} aria-label="Escuchar otra vez">
          <img src={uiIcon('repeat')} alt="" aria-hidden="true" />
        </button>
      </div>
      <div className="story-text">
        <p aria-live="polite">{text}</p>
      </div>
      <footer className="story-reader-nav">
        <button
          className="story-secondary"
          type="button"
          disabled={step === 1}
          onClick={() => setStep(Math.max(1, step - 1))}
        >
          <img src={uiIcon('back')} alt="" aria-hidden="true" />
          Atrás
        </button>
        <button
          className="story-primary"
          type="button"
          onClick={() => setStep(Math.min(endStep, step + 1))}
        >
          {step === total ? 'Terminar' : 'Siguiente'}
          <img src={uiIcon('forward')} alt="" aria-hidden="true" />
        </button>
      </footer>
    </div>
  );
}

function ReaderTop({
  onBack,
  onClose,
  title,
}: {
  onBack: () => void;
  onClose: () => void;
  title: string;
}) {
  return (
    <header className="story-reader-top">
      <button className="story-bar-button" type="button" onClick={onBack} aria-label="Volver a mis cuentos">
        <img src={uiIcon('back')} alt="" aria-hidden="true" />
      </button>
      <span className="story-reader-title">{title}</span>
      <button className="story-bar-button" type="button" onClick={onClose} aria-label="Cerrar cuentos">
        <img src={uiIcon('close')} alt="" aria-hidden="true" />
      </button>
    </header>
  );
}
