import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Customization, PlayerProfile, UiIconId } from '@aventura/shared-types';
import type {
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
  listStories,
  markStoryRead,
} from '@aventura/data-store';
import {
  STORY_COMPANIONS,
  storyCompanionById,
} from '@aventura/game-data';
import { audio } from '../game/audio';
import { buildTemplateStory } from './create';
import type { StoryChoice } from './create';

export interface StoryExperienceProps {
  profile: PlayerProfile;
  avatarFor: (customization: Customization) => string;
  onClose: () => void;
}

type View = 'home' | 'workshop' | 'library' | 'reader';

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
  return new URL(`assets/story/${sceneId}.webp`, document.baseURI).toString();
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

export function StoryExperience({ profile, avatarFor, onClose }: StoryExperienceProps) {
  const [view, setView] = useState<View>('home');
  const [stories, setStories] = useState<StoryRecord[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [activeStory, setActiveStory] = useState<StoryRecord | null>(null);
  const [creating, setCreating] = useState(false);
  const [confirmStory, setConfirmStory] = useState<StoryRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);
  const homeIntroDone = useRef(false);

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
    void refresh().catch(() => {
      if (mounted.current) {
        setError('No pudimos cargar tus cuentos. Inténtalo otra vez.');
      }
    });
    return () => {
      mounted.current = false;
      audio.cancelVoice();
    };
  }, [refresh]);

  useEffect(() => {
    if (view !== 'home' || homeIntroDone.current) return;
    homeIntroDone.current = true;
    audio.speak(
      'Biblioteca de cuentos. Puedes crear una historia nueva o leer las que ya tienes.',
      'es-MX',
    );
  }, [view]);

  useEffect(() => {
    if (view !== 'workshop') return;
    audio.speak(
      'Elige un tema, quién te acompaña, lo que quieres aprender y cuánto dura. Después toca crear mi cuento.',
      'es-MX',
    );
  }, [view]);

  useEffect(() => {
    if (view !== 'library') return;
    audio.speak('Estos son tus cuentos. Toca uno para leerlo.', 'es-MX');
  }, [view]);

  const goHome = useCallback(() => {
    audio.cancelVoice();
    setError(null);
    setView('home');
  }, []);

  const handleCreate = useCallback(
    async (choice: StoryChoice) => {
      if (creating) return;
      setCreating(true);
      setError(null);
      audio.playSfx('star');
      try {
        await wait(850);
        const story = buildTemplateStory(profile, choice);
        await createStory(story);
        void autoSync();
        await refresh();
        if (!mounted.current) return;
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
    setActiveStory(story);
    setView('reader');
  }, []);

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

  const handleEscape = useCallback(() => {
    if (confirmStory) {
      setConfirmStory(null);
      return;
    }
    if (view === 'reader') {
      audio.cancelVoice();
      setView('library');
      return;
    }
    if (view === 'workshop' || view === 'library') {
      goHome();
      return;
    }
    onClose();
  }, [confirmStory, goHome, onClose, view]);

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleEscape();
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [handleEscape]);

  const shell = (content: ReactNode, className = '') => (
    <div className="story-overlay" role="dialog" aria-modal="true" aria-label="Cuentos">
      <div className={`story-shell ${className}`.trim()}>{content}</div>
    </div>
  );

  if (view === 'reader' && activeStory) {
    return shell(
      <StoryReader
        story={activeStory}
        profile={profile}
        avatarFor={avatarFor}
        onRead={handleRead}
        onReadFinished={handleReadFinished}
        onExit={() => {
          audio.cancelVoice();
          setView('library');
        }}
        onCreateAnother={() => {
          audio.cancelVoice();
          setView('workshop');
        }}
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

  if (view === 'workshop') {
    return shell(
      <>
        {bar('Crear un cuento', goHome)}
        <Workshop onCreate={handleCreate} creating={creating} avatarFor={avatarFor} error={error} />
        {creating && (
          <div className="story-creating" role="status" aria-live="polite">
            <div className="story-creating-art">
              <img src={uiIcon('sparkle')} alt="" aria-hidden="true" />
              <span className="story-creating-star">★</span>
            </div>
            <h2>Escribiendo tu cuento…</h2>
            <p>Estamos pintando las ilustraciones.</p>
          </div>
        )}
      </>,
      'story-shell-workshop',
    );
  }

  if (view === 'library') {
    return shell(
      <>
        {bar('Mis cuentos', goHome)}
        <div className="story-scroll">
          {stories.length === 0 ? (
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
              {stories.map((story) => (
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
                        src={avatarFor(story.mascot.customization)}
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
      </>,
      'story-shell-library',
    );
  }

  return shell(
    <>
      <header className="story-bar story-bar-home">
        <span className="story-brand-mark" aria-hidden="true">
          ★
        </span>
        <h1 className="story-bar-title">Mis cuentos</h1>
        <button className="story-bar-button" type="button" onClick={onClose} aria-label="Cerrar cuentos">
          <img src={uiIcon('close')} alt="" aria-hidden="true" />
        </button>
      </header>
      <main className="story-home">
        <p className="story-kicker">Biblioteca de aventuras</p>
        <h2>¿Qué hacemos hoy?</h2>
        <p className="story-lead">
          Crea un cuento con tus amigos de la escuela o vuelve a leer tus historias favoritas.
        </p>
        <div className="story-home-actions">
          <button className="story-big" type="button" onClick={() => setView('workshop')}>
            <span className="story-big-art">
              <img src={sceneUrl('claro-mariposas')} alt="" aria-hidden="true" />
              <img
                className="story-big-avatar"
                src={avatarFor(profile.customization)}
                alt=""
                aria-hidden="true"
              />
            </span>
            <span className="story-big-body">
              <img src={uiIcon('sparkle')} alt="" aria-hidden="true" />
              <strong>Crear un cuento</strong>
              <span>Elige tema, compañero y aventura</span>
            </span>
          </button>
          <button className="story-big" type="button" onClick={() => setView('library')}>
            <span className="story-big-art">
              <img src={sceneUrl('salon-lectura')} alt="" aria-hidden="true" />
              <span className="story-big-books" aria-hidden="true">
                {stories.slice(0, 3).map((story) => (
                  <span key={story.id} />
                ))}
              </span>
            </span>
            <span className="story-big-body">
              <img src={uiIcon('book')} alt="" aria-hidden="true" />
              <strong>Mis cuentos</strong>
              <span>
                {stories.length === 0
                  ? 'Aquí guardaremos tus historias'
                  : `${stories.length} ${stories.length === 1 ? 'cuento guardado' : 'cuentos guardados'}`}
              </span>
            </span>
          </button>
        </div>
        <p className="story-stats">
          {readIds.length} {readIds.length === 1 ? 'cuento leído' : 'cuentos leídos'} · Se guardan
          en este dispositivo
        </p>
        {error && (
          <p className="story-error" role="alert">
            {error}
          </p>
        )}
      </main>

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
  );
}

interface WorkshopProps {
  onCreate: (choice: StoryChoice) => void;
  creating: boolean;
  avatarFor: (customization: Customization) => string;
  error: string | null;
}

function Workshop({ onCreate, creating, avatarFor, error }: WorkshopProps) {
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
  avatarFor: (customization: Customization) => string;
  onRead: (storyId: string) => Promise<StoryReadResult>;
  onReadFinished: (storyId: string, result: StoryReadResult) => void;
  onExit: () => void;
  onCreateAnother: () => void;
  onClose: () => void;
}

function StoryReader({
  story,
  profile,
  avatarFor,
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
  const avatar = avatarFor(story.mascot.customization);
  const page = step >= 1 && step <= total ? story.pages[step - 1] : null;
  const sceneId = page?.sceneId ?? story.pages[0].sceneId;
  const scene = getScene(sceneId);
  const endScene = getScene('celebracion-final');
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
        `${story.title}. Una aventura de ${profile.nickname}. Toca comenzar cuando quieras.`,
        'es-MX',
      );
    } else if (page) {
      audio.speak(text, 'es-MX');
    } else {
      audio.speak('¡Fin del cuento! Puedes leerlo otra vez o crear uno nuevo.', 'es-MX');
    }
    return () => audio.cancelVoice();
  }, [page, profile.nickname, step, story.title, text]);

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
        <img className="story-cover-bg" src={sceneUrl(sceneId)} alt="" aria-hidden="true" />
        <div className="story-cover-shade" aria-hidden="true" />
        <div className="story-cover-content">
          <p className="story-kicker">
            {STORY_THEME_LABELS[story.theme]} · {total} páginas
          </p>
          <h1>{story.title}</h1>
          <p className="story-cover-by">Una aventura de {profile.nickname}</p>
          <button className="story-primary story-primary-big" type="button" onClick={() => setStep(1)}>
            <img src={uiIcon('play-white')} alt="" aria-hidden="true" />
            Comenzar
          </button>
        </div>
        {scene && (
          <img
            className="story-character story-character-cover"
            src={avatar}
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
            <button className="story-secondary" type="button" onClick={onCreateAnother}>
              Crear otro cuento
            </button>
            <button className="story-secondary" type="button" onClick={onExit}>
              Mis cuentos
            </button>
            <button className="story-ghost" type="button" onClick={onClose}>
              Volver a la escuela
            </button>
          </div>
        </div>
        {endScene && (
          <img
            className="story-character story-character-cover story-end-character"
            src={avatar}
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
        {scene && (
          <img
            className="story-character"
            src={avatar}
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
