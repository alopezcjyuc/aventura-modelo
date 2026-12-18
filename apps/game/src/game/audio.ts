import type { Settings } from '@aventura/shared-types';
import { findPackAudio, findPackAudioForText } from './assetPack';

type SfxName =
  | 'click'
  | 'correct'
  | 'wrong'
  | 'star'
  | 'door'
  | 'celebrate'
  | 'open'
  | 'pop'
  | 'jump'
  | 'throw'
  | 'bounce'
  | 'stack';

class AudioService {
  private ctx: AudioContext | null = null;
  private volume = 0.8;
  private musicVolume = 0.2;
  private muted = false;
  private speechEnabled = true;
  private browserVoiceFallback = true;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicIndex = 0;
  private clip: HTMLAudioElement | null = null;
  private clipFinish: ((played: boolean) => void) | null = null;
  private voiceToken = 0;
  // Caché LRU corta de elementos de audio ya decodificados para evitar latencia
  // al repetir instrucciones, reacciones y avisos frecuentes.
  private clipCache = new Map<string, HTMLAudioElement>();

  configure(settings: Settings): void {
    this.volume = settings.volume;
    this.musicVolume = settings.musicVolume;
    this.muted = settings.muted;
    this.speechEnabled = settings.speechEnabled;
    this.browserVoiceFallback = settings.browserVoiceFallback;
    if (this.muted) {
      this.stopMusic();
      this.cancelSpeech();
    } else if (this.musicTimer === null && this.ctx) {
      this.startMusic();
    }
  }

