import { getSettings } from '@aventura/data-store';
import type { Settings } from '@aventura/shared-types';
import { audio } from './audio';
import {
  createPlayLimitState,
  normalizePlayLimitMinutes,
  PLAY_LIMIT_STORAGE_KEY,
  readPlayLimitState,
  syncPlayLimitState,
  tickPlayLimit,
  writePlayLimitState,
  type PlayLimitState,
} from './playLimitState';

interface GameLoopLike {
  sleep?: () => void;
  wake?: () => void;
}

const TICK_MS = 250;
const PERSIST_EVERY_MS = 900;
const WARNING_THRESHOLD_MS = 60_000;

/**
 * Temporizador de uso infantil. El contador corre solo después de pulsar «Jugar»,
 * se guarda en localStorage (para sobrevivir recargas y sincronizarse con el
 * panel de adultos) y al llegar a 0 bloquea el juego con una capa DOM y congela
 * el bucle de Phaser hasta que un adulto reinicia el tiempo desde el panel.
 */
class PlayLimitController {
  private limitMinutes: number | null = null;
  private state: PlayLimitState | null = null;
  private running = false;
  private sessionActive = false;
  private lastTickAt = 0;
  private persistAccum = 0;
  private timerId: number | null = null;
  private loop: GameLoopLike | null = null;
  private sleeping = false;
  private overlay: HTMLDivElement | null = null;
  private warning: HTMLDivElement | null = null;
  private warningTimerId: number | null = null;
  private warningArmed = true;
  private listening = false;
  private configured = false;
  private configuring: Promise<void> | null = null;

  attachGame(game: { loop?: GameLoopLike }): void {
    if (game.loop) this.loop = game.loop;
    if (this.state?.locked) this.freeze();
  }

  /** Lee los ajustes la primera vez que se necesita. */
  ensureConfigured(): Promise<void> {
    if (this.configured) return Promise.resolve();
    if (!this.configuring) {
      this.configuring = getSettings()
        .then((settings) => this.configureFromSettings(settings))
        .catch(() => {
          // Si no se pueden leer los ajustes, se juega sin límite.
          this.configured = true;
        })
        .finally(() => {
          this.configuring = null;
        });
    }
    return this.configuring;
  }

  configureFromSettings(settings: Settings): void {
    this.listen();
    this.configured = true;
    this.limitMinutes = normalizePlayLimitMinutes(settings.playLimitMinutes);
    const stored = readPlayLimitState();
    if (this.limitMinutes === null) {
      this.state = null;
      this.running = false;
      this.sessionActive = false;
      this.stopTimer();
      this.hideWarning();
      this.removeOverlay();
      this.unfreeze();
      writePlayLimitState(null);
      return;
    }
    this.state = syncPlayLimitState(stored, this.limitMinutes);
    writePlayLimitState(this.state);
    if (this.state?.locked) {
      this.running = false;
      this.stopTimer();
      this.showOverlay();
      this.freeze();
      return;
    }
    this.removeOverlay();
    this.unfreeze();
  }

  /** Llamado al pulsar «Jugar»; devuelve false si el tiempo ya está agotado. */
  async beginSession(): Promise<boolean> {
    await this.ensureConfigured();
    if (this.limitMinutes === null) return true;
    if (!this.state || this.state.limitMinutes !== this.limitMinutes) {
      this.state = createPlayLimitState(this.limitMinutes);
    }
    if (this.state.locked) {
      this.running = false;
      writePlayLimitState(this.state);
      this.showOverlay();
      this.freeze();
      return false;
    }
    if (!this.sessionActive) this.warningArmed = true;
    this.sessionActive = true;
    this.running = true;
    this.lastTickAt = performance.now();
    this.persistAccum = 0;
    writePlayLimitState(this.state);
    this.removeOverlay();
    this.unfreeze();
    this.startTimer();
    if (this.state.remainingMs <= WARNING_THRESHOLD_MS && this.state.remainingMs > 1000) {
      this.warningArmed = false;
      this.showWarning(this.state.remainingMs);
    }
    return true;
  }

  /** Estado actual para depuración/pruebas y para el panel si comparte módulo. */
  getState(): PlayLimitState | null {
    return this.state;
  }

  /** Solo para sondas en desarrollo: permite adelantar el reloj sin esperar minutos. */
  debugSkip(ms: number): void {
    if (!this.state || this.state.locked) return;
    this.state = tickPlayLimit(this.state, Math.max(0, ms), Date.now());
    if (this.state.locked) {
      this.lock();
      return;
    }
    this.persist();
  }

  private listen(): void {
    if (this.listening || typeof window === 'undefined') return;
    this.listening = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        if (this.running && this.state) {
          this.applyElapsed(performance.now());
          this.persist();
        }
      } else if (this.running && this.state) {
        this.lastTickAt = performance.now();
      }
    });
    window.addEventListener('pagehide', () => this.persist());
    window.addEventListener('storage', (event) => {
      if (event.key !== null && event.key !== PLAY_LIMIT_STORAGE_KEY) return;
      void this.refreshFromExternalChange();
    });
  }

  private startTimer(): void {
    if (this.timerId !== null || typeof window === 'undefined') return;
    this.timerId = window.setInterval(() => this.tick(), TICK_MS);
  }

  private stopTimer(): void {
    if (this.timerId === null) return;
    window.clearInterval(this.timerId);
    this.timerId = null;
  }

  private tick(): void {
    if (!this.running || !this.state) return;
    if (document.visibilityState === 'hidden') {
      this.lastTickAt = performance.now();
      return;
    }
    this.applyElapsed(performance.now());
  }

  private applyElapsed(now: number): void {
    if (!this.state) return;
    const elapsed = Math.max(0, now - this.lastTickAt);
    this.lastTickAt = now;
    if (elapsed <= 0) return;
    const previous = this.state;
    this.state = tickPlayLimit(previous, elapsed, Date.now());
    if (
      this.warningArmed &&
      this.state.remainingMs <= WARNING_THRESHOLD_MS &&
      this.state.remainingMs > 0
    ) {
      this.warningArmed = false;
      this.showWarning(this.state.remainingMs);
    }
    if (this.state.locked) {
      this.lock();
      return;
    }
    this.persistAccum += elapsed;
    if (this.persistAccum >= PERSIST_EVERY_MS) {
      this.persistAccum = 0;
      this.persist();
    }
  }

  private lock(): void {
    this.running = false;
    this.stopTimer();
    this.persist();
    this.hideWarning();
    audio.cancelVoice();
    audio.stopMusic();
    this.showOverlay();
    this.freeze();
  }

  private persist(): void {
    if (this.state) writePlayLimitState(this.state);
  }

  private async refreshFromExternalChange(): Promise<void> {
    try {
      const settings = await getSettings();
      this.limitMinutes = normalizePlayLimitMinutes(settings.playLimitMinutes);
      this.configured = true;
    } catch {
      // Si falla la lectura, nos quedamos con el límite actual.
    }
    const wasLocked = Boolean(this.state?.locked);
    const wasRunning = this.running;
    if (this.limitMinutes === null) {
      this.state = null;
      this.running = false;
      this.sessionActive = false;
      this.stopTimer();
      this.hideWarning();
      this.removeOverlay();
      this.unfreeze();
      writePlayLimitState(null);
      return;
    }
    const stored = readPlayLimitState();
    const previousLimit = this.state?.limitMinutes ?? null;
    this.state = syncPlayLimitState(stored, this.limitMinutes);
    if (this.state?.locked) {
      this.running = false;
      this.stopTimer();
      this.persist();
      this.hideWarning();
      audio.cancelVoice();
      audio.stopMusic();
      this.showOverlay();
      this.freeze();
      return;
    }
    this.removeOverlay();
    this.unfreeze();
    const limitChanged = previousLimit !== this.limitMinutes;
    if (this.state && this.sessionActive && (wasLocked || wasRunning || limitChanged)) {
      this.running = true;
      this.lastTickAt = performance.now();
      this.persistAccum = 0;
      this.startTimer();
      if (wasLocked) audio.startMusic();
      this.warningArmed = true;
      if (this.state.remainingMs <= WARNING_THRESHOLD_MS && this.state.remainingMs > 1000) {
        this.warningArmed = false;
        this.showWarning(this.state.remainingMs);
      }
    } else {
      this.running = false;
      this.stopTimer();
    }
  }

  private freeze(): void {
    if (this.sleeping) return;
    this.sleeping = true;
    try {
      this.loop?.sleep?.();
    } catch {
      // El bloqueo DOM sigue activo aunque el motor no pueda dormirse.
    }
  }

  private unfreeze(): void {
    if (!this.sleeping) return;
    this.sleeping = false;
    try {
      this.loop?.wake?.();
    } catch {
      // Sin efecto si el juego aún no tenía bucle activo.
    }
  }

  private showWarning(remainingMs: number): void {
    if (typeof document === 'undefined') return;
    const message =
      remainingMs > 30_000
        ? 'Queda 1 minuto de juego. Pide a un adulto si necesitas más tiempo.'
        : 'Queda poco tiempo de juego. Pide a un adulto si necesitas más tiempo.';
    if (!this.warning) {
      const warning = document.createElement('div');
      warning.className = 'play-limit-warning';
      warning.setAttribute('role', 'status');
      warning.setAttribute('aria-live', 'polite');
      document.body.appendChild(warning);
      this.warning = warning;
    }
    this.warning.textContent = message;
    this.warning.hidden = false;
    if (this.warningTimerId !== null) window.clearTimeout(this.warningTimerId);
    this.warningTimerId = window.setTimeout(() => this.hideWarning(), 6500);
  }

  private hideWarning(): void {
    if (this.warningTimerId !== null) {
      window.clearTimeout(this.warningTimerId);
      this.warningTimerId = null;
    }
    if (this.warning) {
      this.warning.remove();
      this.warning = null;
    }
  }

  private showOverlay(): void {
    if (typeof document === 'undefined') return;
    if (!this.overlay) {
      const overlay = document.createElement('div');
      overlay.className = 'play-limit-lock';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-labelledby', 'play-limit-title');
      const panelUrl = new URL('parent.html', document.baseURI).toString();
      const clockUrl = new URL('icons/ui/clock.svg', document.baseURI).toString();
      overlay.innerHTML = `
        <div class="play-limit-lock__card" tabindex="-1">
          <img class="play-limit-lock__icon" src="${clockUrl}" alt="" aria-hidden="true" />
          <p class="play-limit-lock__kicker">Aventura Modelo</p>
          <h2 id="play-limit-title">Tiempo de juego terminado</h2>
          <p class="play-limit-lock__copy">Ya se terminó el tiempo de juego. Pide a un adulto que abra el panel de adultos para reiniciar el contador o cambiar el límite.</p>
          <a class="play-limit-lock__button" href="${panelUrl}" target="_blank" rel="noopener">Abrir panel de adultos</a>
          <small class="play-limit-lock__hint">En la pestaña «Tiempo» del panel se reinicia el tiempo.</small>
        </div>
      `;
      document.body.appendChild(overlay);
      this.overlay = overlay;
      const app = document.getElementById('app');
      app?.setAttribute('inert', '');
      app?.setAttribute('aria-hidden', 'true');
      const card = overlay.querySelector<HTMLElement>('.play-limit-lock__card');
      card?.focus({ preventScroll: true });
    }
    this.overlay.style.display = 'flex';
    this.overlay.hidden = false;
  }

  private removeOverlay(): void {
    if (this.overlay) {
      this.overlay.remove();
      this.overlay = null;
    }
    const app = document.getElementById('app');
    app?.removeAttribute('inert');
    app?.removeAttribute('aria-hidden');
  }
}

export const playLimit = new PlayLimitController();