  unlock(): void {
    const ctx = this.ensure();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor = window.AudioContext;
    if (!Ctor) return null;
    try {
      this.ctx = new Ctor();
    } catch {
      this.ctx = null;
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType,
    delay: number,
    gain: number,
    music = false,
  ): void {
    if (this.muted || gain <= 0) return;
    const ctx = this.ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    const peak = Math.max(0.0001, gain * (music ? this.musicVolume * 0.25 : this.volume));
    const start = ctx.currentTime + Math.max(0, delay);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(peak, start + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.06);
  }

  playSfx(name: SfxName): void {
    if (this.muted) return;
    switch (name) {
      case 'click':
        this.tone(660, 0.09, 'triangle', 0, 0.18);
        break;
      case 'open':
        this.tone(392, 0.12, 'sine', 0, 0.2);
        this.tone(523, 0.16, 'sine', 0.07, 0.18);
        break;
      case 'correct':
        this.tone(523.25, 0.15, 'triangle', 0, 0.28);
        this.tone(659.25, 0.16, 'triangle', 0.1, 0.26);
        this.tone(783.99, 0.24, 'triangle', 0.2, 0.24);
        break;
      case 'wrong':
        this.tone(233, 0.2, 'sine', 0, 0.2);
        this.tone(196, 0.28, 'sine', 0.12, 0.18);
        break;
      case 'star':
        this.tone(880, 0.12, 'triangle', 0, 0.22);
        this.tone(1174.66, 0.2, 'triangle', 0.08, 0.2);
        break;
      case 'door':
        this.tone(349.23, 0.14, 'sine', 0, 0.18);
        this.tone(261.63, 0.22, 'sine', 0.1, 0.16);
        break;
      case 'celebrate':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this.tone(f, 0.22, 'triangle', i * 0.11, 0.26);
        });
        break;
      case 'pop':
        this.tone(440, 0.06, 'sine', 0, 0.26);
        this.tone(880, 0.09, 'triangle', 0.035, 0.2);
        break;
      case 'jump':
        this.tone(430, 0.09, 'triangle', 0, 0.22);
        this.tone(640, 0.13, 'triangle', 0.05, 0.2);
        break;
      case 'throw':
        this.tone(520, 0.08, 'sine', 0, 0.2);
        this.tone(740, 0.12, 'triangle', 0.04, 0.18);
        break;
      case 'bounce':
        this.tone(220, 0.07, 'sine', 0, 0.2);
        this.tone(170, 0.09, 'sine', 0.06, 0.16);
        break;
      case 'stack':
        this.tone(190, 0.08, 'triangle', 0, 0.2);
        this.tone(280, 0.1, 'sine', 0.04, 0.16);
        break;
    }
  }

  startMusic(): void {
    if (this.muted || this.musicVolume <= 0 || this.musicTimer !== null) return;
    const pattern = [523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 392, 440];
    const step = () => {
      if (!this.muted) {
        const freq = pattern[this.musicIndex % pattern.length];
        this.musicIndex += 1;
        this.tone(freq, 0.7, 'sine', 0, 0.16, true);
        if (this.musicIndex % 4 === 0) {
          this.tone(freq / 2, 1.0, 'sine', 0.1, 0.12, true);
        }
      }
    };
    this.musicTimer = setInterval(step, 720);
  }

  stopMusic(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private stopClip(): void {
    const clip = this.clip;
    if (clip) {
      clip.onended = null;
      clip.onerror = null;
      clip.pause();
      this.clip = null;
    }
    const finish = this.clipFinish;
    this.clipFinish = null;
    finish?.(false);
  }

  private cancelSpeech(): void {
    this.voiceToken += 1;
    this.stopClip();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Algunos navegadores no permiten cancelar si nunca se habló.
      }
    }
  }

  /**
   * Voz temporal del navegador para frases que aún no tienen clip grabado.
   * Se desactiva desde el panel de adultos en cuanto estén todos los audios.
   */
  private speakWithBrowser(text: string, lang: 'es-MX' | 'en-US'): boolean {
    if (this.muted || !this.speechEnabled || !this.browserVoiceFallback) return false;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
    if (!text.trim()) return false;
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = 0.92;
      utterance.pitch = 1.05;
      utterance.volume = Math.max(0, Math.min(1, this.volume));
      const prefix = lang.slice(0, 2).toLowerCase();
      const voice = window.speechSynthesis
        .getVoices()
        .find((candidate) => candidate.lang.toLowerCase().startsWith(prefix));
      if (voice) utterance.voice = voice;
      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      return false;
    }
  }

  private cachedClip(url: string): HTMLAudioElement {
    const cached = this.clipCache.get(url);
    if (cached) {
      this.clipCache.delete(url);
      this.clipCache.set(url, cached);
      return cached;
    }
    const clip = new Audio(url);
    clip.preload = 'auto';
    this.clipCache.set(url, clip);
    if (this.clipCache.size > 16) {
      const oldest = this.clipCache.keys().next().value;
      if (oldest !== undefined) {
        const evicted = this.clipCache.get(oldest);
        if (evicted && evicted !== this.clip) evicted.pause();
        this.clipCache.delete(oldest);
      }
    }
    return clip;
  }

  private playClip(url: string): Promise<boolean> {
    if (this.muted || !this.speechEnabled) return Promise.resolve(false);
    this.stopClip();
    return new Promise((resolve) => {
      const clip = this.cachedClip(url);
      clip.volume = Math.max(0, Math.min(1, this.volume));
      const finish = (played: boolean) => {
        if (this.clip === clip) {
          this.clip = null;
          this.clipFinish = null;
        }
        clip.onended = null;
        clip.onerror = null;
        resolve(played);
      };
      clip.onended = () => finish(true);
      clip.onerror = () => finish(false);
      this.clip = clip;
      this.clipFinish = finish;
      try {
        clip.currentTime = 0;
      } catch {
        // Algunos navegadores no permiten fijar currentTime antes de cargar.
      }
      const playback = clip.play();
      if (playback) playback.catch(() => finish(false));
    });
  }

  private async playManifestClip(id: string | null): Promise<boolean> {
    if (!id || this.muted || !this.speechEnabled) return false;
    const url = await findPackAudio(id);
    if (!url || this.muted || !this.speechEnabled) return false;
    return this.playClip(url);
  }

  private async playTextClip(text: string): Promise<boolean> {
    if (this.muted || !this.speechEnabled || !text.trim()) return false;
    const url = await findPackAudioForText(text);
    if (!url || this.muted || !this.speechEnabled) return false;
    return this.playClip(url);
  }

  speakAsset(
    id: string | null,
    text: string,
    lang: 'es-MX' | 'en-US' = 'es-MX',
  ): void {
    if (!id) {
      this.speak(text, lang);
      return;
    }
    this.cancelSpeech();
    const token = this.voiceToken;
    void (async () => {
      const played = await this.playManifestClip(id);
      if (token !== this.voiceToken || played) return;
      const byText = await this.playTextClip(text);
      if (token !== this.voiceToken || byText) return;
      this.speakWithBrowser(text, lang);
    })();
  }

  speakAfterAsset(
    id: string | null,
    text: string,
    lang: 'es-MX' | 'en-US' = 'es-MX',
  ): void {
    this.cancelSpeech();
    const token = this.voiceToken;
    void (async () => {
      await this.playManifestClip(id);
      if (token !== this.voiceToken || this.muted || !this.speechEnabled) return;
      const byText = await this.playTextClip(text);
      if (token !== this.voiceToken || byText) return;
      this.speakWithBrowser(text, lang);
    })();
  }

  // Reproduce un clip grabado que coincide con el texto; si no existe, usa un
  // recurso de respaldo (por ejemplo, la instrucción de la actividad).
  speakWithFallback(
    text: string,
    fallbackIds: string | readonly string[] | null,
    lang: 'es-MX' | 'en-US' = 'es-MX',
  ): void {
    this.cancelSpeech();
    const token = this.voiceToken;
    const fallbacks = fallbackIds
      ? Array.isArray(fallbackIds)
        ? fallbackIds
        : [fallbackIds as string]
      : [];
    void (async () => {
      const played = await this.playTextClip(text);
      if (token !== this.voiceToken || played) return;
      for (const id of fallbacks) {
        const fallback = await this.playManifestClip(id);
        if (token !== this.voiceToken || fallback) return;
      }
      this.speakWithBrowser(text, lang);
    })();
  }

  speak(text: string, lang: 'es-MX' | 'en-US' = 'es-MX'): void {
    this.cancelSpeech();
    const token = this.voiceToken;
    void (async () => {
      const played = await this.playTextClip(text);
      if (token !== this.voiceToken || played) return;
      this.speakWithBrowser(text, lang);
    })();
  }

  cancelVoice(): void {
    this.cancelSpeech();
  }
}

export const audio = new AudioService();
