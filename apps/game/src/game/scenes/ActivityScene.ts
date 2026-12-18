import Phaser from 'phaser';
import { COLOR, COLOR_HEX, MOTION } from '@aventura/design-tokens';
import {
  addPlaytime,
  completeActivityForMissions,
  getProfile,
  getSkillProgress,
  markEvaluationCompleted,
  recordAttempt,
  recordMinigameSession,
} from '@aventura/data-store';
import {
  ACTIVITIES,
  ACTIVITY_BY_ID,
  FEEDBACK_AUDIO,
  MAPS,
  MISSION_BY_ID,
  MISSIONS,
  generateEvaluationQuestions,
  generateQuestions,
  instructionAudioFor,
} from '@aventura/game-data';
import type { ActivityDefinition, ActivityKind, MeasureItem, MissionDefinition, Area, Question, QuestionOption, RouteDirection, RoutinePeriod, ShapeId } from '@aventura/shared-types';
import type { ZoneId } from '@aventura/game-data';
import { audio } from '../audio';
import { iconTextureKey } from '../../icons';
import { loadWordPack } from '../../packs';
import { ensureStoryPack, isStoryPackReady } from '../../story/sceneAssets';
import { FADE, motionDuration } from '../motion';
import { requireProfile, setCurrentProfile } from '../state';
import {
  addPanel,
  addText,
  areaColor,
  fitTextHeight,
  FONT,
  uiButton,
  uiIconButton,
  uiPill,
  UI,
  UI_HEX,
} from '../ui';

interface ActivitySceneData {
  mode: 'practice' | 'evaluation';
  activityIds?: string[];
  fromWorld?: boolean;
  returnZone?: ZoneId;
  returnSpawn?: { x: number; y: number };
}

interface OptionCard {
  optionId: string;
  container: Phaser.GameObjects.Container;
  draw: (state: 'normal' | 'selected' | 'hint' | 'eliminated' | 'correct' | 'wrong') => void;
}

type DrawState = 'normal' | 'selected' | 'hint' | 'eliminated' | 'correct' | 'wrong';

const CONFIRM_KINDS: ActivityKind[] = ['count-objects', 'number-quantity', 'count-animals'];
const PICKER_PAGE_SIZE = 3;

const SHAPE_COLORS: Record<ShapeId, number> = {
  circle: 0xe63946,
  square: 0x1d6fd1,
  triangle: 0x2a9d59,
  rectangle: 0xf28c28,
  star: 0xf2c14e,
};

const ROUTE_GLYPHS: Record<RouteDirection, string> = {
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
};
// MT-10: tintes y distintivo de cada momento del día en el reloj de actividades.
const ROUTINE_PERIOD_STYLE: Record<RoutinePeriod, { fill: number; border: number; glyph: string }> = {
  manana: { fill: 0xfff6dc, border: 0xd99b1a, glyph: '🌞' },
  tarde: { fill: 0xffeee0, border: 0xd9743a, glyph: '☀️' },
  noche: { fill: 0xe8eafb, border: 0x5d66b5, glyph: '🌙' },
};
// Las flechas no están en Fredoka; se dibujan con una fuente del sistema que sí las trae.
const ARROW_FONT = "'Segoe UI Symbol', 'Arial Unicode MS', Arial, sans-serif";

// Oscurece un color de 24 bits para el borde de las canastas de MT-09.
function shadeColor(color: number, factor: number): number {
  const red = Math.min(255, Math.round(((color >> 16) & 0xff) * factor));
  const green = Math.min(255, Math.round(((color >> 8) & 0xff) * factor));
  const blue = Math.min(255, Math.round((color & 0xff) * factor));
  return (red << 16) | (green << 8) | blue;
}

export class ActivityScene extends Phaser.Scene {
  private mode: 'practice' | 'evaluation' = 'practice';
  private fromWorld = false;
  private returnZone: ActivitySceneData['returnZone'] = 'exterior';
  private returnSpawn: { x: number; y: number } = { x: 12.5, y: 12.5 };
  private activityIds: string[] = [];

  private playerId = '';
  private questions: Question[] = [];
  private index = 0;
  private activity: ActivityDefinition | null = null;
  private starsTotal = 0;
  private correctTotal = 0;
  private hintsUsed = 0;
  private hintsTotal = 0;
  private sessionStartedAt = 0;
  private hintUsed = false;
  private answered = false;
  private starting = false;
  private sessionFinished = false;
  private questionShownAt = 0;
  private optionCards: OptionCard[] = [];
  private pickerPage = 0;
  private pendingMissions: MissionDefinition[] = [];
  private selectedOptionId: string | null = null;
  private eliminatedOptionId: string | null = null;
  private lastOptionTapAt = 0;
  private confirmButton: ReturnType<typeof uiButton> | null = null;

  private bg!: Phaser.GameObjects.Graphics;
  private screen!: Phaser.GameObjects.Container;
  private starsPill!: ReturnType<typeof uiPill>;
  private hintButton: ReturnType<typeof uiButton> | null = null;
  private speechTimer: Phaser.Time.TimerEvent | null = null;
  private playAccum = 0;
  private introAudioPending = false;

  constructor() {
    super('Activity');
  }

  init(data: ActivitySceneData): void {
    this.mode = data.mode ?? 'practice';
    this.fromWorld = data.fromWorld ?? false;
    this.returnZone = data.returnZone ?? 'exterior';
    this.returnSpawn = data.returnSpawn ?? { x: 12.5, y: 12.5 };
    this.activityIds = data.activityIds ?? [];
    this.questions = [];
    this.index = 0;
    this.activity = null;
    this.starsTotal = 0;
    this.correctTotal = 0;
    this.hintsUsed = 0;
    this.hintsTotal = 0;
    this.sessionStartedAt = 0;
    this.hintUsed = false;
    this.answered = false;
    this.starting = false;
    this.sessionFinished = false;
    this.optionCards = [];
    this.pendingMissions = [];
    this.hintButton = null;
    this.speechTimer = null;
    this.selectedOptionId = null;
    this.eliminatedOptionId = null;
    this.lastOptionTapAt = 0;
    this.confirmButton = null;
    this.introAudioPending = false;
  }

  create(): void {
    try {
      this.playerId = requireProfile().id;
    } catch {
      this.scene.start('Title');
      return;
    }

    this.cameras.main.fadeIn(motionDuration(MOTION.duration.enter), FADE.r, FADE.g, FADE.b);
    this.bg = this.add.graphics().setDepth(0);
    this.drawBackground(null);

    uiButton(this, 78, 40, {
      width: 124,
      height: 44,
      label: 'Salir',
      iconTexture: 'icon-close',
      iconSize: 16,
      fill: COLOR_HEX.white,
      textColor: UI.ink,
      fontSize: 17,
      onClick: () => this.exitToWorld(),
    }).container.setDepth(5000);

    this.starsPill = uiPill(this, 196, 40, {
      width: 100,
      height: 36,
      label: '0',
      iconTexture: 'icon-star',
      iconSize: 20,
      fill: COLOR_HEX.white,
      alpha: 0.9,
      fontSize: 17,
      stroke: undefined,
    });
    this.starsPill.container.setDepth(5001);

    this.events.once('shutdown', () => {
      this.speechTimer?.remove(false);
      this.speechTimer = null;
      void addPlaytime(this.playerId, this.playAccum);
      this.playAccum = 0;
      audio.cancelVoice();
    });

    if (this.mode === 'evaluation') {
      void this.startEvaluation();
    } else {
      this.renderPicker();
    }
  }

  private drawBackground(area: Area | null): void {
    const accent = area ? areaColor(area) : COLOR_HEX.blue;
    this.bg.clear();
    this.bg.fillStyle(0xfff6e6, 1);
    this.bg.fillRect(0, 0, 960, 540);
    this.bg.fillStyle(accent, 0.16);
    this.bg.fillRect(0, 0, 960, 76);
    this.bg.fillStyle(accent, 0.08);
    this.bg.fillCircle(900, 120, 150);
    this.bg.fillCircle(50, 470, 130);
    this.bg.fillStyle(COLOR_HEX.white, 0.32);
    for (let i = 0; i < 16; i += 1) {
      this.bg.fillCircle((i * 83 + 30) % 940, (i * 137 + 90) % 500, 2 + (i % 3));
    }
  }

  private clearScreen(): void {
    this.speechTimer?.remove(false);
    this.speechTimer = null;
    if (this.screen) this.screen.destroy(true);
    this.screen = this.add.container(0, 0).setDepth(20);
    this.optionCards = [];
    this.hintButton = null;
    this.selectedOptionId = null;
    this.eliminatedOptionId = null;
    this.confirmButton = null;
  }

  private renderPicker(): void {
    this.sessionFinished = false;
    this.questions = [];
    this.index = 0;
    this.activity = null;
    this.starsTotal = 0;
    this.correctTotal = 0;
    this.starting = false;
    this.pickerPage = 0;
    this.renderPickerPage(true);
  }

  private renderPickerPage(speak: boolean): void {
    this.refreshStarsPill();
    this.drawBackground(null);
    this.clearScreen();

    const ids = this.activityIds.length > 0
      ? this.activityIds
      : ['lectura-vocales', 'mate-conteo', 'ingles-colores'];
    const cards = ids.map((id) => ACTIVITY_BY_ID[id]).filter(Boolean);
    const englishOnly = cards.length > 0 && cards.every((activity) => activity.area === 'ingles');
    const pages = Math.max(1, Math.ceil(cards.length / PICKER_PAGE_SIZE));
    this.pickerPage = Math.min(this.pickerPage, pages - 1);
    const visible = cards.slice(
      this.pickerPage * PICKER_PAGE_SIZE,
      (this.pickerPage + 1) * PICKER_PAGE_SIZE,
    );

    this.screen.add(
      addText(this, 480, 102, englishOnly ? 'Choose an activity' : 'Elige una actividad', 38, UI.ink),
    );
    this.screen.add(
      addText(
        this,
        480,
        140,
        englishOnly
          ? 'You can practice as many times as you want'
          : 'Puedes practicar todas las veces que quieras',
        17,
        UI.muted,
      ),
    );

    visible.forEach((activity, index) => {
      this.buildPickerCard(activity, 480 + (index - (visible.length - 1) / 2) * 290);
    });

    if (pages > 1) {
      const prev = uiButton(this, 404, 500, {
        width: 48,
        height: 40,
        label: '‹',
        fill: COLOR_HEX.white,
        textColor: UI.ink,
        fontSize: 24,
        onClick: () => {
          if (this.pickerPage === 0) return;
          this.pickerPage -= 1;
          audio.playSfx('click');
          this.renderPickerPage(false);
        },
      });
      const next = uiButton(this, 556, 500, {
        width: 48,
        height: 40,
        label: '›',
        fill: COLOR_HEX.white,
        textColor: UI.ink,
        fontSize: 24,
        onClick: () => {
          if (this.pickerPage >= pages - 1) return;
          this.pickerPage += 1;
          audio.playSfx('click');
          this.renderPickerPage(false);
        },
      });
      prev.setEnabled(this.pickerPage > 0);
      next.setEnabled(this.pickerPage < pages - 1);
      this.screen.add([prev.container, next.container]);

      const dots = this.add.graphics();
      const startX = 480 - ((pages - 1) * 16) / 2;
      for (let page = 0; page < pages; page += 1) {
        dots.fillStyle(page === this.pickerPage ? COLOR_HEX.blue : 0xdbe4ec, 1);
        dots.fillCircle(startX + page * 16, 500, page === this.pickerPage ? 5 : 3.5);
      }
      this.screen.add(dots);
    }

    const prompt = englishOnly
      ? 'Choose the activity you want to play.'
      : 'Elige la actividad que quieras jugar.';
    const pickerAudio = englishOnly
      ? 'instruccion-elegir-actividad-en'
      : 'instruccion-elegir-actividad';
    const speaker = uiButton(this, 866, 500, {
      width: 150,
      height: 42,
      label: englishOnly ? 'Listen' : 'Escuchar',
      iconTexture: 'icon-sound',
      iconSize: 18,
      fill: COLOR_HEX.white,
      textColor: UI.ink,
      fontSize: 15,
      onClick: () =>
        audio.speakWithFallback(
          prompt,
          englishOnly ? [pickerAudio] : [pickerAudio, 'instruccion-practica'],
          englishOnly ? 'en-US' : 'es-MX',
        ),
    });
    this.screen.add(speaker.container);

    if (speak) {
      audio.speakWithFallback(
        prompt,
        englishOnly ? [pickerAudio] : [pickerAudio, 'instruccion-practica'],
        englishOnly ? 'en-US' : 'es-MX',
      );
    }
  }

  private buildPickerCard(activity: ActivityDefinition, cx: number): void {
    const top = 168;
    const width = 260;
    const height = 292;
    const color = areaColor(activity.area);
    const panel = addPanel(this, cx - width / 2, top, width, height, {
      fill: UI_HEX.cream,
      radius: 26,
      stroke: color,
    });
    const circle = this.add.graphics();
    circle.fillStyle(color, 0.16);
    circle.fillCircle(cx, top + 74, 43);
    circle.lineStyle(3, color, 0.7);
    circle.strokeCircle(cx, top + 74, 43);
    const icon = this.add
      .image(cx, top + 74, iconTextureKey(activity.icon))
      .setDisplaySize(40, 40);
    const name = this.add
      .text(cx, top + 138, activity.name, {
        fontFamily: FONT,
        fontSize: '22px',
        fontStyle: 'bold',
        color: UI.ink,
        align: 'center',
        wordWrap: { width: width - 30 },
      })
      .setOrigin(0.5);
    const description = this.add
      .text(cx, top + 196, activity.description, {
        fontFamily: FONT,
        fontSize: '14px',
        color: UI.muted,
        align: 'center',
        wordWrap: { width: width - 44 },
      })
      .setOrigin(0.5, 0);
    const playPill = this.add.graphics();
    playPill.fillStyle(color, 1);
    playPill.fillRoundedRect(cx - 70, top + 250, 140, 32, 16);
    const playLabel = activity.area === 'ingles' ? 'Play' : 'Jugar';
    const playText = this.add
      .text(0, 1, playLabel, {
        fontFamily: FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        color: COLOR.white,
      })
      .setOrigin(0, 0.5);
    const playIcon = this.add.image(0, 1, 'icon-play-white').setDisplaySize(13, 13);
    const playWidth = playIcon.displayWidth + 6 + playText.width;
    playIcon.setX(cx - playWidth / 2 + playIcon.displayWidth / 2);
    playText.setX(cx - playWidth / 2 + playIcon.displayWidth + 6);
    playIcon.setY(top + 266);
    playText.setY(top + 266);

    const zone = this.add
      .zone(cx, top + height / 2, width, height)
      .setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => {
      this.tweens.add({ targets: panel, alpha: 0.92, duration: motionDuration(MOTION.duration.fast) });
    });
    zone.on('pointerout', () => {
      this.tweens.add({ targets: panel, alpha: 1, duration: motionDuration(MOTION.duration.fast) });
    });
    zone.on('pointerup', () => {
      if (this.starting) return;
      this.starting = true;
      audio.playSfx('click');
      void this.startSession(activity);
    });

    this.screen.add([panel, circle, icon, name, description, playPill, playIcon, playText, zone]);
  }

  private async startSession(activity: ActivityDefinition): Promise<void> {
    this.activity = activity;
    this.mode = 'practice';
    this.sessionFinished = false;
    this.starsTotal = 0;
    this.correctTotal = 0;
    this.answered = false;
    this.hintUsed = false;
    this.hintsUsed = 0;
    this.hintsTotal = 0;
    this.sessionStartedAt = Date.now();
    this.refreshStarsPill();
    this.starting = false;

    let level = 1;
    try {
      const progress = await getSkillProgress(this.playerId);
      const relevant = progress.filter((entry) => activity.skills.includes(entry.skillId));
      level = relevant.reduce((max, entry) => Math.max(max, entry.difficulty), 1);
    } catch (error) {
      console.warn(error);
    }
    if (!this.scene.isActive()) return;
    if (activity.kind === 'image-word') {
      await loadWordPack();
      if (!this.scene.isActive()) return;
    }
    this.questions = generateQuestions(activity, level, 5);
    if (this.questions.some((question) => this.questionUsesImages(question))) {
      this.clearScreen();
      this.drawBackground(activity.area);
      this.screen.add(
        addText(
          this,
          480,
          270,
          activity.area === 'ingles' ? 'Getting the pictures ready…' : 'Preparando las escenas…',
          22,
          UI.ink,
        ),
      );
      await this.ensureStoryTextures();
      if (!this.scene.isActive()) return;
    }
    this.index = 0;
    this.introAudioPending = true;
    this.drawBackground(activity.area);
    this.renderQuestion();
  }

  private async startEvaluation(): Promise<void> {
    await loadWordPack();
    if (!this.scene.isActive()) return;
    this.questions = generateEvaluationQuestions();
    await this.ensureStoryTextures();
    if (!this.scene.isActive()) return;
    this.index = 0;
    this.starsTotal = 0;
    this.correctTotal = 0;
    this.introAudioPending = true;
    this.drawBackground(null);
    this.renderQuestion();
  }

  private questionUsesImages(question: Question): boolean {
    if (question.display.type === 'story') return true;
    if (
      (question.display.type === 'emoji' || question.display.type === 'group') &&
      question.display.image
    ) {
      return true;
    }
    return question.options.some((option) => Boolean(option.image));
  }

  // Las ilustraciones del taller viven fuera del arranque de Phaser: se cargan
  // aquí, una sola vez por ruta, antes de dibujar la primera pregunta.
  private async ensureStoryTextures(): Promise<void> {
    const images = new Set<string>();
    for (const question of this.questions) {
      if (question.display.type === 'story') {
        for (const item of question.display.items) {
          if (item) images.add(item.image);
        }
      }
      if (
        (question.display.type === 'emoji' || question.display.type === 'group') &&
        question.display.image
      ) {
        images.add(question.display.image);
      }
      for (const option of question.options) {
        if (option.image) images.add(option.image);
      }
    }
    const missing = [...images].filter((image) => !this.textures.exists(image));
    if (missing.length === 0) return;
    if (missing.some((image) => image.startsWith('packs/cuentos/'))) {
      await ensureStoryPack();
      if (!this.scene.isActive()) return;
    }
    const packReady = isStoryPackReady();
    const fallback = new Set<string>();
    if (!packReady) {
      for (const image of missing) {
        if (image.startsWith('packs/cuentos/')) {
          fallback.add(image);
          this.createStoryPlaceholderTexture(image);
        }
      }
    }
    const toLoad = missing.filter((image) => !fallback.has(image));
    if (toLoad.length === 0) return;
    await new Promise<void>((resolve) => {
      this.load.once('complete', () => resolve());
      for (const image of toLoad) {
        this.load.image(image, new URL(image, document.baseURI).toString());
      }
      this.load.start();
    });
  }

  private createStoryPlaceholderTexture(key: string): void {
    if (this.textures.exists(key)) return;
    const canvas = this.textures.createCanvas(key, 192, 108);
    const ctx = canvas?.getContext();
    if (!canvas || !ctx) return;
    const sky = ctx.createLinearGradient(0, 0, 0, 108);
    sky.addColorStop(0, '#bfe6ff');
    sky.addColorStop(0.62, '#fff3c4');
    sky.addColorStop(1, '#a8d68f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 192, 108);
    ctx.fillStyle = '#ffd15c';
    ctx.beginPath();
    ctx.arc(154, 24, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9bce83';
    ctx.beginPath();
    ctx.ellipse(60, 90, 70, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8fc97a';
    ctx.beginPath();
    ctx.ellipse(140, 96, 78, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    canvas.refresh();
  }

  private renderQuestion(): void {
    this.clearScreen();
    if (this.index >= this.questions.length) {
      void this.finishSession();
      return;
    }
    const question = this.questions[this.index];
    const area = this.areaFor(question);
    const english = this.mode === 'practice' && this.isEnglishQuestion(question);
    const confirm = this.requiresConfirm(question);
    this.drawBackground(area);
    this.answered = false;
    this.hintUsed = false;
    this.hintsUsed = 0;
    this.questionShownAt = performance.now();

    const total = this.questions.length;
    this.screen.add(
      addText(this, 480, 26, this.mode === 'evaluation' ? 'Prueba divertida' : this.activity?.name ?? 'Práctica', 15, UI.muted),
    );
    this.screen.add(
      addText(
        this,
        480,
        46,
        english ? `Question ${this.index + 1} of ${total}` : `Pregunta ${this.index + 1} de ${total}`,
        14,
        '#7d93a6',
      ),
    );

    const dots = this.add.graphics();
    const dotTotal = total;
    const startX = 480 - ((dotTotal - 1) * 18) / 2;
    for (let i = 0; i < dotTotal; i += 1) {
      dots.fillStyle(i < this.index ? COLOR_HEX.green : i === this.index ? areaColor(area) : 0xdbe4ec, 1);
      dots.fillCircle(startX + i * 18, 64, i === this.index ? 5.5 : 4);
    }
    this.screen.add(dots);

    const instruction = this.add
      .text(480, 106, question.instruction, {
        fontFamily: FONT,
        fontSize: '26px',
        fontStyle: 'bold',
        color: UI.ink,
        align: 'center',
        wordWrap: { width: 740, useAdvancedWrap: true },
      })
      .setOrigin(0.5);
    this.screen.add(instruction);

    this.renderDisplay(question);
    const helper = confirm
      ? english
        ? 'Tap an answer, then press Confirm'
        : 'Toca una respuesta y luego confirma'
      : english
        ? 'Tap the answer you think is correct'
        : 'Toca la respuesta que creas correcta';
    this.screen.add(
      addText(this, 480, confirm ? 526 : 512, helper, 14, UI.muted).setAlpha(0.85),
    );

    const speaker = uiButton(this, 860, 40, {
      width: 56,
      height: 56,
      label: '',
      iconTexture: 'icon-sound',
      iconSize: 26,
      fill: COLOR_HEX.white,
      textColor: UI.ink,
      fontSize: 22,
      radius: 28,
      silent: true,
      onClick: () => this.speakQuestion(),
    });
    this.screen.add(speaker.container);

    this.hintButton = uiButton(this, 764, 40, {
      width: 128,
      height: 46,
      label: english ? 'Hint' : 'Pista',
      iconTexture: 'icon-bulb',
      iconSize: 18,
      fill: COLOR_HEX.white,
      textColor: UI.ink,
      fontSize: 16,
      onClick: () => this.useHint(),
    });
    this.screen.add(this.hintButton.container);

    if (english) {
      const spanish = uiButton(this, 632, 40, {
        width: 116,
        height: 46,
        label: 'Español',
        iconTexture: 'icon-sound',
        iconSize: 16,
        fill: COLOR_HEX.white,
        textColor: UI.ink,
        fontSize: 16,
        onClick: () => this.speakQuestionEs(),
      });
      this.screen.add(spanish.container);
    }

    this.buildOptions(question);

    this.speechTimer = this.time.delayedCall(420, () => this.speakQuestion());
  }

  private renderDisplay(question: Question): void {
    const panel = addPanel(this, 180, 146, 600, 142, {
      fill: COLOR_HEX.white,
      alpha: 0.94,
      radius: 24,
      shadow: true,
    });
    this.screen.add(panel);
    const display = question.display;

    if (display.type === 'route') {
      this.renderRoute(display);
      return;
    }

    if (display.type === 'sort') {
      // MT-09: banda transportadora de la fábrica; la pieza llega en la cinta.
      const belt = this.add.graphics();
      belt.fillStyle(0xdbe6f0, 1);
      belt.fillRoundedRect(312, 232, 336, 18, 9);
      belt.lineStyle(2, 0xb7c9da, 1);
      belt.strokeRoundedRect(312, 232, 336, 18, 9);
      for (let roller = 0; roller < 7; roller += 1) {
        belt.fillStyle(0xffffff, 0.9);
        belt.fillCircle(336 + roller * 48, 241, 5);
      }
      this.screen.add(belt);
      if (display.item.shape) {
        const fill = display.item.color
          ? parseInt(display.item.color.replace('#', ''), 16)
          : COLOR_HEX.blue;
        this.screen.add(this.makeShape(480, 198, display.item.shape, 34, false, fill));
      } else {
        this.screen.add(
          this.add
            .text(480, 198, display.item.emoji ?? '📦', { fontFamily: FONT, fontSize: '62px' })
            .setOrigin(0.5),
        );
      }
      if (display.caption) {
        this.screen.add(addText(this, 480, 266, display.caption, 17, UI.muted));
      }
      return;
    }

    if (display.type === 'routine') {
      this.renderRoutine(display);
      return;
    }

    if (display.type === 'sequence') {
      const count = Math.max(1, display.items.length);
      const spacing = Math.min(72, 500 / count);
      const startX = 480 - ((count - 1) * spacing) / 2;
      display.items.forEach((item, index) => {
        const x = startX + index * spacing;
        if (item) {
          this.screen.add(this.makeShape(x, 210, item, 24));
          return;
        }
        const blank = this.add.graphics();
        blank.fillStyle(0xf1f5f9, 1);
        blank.fillCircle(x, 210, 28);
        blank.lineStyle(3, COLOR_HEX.blue, 0.55);
        blank.strokeCircle(x, 210, 28);
        const mark = this.add
          .text(x, 210, '?', {
            fontFamily: FONT,
            fontSize: '30px',
            fontStyle: 'bold',
            color: UI.ink,
          })
          .setOrigin(0.5);
        this.screen.add([blank, mark]);
      });
      if (display.caption) this.screen.add(addText(this, 480, 260, display.caption, 19, UI.muted));
      return;
    }

    if (display.type === 'construction') {
      const originX = 480;
      const originY = 202;
      display.pieces.forEach((piece, index) => {
        if (index === display.missing) return;
        this.screen.add(
          this.makeShape(originX + piece.x, originY + piece.y, piece.shape, piece.half),
        );
      });
      const gap = display.pieces[display.missing];
      if (gap) {
        const x = originX + gap.x;
        const y = originY + gap.y;
        this.screen.add(this.makeShape(x, y, gap.shape, gap.half, true));
        const height = gap.shape === 'rectangle' ? gap.half * 1.36 : gap.half * 2;
        const mark = this.add
          .text(x, y + (gap.shape === 'triangle' ? gap.half * 0.32 : 0), '?', {
            fontFamily: FONT,
            fontSize: `${Math.max(13, Math.min(32, Math.round(height * 0.7)))}px`,
            fontStyle: 'bold',
            color: UI.ink,
          })
          .setOrigin(0.5);
        this.screen.add(mark);
      }
      if (display.caption) {
        this.screen.add(addText(this, 480, 272, display.caption, 17, UI.muted));
      }
      return;
    }

    if (display.type === 'measure') {
      if (display.dimension === 'weight') {
        this.renderSeesaw(display.items);
      } else if (display.dimension === 'capacity') {
        const count = Math.max(1, display.items.length);
        const spacing = count === 2 ? 150 : 140;
        const startX = 480 - ((count - 1) * spacing) / 2;
        const top = 162;
        const bottom = 246;
        display.items.forEach((item, index) => {
          const x = startX + index * spacing;
          const color = parseInt((item.color ?? '#1d6fd1').replace('#', ''), 16);
          const jar = this.add.graphics();
          jar.fillStyle(0xf4f9ff, 1);
          jar.fillRoundedRect(x - 32, top, 64, bottom - top, 12);
          const innerHeight = bottom - top - 10;
          const waterHeight = Math.max(6, Math.round((item.value / 100) * innerHeight));
          jar.fillStyle(0x58b7e8, 1);
          jar.fillRoundedRect(x - 27, bottom - 5 - waterHeight, 54, waterHeight, 8);
          jar.lineStyle(5, color, 1);
          jar.strokeRoundedRect(x - 32, top, 64, bottom - top, 12);
          this.screen.add(jar);
        });
      } else {
        const count = Math.max(1, display.items.length);
        const spacing = count === 2 ? 170 : 150;
        const startX = 480 - ((count - 1) * spacing) / 2;
        const ground = this.add.graphics();
        ground.lineStyle(5, 0xd7ead9, 1);
        ground.lineBetween(startX - 80, 246, startX + (count - 1) * spacing + 80, 246);
        this.screen.add(ground);
        display.items.forEach((item, index) => {
          const x = startX + index * spacing;
          const fontSize = Math.round(20 + item.value * 12);
          this.screen.add(
            this.add
              .text(x, 244, item.emoji ?? '', {
                fontFamily: FONT,
                fontSize: `${fontSize}px`,
              })
              .setOrigin(0.5, 1),
          );
        });
      }
      if (display.caption) {
        this.screen.add(addText(this, 480, 272, display.caption, 17, UI.muted));
      }
      return;
    }

    if (display.type === 'syllables') {
      const count = Math.max(1, display.items.length);
      const chipWidth = 72;
      const gap = 14;
      const total = count * chipWidth + (count - 1) * gap;
      const startX = 480 - total / 2 + chipWidth / 2;
      display.items.forEach((item, index) => {
        const x = startX + index * (chipWidth + gap);
        const chip = this.add.graphics();
        chip.fillStyle(item ? 0xeef4fb : 0xf1f5f9, 1);
        chip.fillRoundedRect(x - chipWidth / 2, 176, chipWidth, 58, 14);
        chip.lineStyle(item ? 2 : 3, COLOR_HEX.blue, item ? 0.35 : 0.55);
        chip.strokeRoundedRect(x - chipWidth / 2, 176, chipWidth, 58, 14);
        this.screen.add(chip);
        if (item) {
          this.screen.add(
            this.add
              .text(x, 204, item, {
                fontFamily: FONT,
                fontSize: '32px',
                fontStyle: 'bold',
                color: UI.ink,
              })
              .setOrigin(0.5),
          );
          return;
        }
        this.screen.add(
          this.add
            .text(x, 202, '?', {
              fontFamily: FONT,
              fontSize: '30px',
              fontStyle: 'bold',
              color: UI.ink,
            })
            .setOrigin(0.5),
        );
      });
      if (display.caption) {
        const caption = display.emoji ? `${display.emoji} ${display.caption}` : display.caption;
        this.screen.add(addText(this, 480, 258, caption, 20, UI.muted));
      }
      return;
    }

    if (display.type === 'message') {
      this.screen.add(
        this.add
          .text(268, 214, display.emoji, { fontFamily: FONT, fontSize: '58px' })
          .setOrigin(0.5),
      );
      const bubble = this.add.graphics();
      bubble.fillStyle(0xeaf3ff, 1);
      bubble.fillRoundedRect(316, 178, 424, 78, 18);
      bubble.fillTriangle(316, 202, 316, 226, 298, 214);
      bubble.lineStyle(2, COLOR_HEX.blue, 0.25);
      bubble.strokeRoundedRect(316, 178, 424, 78, 18);
      this.screen.add(bubble);
      this.screen.add(
        this.add
          .text(316, 166, display.speaker, {
            fontFamily: FONT,
            fontSize: '15px',
            fontStyle: 'bold',
            color: UI.muted,
          })
          .setOrigin(0, 0.5),
      );
      this.screen.add(
        this.add
          .text(528, 217, display.text, {
            fontFamily: FONT,
            fontSize: '19px',
            fontStyle: 'bold',
            color: UI.ink,
            align: 'center',
            wordWrap: { width: 384 },
          })
          .setOrigin(0.5),
      );
      return;
    }

    if (display.type === 'message-compose') {
      const chipWidths = display.words.map((word) => {
        if (!word) return 96;
        const probe = this.add.text(0, 0, word.text, {
          fontFamily: FONT,
          fontSize: '18px',
          fontStyle: 'bold',
        });
        const width = Math.max(70, Math.min(190, Math.ceil(probe.width) + 26));
        probe.destroy();
        return width;
      });
      const gap = 10;
      const maxRowWidth = 560;
      const rows: number[][] = [];
      let row: number[] = [];
      let rowWidth = 0;
      chipWidths.forEach((width, index) => {
        const nextWidth = row.length === 0 ? width : rowWidth + gap + width;
        if (row.length > 0 && nextWidth > maxRowWidth) {
          rows.push(row);
          row = [index];
          rowWidth = width;
          return;
        }
        row.push(index);
        rowWidth = nextWidth;
      });
      if (row.length > 0) rows.push(row);

      const chipHeight = 50;
      const rowGap = 6;
      const totalHeight = rows.length * chipHeight + (rows.length - 1) * rowGap;
      const top = 228 - totalHeight / 2;
      this.screen.add(addText(this, 480, 160, display.header, 14, UI.muted));

      rows.forEach((indices, rowIndex) => {
        const rowY = top + rowIndex * (chipHeight + rowGap);
        const totalWidth =
          indices.reduce((sum, index) => sum + chipWidths[index], 0) + (indices.length - 1) * gap;
        let x = 480 - totalWidth / 2;
        for (const index of indices) {
          const width = chipWidths[index];
          const centerX = x + width / 2;
          const word = display.words[index];
          const chip = this.add.graphics();
          chip.fillStyle(word ? 0xeef4fb : 0xf1f5f9, 1);
          chip.fillRoundedRect(x, rowY, width, chipHeight, 12);
          chip.lineStyle(word ? 2 : 3, COLOR_HEX.blue, word ? 0.35 : 0.55);
          chip.strokeRoundedRect(x, rowY, width, chipHeight, 12);
          this.screen.add(chip);
          if (word) {
            if (word.emoji) {
              this.screen.add(
                this.add
                  .text(centerX, rowY + 16, word.emoji, { fontFamily: FONT, fontSize: '22px' })
                  .setOrigin(0.5),
              );
            }
            this.screen.add(
              this.add
                .text(centerX, word.emoji ? rowY + 36 : rowY + 25, word.text, {
                  fontFamily: FONT,
                  fontSize: '18px',
                  fontStyle: 'bold',
                  color: UI.ink,
                })
                .setOrigin(0.5),
            );
          } else {
            this.screen.add(
              this.add
                .text(centerX, rowY + 25, '?', {
                  fontFamily: FONT,
                  fontSize: '24px',
                  fontStyle: 'bold',
                  color: UI.ink,
                })
                .setOrigin(0.5),
            );
          }
          x += width + gap;
        }
      });
      return;
    }

    if (display.type === 'market') {
      const stall = this.add.graphics();
      stall.fillStyle(COLOR_HEX.white, 1);
      stall.fillRoundedRect(214, 150, 532, 26, 10);
      for (let stripe = 0; stripe < 9; stripe += 1) {
        stall.fillStyle(stripe % 2 === 0 ? COLOR_HEX.red : COLOR_HEX.white, 1);
        stall.fillRect(220 + stripe * 58, 154, 58, 18);
      }
      this.screen.add(stall);
      this.screen.add(
        this.add
          .text(292, 226, display.customer, { fontFamily: FONT, fontSize: '62px' })
          .setOrigin(0.5),
      );
      this.screen.add(addText(this, 292, 268, display.customerName, 15, UI.muted));
      const bubble = this.add.graphics();
      bubble.fillStyle(0xeaf3ff, 1);
      bubble.fillRoundedRect(352, 176, 388, 86, 18);
      bubble.fillTriangle(352, 204, 352, 230, 332, 217);
      bubble.lineStyle(2, COLOR_HEX.blue, 0.25);
      bubble.strokeRoundedRect(352, 176, 388, 86, 18);
      this.screen.add(bubble);
      this.screen.add(
        this.add
          .text(535, 219, `Quiero ${display.count} ${display.productName}.`, {
            fontFamily: FONT,
            fontSize: '23px',
            fontStyle: 'bold',
            color: UI.ink,
            align: 'center',
            wordWrap: { width: 280 },
          })
          .setOrigin(0.5),
      );
      this.screen.add(
        this.add
          .text(704, 219, display.product, { fontFamily: FONT, fontSize: '38px' })
          .setOrigin(0.5),
      );
      return;
    }

    if (display.type === 'story') {
      const count = Math.max(1, display.items.length);
      const slotWidth = 168;
      const slotHeight = 92;
      const gap = 18;
      const total = count * slotWidth + (count - 1) * gap;
      const startX = 480 - total / 2 + slotWidth / 2;
      display.items.forEach((item, index) => {
        const x = startX + index * (slotWidth + gap);
        const frame = this.add.graphics();
        frame.fillStyle(0xf1f5f9, 1);
        frame.fillRoundedRect(x - slotWidth / 2, 158, slotWidth, slotHeight, 14);
        frame.lineStyle(2, COLOR_HEX.blue, 0.3);
        frame.strokeRoundedRect(x - slotWidth / 2, 158, slotWidth, slotHeight, 14);
        this.screen.add(frame);
        if (item) {
          const image = this.add.image(x, 158 + slotHeight / 2, item.image);
          const scale = Math.min((slotWidth - 14) / image.width, (slotHeight - 14) / image.height);
          image.setScale(scale);
          this.screen.add(image);
          return;
        }
        this.screen.add(
          this.add
            .text(x, 202, '?', {
              fontFamily: FONT,
              fontSize: '34px',
              fontStyle: 'bold',
              color: UI.ink,
            })
            .setOrigin(0.5),
        );
      });
      if (display.caption) {
        this.screen.add(addText(this, 480, 272, display.caption, 15, UI.muted));
      }
      return;
    }

    if (display.type === 'letters') {
      const count = Math.max(1, display.items.length);
      const chipWidth = count >= 9 ? 42 : count >= 7 ? 48 : 56;
      const gap = 8;
      const total = count * chipWidth + (count - 1) * gap;
      const startX = 480 - total / 2 + chipWidth / 2;
      display.items.forEach((item, index) => {
        const x = startX + index * (chipWidth + gap);
        const chip = this.add.graphics();
        chip.fillStyle(item ? 0xeef4fb : 0xf1f5f9, 1);
        chip.fillRoundedRect(x - chipWidth / 2, 176, chipWidth, 58, 12);
        chip.lineStyle(item ? 2 : 3, COLOR_HEX.blue, item ? 0.35 : 0.55);
        chip.strokeRoundedRect(x - chipWidth / 2, 176, chipWidth, 58, 12);
        this.screen.add(chip);
        if (item) {
          this.screen.add(
            this.add
              .text(x, 204, item, {
                fontFamily: FONT,
                fontSize: '26px',
                fontStyle: 'bold',
                color: UI.ink,
              })
              .setOrigin(0.5),
          );
          return;
        }
        this.screen.add(
          this.add
            .text(x, 202, '?', {
              fontFamily: FONT,
              fontSize: '26px',
              fontStyle: 'bold',
              color: UI.ink,
            })
            .setOrigin(0.5),
        );
      });
      if (display.caption) {
        const caption = display.emoji ? `${display.emoji} ${display.caption}` : display.caption;
        this.screen.add(addText(this, 480, 258, caption, 20, UI.muted));
      }
      return;
    }

    if (display.type === 'math') {
      const group = (size: number) => Array.from({ length: size }, () => display.emoji).join(' ');
      // Filas equilibradas (5+4, 4+4, 4+3…): el ajuste de línea por ancho dejaba
      // una pieza suelta en una tercera fila con los totales de diez de MT-03.
      const rowsFor = (size: number): number[] => {
        if (size <= 5) return [size];
        if (size === 9) return [5, 4];
        return [Math.ceil(size / 2), Math.floor(size / 2)];
      };
      const stacked = (size: number) => rowsFor(size).map((count) => group(count)).join('\n');
      const groupStyle = {
        fontFamily: FONT,
        fontSize: '29px',
        color: UI.ink,
        align: 'center',
        lineSpacing: 2,
      };
      const left = this.add.text(345, 200, stacked(display.left), groupStyle).setOrigin(0.5);
      const op = this.add
        .text(480, 200, display.op, {
          fontFamily: FONT,
          fontSize: '38px',
          fontStyle: 'bold',
          color: UI.ink,
        })
        .setOrigin(0.5);
      this.screen.add([left, op]);
      if (display.animated) {
        // MT-03: el segundo grupo llega volando desde la derecha.
        // MT-04: en las restas, el grupo que se quita se desprende del grupo
        // y queda atenuado junto al signo.
        const subtracting = display.op === '−';
        const spacing = 36;
        const startX = 615 - ((display.right - 1) * spacing) / 2;
        for (let index = 0; index < display.right; index += 1) {
          const piece = this.add
            .text(subtracting ? 430 + index * 4 : 800, 200, display.emoji, {
              fontFamily: FONT,
              fontSize: '29px',
              color: UI.ink,
            })
            .setOrigin(0.5)
            .setAlpha(subtracting ? 0.85 : 0);
          this.screen.add(piece);
          this.tweens.add({
            targets: piece,
            x: startX + index * spacing,
            alpha: subtracting ? 0.45 : 1,
            delay: 250 + index * 130,
            duration: 420,
            ease: 'Back.out',
          });
        }
      } else {
        const right = this.add.text(615, 200, stacked(display.right), groupStyle).setOrigin(0.5);
        if (display.op === '−') right.setAlpha(0.45);
        this.screen.add(right);
      }
      if (display.caption) this.screen.add(addText(this, 480, 258, display.caption, 19, UI.muted));
      return;
    }

    if (display.type === 'height') {
      this.screen.add(
        this.add.text(480, 205, '📏', { fontFamily: FONT, fontSize: '54px' }).setOrigin(0.5),
      );
      if (display.caption) this.screen.add(addText(this, 480, 258, display.caption, 19, UI.muted));
      return;
    }

    if (display.type === 'numeral') {
      const tile = this.add.graphics();
      tile.fillStyle(COLOR_HEX.yellowSoft, 1);
      tile.fillRoundedRect(408, 158, 144, 112, 22);
      tile.lineStyle(3, COLOR_HEX.blue, 0.35);
      tile.strokeRoundedRect(408, 158, 144, 112, 22);
      this.screen.add(tile);
      this.screen.add(
        this.add
          .text(480, 214, `${display.value}`, {
            fontFamily: FONT,
            fontSize: '64px',
            fontStyle: 'bold',
            color: UI.ink,
          })
          .setOrigin(0.5),
      );
      return;
    }

    if (display.type === 'text') {
      const text = this.add
        .text(480, display.subtext ? 194 : 213, display.text, {
          fontFamily: FONT,
          fontSize: display.text.length > 12 ? '32px' : '52px',
          fontStyle: 'bold',
          color: UI.ink,
          align: 'center',
          wordWrap: { width: 520 },
        })
        .setOrigin(0.5);
      this.screen.add(text);
      if (display.subtext) {
        this.screen.add(addText(this, 480, 250, display.subtext, 22, UI.muted));
      }
      return;
    }

    if (display.type === 'emoji') {
      if (display.image) {
        const size = display.caption ? 84 : 104;
        this.screen.add(
          this.add
            .image(480, display.caption ? 192 : 213, display.image)
            .setDisplaySize(size, size),
        );
      } else {
        this.screen.add(
          this.add
            .text(480, display.caption ? 192 : 213, display.emoji, { fontFamily: FONT, fontSize: '66px' })
            .setOrigin(0.5),
        );
      }
      if (display.caption) {
        this.screen.add(addText(this, 480, 254, display.caption, 22, UI.muted));
      }
      return;
    }

    if (display.type === 'group') {
      const count = display.count;
      if (display.image) {
        const cols = Math.min(5, count);
        const rows = Math.ceil(count / cols);
        const tile = rows === 1 ? (count <= 3 ? 84 : 68) : 54;
        const gapX = 10;
        const gapY = 4;
        const totalHeight = rows * tile + (rows - 1) * gapY;
        const startY = 217 - totalHeight / 2 + tile / 2;
        for (let i = 0; i < count; i += 1) {
          const row = Math.floor(i / cols);
          const col = i % cols;
          const inRow = row === rows - 1 ? count - row * cols : cols;
          const rowWidth = inRow * tile + (inRow - 1) * gapX;
          const x = 480 - rowWidth / 2 + tile / 2 + col * (tile + gapX);
          const y = startY + row * (tile + gapY);
          this.screen.add(this.add.image(x, y, display.image).setDisplaySize(tile, tile));
        }
        return;
      }
      const size = count <= 8 ? 42 : count <= 14 ? 32 : 26;
      const emojis = Array.from({ length: count }, () => display.emoji).join(' ');
      this.screen.add(
        this.add
          .text(480, 213, emojis, {
            fontFamily: FONT,
            fontSize: `${size}px`,
            align: 'center',
            wordWrap: { width: 540, useAdvancedWrap: true },
            lineSpacing: 2,
          })
          .setOrigin(0.5),
      );
      return;
    }

    if (display.type === 'compare') {
      this.screen.add(this.add.text(480, 200, '⚖️', { fontFamily: FONT, fontSize: '54px' }).setOrigin(0.5));
      this.screen.add(addText(this, 480, 252, question.instruction, 20, UI.muted));
      return;
    }

    const color = this.add.graphics();
    color.fillStyle(parseInt(display.color.replace('#', ''), 16), 1);
    color.fillCircle(480, 206, 40);
    color.lineStyle(3, COLOR_HEX.white, 0.9);
    color.strokeCircle(480, 206, 40);
    this.screen.add(color);
    if (display.caption) {
      this.screen.add(addText(this, 480, 262, display.caption, 20, UI.muted));
    }
  }

  private makeShape(
    x: number,
    y: number,
    shape: ShapeId,
    half: number,
    slot = false,
    fillOverride?: number,
    strokeOverride?: number,
  ): Phaser.GameObjects.Graphics {
    const g = this.add.graphics();
    g.fillStyle(slot ? 0xeef4fb : fillOverride ?? SHAPE_COLORS[shape], 1);
    g.lineStyle(3, slot ? COLOR_HEX.blue : strokeOverride ?? 0xffffff, slot ? 0.7 : 0.95);
    if (shape === 'circle') {
      g.fillCircle(x, y, half);
      g.strokeCircle(x, y, half);
      return g;
    }
    if (shape === 'square') {
      g.fillRoundedRect(x - half, y - half, half * 2, half * 2, 5);
      g.strokeRoundedRect(x - half, y - half, half * 2, half * 2, 5);
      return g;
    }
    if (shape === 'rectangle') {
      const height = half * 0.68;
      g.fillRoundedRect(x - half, y - height, half * 2, height * 2, 5);
      g.strokeRoundedRect(x - half, y - height, half * 2, height * 2, 5);
      return g;
    }
    if (shape === 'triangle') {
      g.fillTriangle(x, y - half, x - half, y + half, x + half, y + half);
      g.strokeTriangle(x, y - half, x - half, y + half, x + half, y + half);
      return g;
    }
    const points: Phaser.Math.Vector2[] = [];
    for (let index = 0; index < 10; index += 1) {
      const radius = index % 2 === 0 ? half : half * 0.44;
      const angle = -Math.PI / 2 + (index * Math.PI) / 5;
      points.push(new Phaser.Math.Vector2(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius));
    }
    g.fillPoints(points, true);
    g.strokePoints(points, true);
    return g;
  }

  private renderRoute(display: Extract<Question['display'], { type: 'route' }>): void {
    const { cols, rows, cells, missing } = display;
    const cell = rows >= 4 ? 27 : 32;
    const gap = rows >= 4 ? 5 : 6;
    const gridWidth = cols * cell + (cols - 1) * gap;
    const gridHeight = rows * cell + (rows - 1) * gap;
    const left = 480 - gridWidth / 2;
    const top = 217 - gridHeight / 2;
    const lastIndex = cells.length - 1;

    const legend = (x: number, fill: number, border: number, icon: string, label: string, labelX: number) => {
      const tile = this.add.graphics();
      tile.fillStyle(fill, 1);
      tile.fillRoundedRect(x, 204, 26, 26, 8);
      tile.lineStyle(2, border, 1);
      tile.strokeRoundedRect(x, 204, 26, 26, 8);
      this.screen.add(tile);
      this.screen.add(
        this.add
          .text(x + 13, 217, icon, { fontFamily: FONT, fontSize: '15px' })
          .setOrigin(0.5),
      );
      this.screen.add(
        this.add
          .text(labelX, 217, label, {
            fontFamily: FONT,
            fontSize: '15px',
            fontStyle: 'bold',
            color: UI.muted,
          })
          .setOrigin(0, 0.5),
      );
    };
    legend(232, 0xdff3e3, 0x2a9d59, '🚩', 'Salida', 264);
    legend(648, 0xffe6a3, 0xd99b1a, '⭐', 'Meta', 680);

    const drawDashedBorder = (graphics: Phaser.GameObjects.Graphics, x: number, y: number) => {
      graphics.lineStyle(3, COLOR_HEX.blue, 1);
      const dash = 5;
      const step = 9;
      const margin = 8;
      for (let pos = x + margin; pos < x + cell - margin; pos += step) {
        const end = Math.min(pos + dash, x + cell - margin);
        graphics.lineBetween(pos, y, end, y);
        graphics.lineBetween(pos, y + cell, end, y + cell);
      }
      for (let pos = y + margin; pos < y + cell - margin; pos += step) {
        const end = Math.min(pos + dash, y + cell - margin);
        graphics.lineBetween(x, pos, x, end);
        graphics.lineBetween(x + cell, pos, x + cell, end);
      }
    };

    cells.forEach((step, index) => {
      const x = left + step.x * (cell + gap);
      const y = top + step.y * (cell + gap);
      const isGoal = index === lastIndex;
      const isStart = index === 0;
      const isMissing = index === missing;
      const tile = this.add.graphics();
      const fill = isGoal ? 0xffe6a3 : isMissing ? 0xfff7da : isStart ? 0xdff3e3 : 0xeaf3ff;
      tile.fillStyle(fill, 1);
      tile.fillRoundedRect(x, y, cell, cell, 8);
      if (isMissing) {
        drawDashedBorder(tile, x, y);
      } else {
        const border = isGoal ? 0xd99b1a : isStart ? 0x2a9d59 : 0x8fb8ea;
        tile.lineStyle(2, border, 1);
        tile.strokeRoundedRect(x, y, cell, cell, 8);
      }
      this.screen.add(tile);

      const centerX = x + cell / 2;
      const centerY = y + cell / 2;
      if (isGoal) {
        this.screen.add(
          this.add
            .text(centerX, centerY, '⭐', {
              fontFamily: FONT,
              fontSize: `${Math.round(cell * 0.62)}px`,
            })
            .setOrigin(0.5),
        );
      } else if (isMissing) {
        this.screen.add(
          this.add
            .text(centerX, centerY, '?', {
              fontFamily: FONT,
              fontSize: `${Math.round(cell * 0.62)}px`,
              fontStyle: 'bold',
              color: UI.ink,
            })
            .setOrigin(0.5),
        );
      } else if (step.dir) {
        this.screen.add(
          this.add
            .text(centerX, centerY - 1, ROUTE_GLYPHS[step.dir], {
              fontFamily: ARROW_FONT,
              fontSize: `${Math.round(cell * 0.68)}px`,
              fontStyle: 'bold',
              color: isStart ? '#1c6b43' : UI.ink,
            })
            .setOrigin(0.5),
        );
      }
    });
  }

  private renderRoutine(display: Extract<Question['display'], { type: 'routine' }>): void {
    const { steps, missing } = display;
    const count = Math.max(1, steps.length);
    const target = steps[missing];

    const clockX = 236;
    const clockY = 206;
    const clockStyle = ROUTINE_PERIOD_STYLE[target.period];
    this.screen.add(this.makeClock(clockX, clockY, 42, target.minutes, target.period));
    const badge = this.add.graphics();
    badge.fillStyle(0xffffff, 1);
    badge.fillCircle(clockX + 32, clockY - 32, 12);
    badge.lineStyle(2, clockStyle.border, 1);
    badge.strokeCircle(clockX + 32, clockY - 32, 12);
    this.screen.add(badge);
    this.screen.add(
      this.add
        .text(clockX + 32, clockY - 32, clockStyle.glyph, { fontFamily: FONT, fontSize: '15px' })
        .setOrigin(0.5),
    );
    this.screen.add(
      this.add
        .text(clockX, 270, target.time, {
          fontFamily: FONT,
          fontSize: '17px',
          fontStyle: 'bold',
          color: UI.ink,
        })
        .setOrigin(0.5),
    );
    this.screen.add(
      this.add
        .text(296, clockY, '→', {
          fontFamily: ARROW_FONT,
          fontSize: '28px',
          fontStyle: 'bold',
          color: `#${clockStyle.border.toString(16).padStart(6, '0')}`,
        })
        .setOrigin(0.5),
    );

    const stripLeft = 314;
    const stripWidth = 448;
    const gap = count === 4 ? 8 : 14;
    const slotWidth = count === 4 ? 106 : 140;
    const slotTop = 156;
    const slotHeight = 98;
    const total = slotWidth * count + gap * (count - 1);
    const startX = stripLeft + (stripWidth - total) / 2 + slotWidth / 2;

    steps.forEach((step, index) => {
      const x = startX + index * (slotWidth + gap);
      const style = ROUTINE_PERIOD_STYLE[step.period];
      const isMissing = index === missing;
      const card = this.add.graphics();
      card.fillStyle(style.fill, 1);
      card.fillRoundedRect(x - slotWidth / 2, slotTop, slotWidth, slotHeight, 14);
      if (isMissing) {
        this.drawDashedRect(card, x - slotWidth / 2, slotTop, slotWidth, slotHeight);
      } else {
        card.lineStyle(2.5, style.border, 1);
        card.strokeRoundedRect(x - slotWidth / 2, slotTop, slotWidth, slotHeight, 14);
      }
      this.screen.add(card);

      const pillWidth = count === 4 ? 50 : 58;
      const pillHeight = count === 4 ? 18 : 20;
      const pill = this.add.graphics();
      pill.fillStyle(0xffffff, 0.92);
      pill.fillRoundedRect(x - slotWidth / 2 + 6, slotTop + 5, pillWidth, pillHeight, pillHeight / 2);
      this.screen.add(pill);
      this.screen.add(
        this.add
          .text(x - slotWidth / 2 + 6 + pillWidth / 2, slotTop + 5 + pillHeight / 2, step.time, {
            fontFamily: FONT,
            fontSize: count === 4 ? '11px' : '13px',
            fontStyle: 'bold',
            color: UI.ink,
          })
          .setOrigin(0.5),
      );
      this.screen.add(
        this.add
          .text(
            x + slotWidth / 2 - (count === 4 ? 12 : 15),
            slotTop + (count === 4 ? 14 : 15),
            style.glyph,
            { fontFamily: FONT, fontSize: count === 4 ? '12px' : '15px' },
          )
          .setOrigin(0.5),
      );

      if (isMissing) {
        this.screen.add(
          this.add
            .text(x, slotTop + 54, '?', {
              fontFamily: FONT,
              fontSize: count === 4 ? '34px' : '40px',
              fontStyle: 'bold',
              color: UI.ink,
            })
            .setOrigin(0.5),
        );
        return;
      }
      this.screen.add(
        this.add
          .text(x, slotTop + 48, step.emoji, {
            fontFamily: FONT,
            fontSize: count === 4 ? '26px' : '32px',
          })
          .setOrigin(0.5),
      );
      this.screen.add(
        this.add
          .text(x, slotTop + 79, step.label, {
            fontFamily: FONT,
            fontSize: count === 4 ? '11px' : '13px',
            fontStyle: 'bold',
            color: UI.ink,
            align: 'center',
            wordWrap: { width: slotWidth - 10 },
          })
          .setOrigin(0.5),
      );
    });

    if (display.caption) {
      this.screen.add(addText(this, 480, 274, display.caption, 14, UI.muted));
    }
  }

  private drawDashedRect(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    width: number,
    height: number,
  ): void {
    g.lineStyle(2.5, COLOR_HEX.blue, 0.65);
    const dash = 6;
    const step = 11;
    const inset = 2;
    for (let pos = x + 6; pos < x + width - 6; pos += step) {
      const end = Math.min(pos + dash, x + width - 6);
      g.lineBetween(pos, y + inset, end, y + inset);
      g.lineBetween(pos, y + height - inset, end, y + height - inset);
    }
    for (let pos = y + 6; pos < y + height - 6; pos += step) {
      const end = Math.min(pos + dash, y + height - 6);
      g.lineBetween(x + inset, pos, x + inset, end);
      g.lineBetween(x + width - inset, pos, x + width - inset, end);
    }
  }

  private makeClock(
    x: number,
    y: number,
    radius: number,
    minutes: number,
    period: RoutinePeriod,
  ): Phaser.GameObjects.Graphics {
    const style = ROUTINE_PERIOD_STYLE[period];
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1);
    g.fillCircle(x, y, radius);
    g.lineStyle(6, style.border, 1);
    g.strokeCircle(x, y, radius);
    for (let tick = 0; tick < 12; tick += 1) {
      const angle = (tick * Math.PI) / 6 - Math.PI / 2;
      const outer = radius - 6;
      const inner = outer - (tick % 3 === 0 ? 8 : 4);
      g.lineStyle(tick % 3 === 0 ? 2.5 : 1.5, tick % 3 === 0 ? style.border : 0xa8b8c8, 1);
      g.lineBetween(
        x + Math.cos(angle) * inner,
        y + Math.sin(angle) * inner,
        x + Math.cos(angle) * outer,
        y + Math.sin(angle) * outer,
      );
    }
    const hourAngle = ((minutes / 60) % 12) * (Math.PI / 6) - Math.PI / 2;
    const minuteAngle = (minutes % 60) * (Math.PI / 30) - Math.PI / 2;
    g.lineStyle(4, COLOR_HEX.navy, 1);
    g.lineBetween(
      x,
      y,
      x + Math.cos(hourAngle) * radius * 0.48,
      y + Math.sin(hourAngle) * radius * 0.48,
    );
    g.lineStyle(2.5, COLOR_HEX.blue, 1);
    g.lineBetween(
      x,
      y,
      x + Math.cos(minuteAngle) * radius * 0.72,
      y + Math.sin(minuteAngle) * radius * 0.72,
    );
    g.fillStyle(COLOR_HEX.navy, 1);
    g.fillCircle(x, y, 3.5);
    return g;
  }

  private renderSeesaw(items: MeasureItem[]): void {
    const [left, right] = items;
    if (!left || !right) return;
    const pivotX = 480;
    const pivotY = 220;
    const horizontal = 168;
    const diff = (right.value - left.value) / Math.max(left.value, right.value);
    const tilt = Math.sign(diff) * (8 + Math.abs(diff) * 8);
    const radians = Phaser.Math.DegToRad(tilt);
    const base = this.add.graphics();
    base.fillStyle(0x8d6e63, 1);
    base.fillTriangle(pivotX - 26, 250, pivotX + 26, 250, pivotX, pivotY + 2);
    base.fillStyle(0x6d4c41, 1);
    base.fillRoundedRect(pivotX - 44, 246, 88, 8, 4);
    this.screen.add(base);
    const plank = this.add.graphics();
    plank.fillStyle(0xe0a458, 1);
    plank.fillRoundedRect(-horizontal - 14, -6, (horizontal + 14) * 2, 12, 6);
    plank.lineStyle(2, 0xffffff, 0.65);
    plank.strokeRoundedRect(-horizontal - 14, -6, (horizontal + 14) * 2, 12, 6);
    const plankContainer = this.add.container(pivotX, pivotY, [plank]);
    plankContainer.setAngle(tilt);
    this.screen.add(plankContainer);
    [left, right].forEach((item, index) => {
      const localX = index === 0 ? -horizontal : horizontal;
      const localY = -10;
      const x = pivotX + localX * Math.cos(radians) - localY * Math.sin(radians);
      const y = pivotY + localX * Math.sin(radians) + localY * Math.cos(radians);
      this.screen.add(
        this.add
          .text(x, y, item.emoji ?? '', { fontFamily: FONT, fontSize: '44px' })
          .setOrigin(0.5, 1),
      );
    });
  }

  private makeTower(bars: number, height: number): Phaser.GameObjects.Graphics {
    const g = this.add.graphics();
    const blockHeight = 14;
    const gap = 3;
    const width = 36;
    const bottom = height / 2 - 20;
    for (let index = 0; index < bars; index += 1) {
      const y = bottom - blockHeight - index * (blockHeight + gap);
      g.fillStyle(index % 2 === 0 ? 0x1d6fd1 : 0x8fc1f0, 1);
      g.fillRoundedRect(-width / 2, y, width, blockHeight, 4);
    }
    return g;
  }

  private buildOptions(question: Question): void {
    const count = question.options.length;
    const compare = question.display.type === 'compare';
    const confirm = this.requiresConfirm(question);
    const english = this.mode === 'practice' && this.isEnglishQuestion(question);
    const gap = 16;
    const maxWidth = 880;
    const width = compare ? 340 : Math.min(240, (maxWidth - gap * (count - 1)) / count);
    const height = compare ? 172 : confirm ? 118 : 150;
    const rowY = compare ? 406 : confirm ? 372 : 406;
    const totalWidth = width * count + gap * (count - 1);
    const startX = 480 - totalWidth / 2 + width / 2;
    question.options.forEach((option, index) => {
      const card = this.createOptionCard(
        startX + index * (width + gap),
        rowY,
        width,
        height,
        option,
        question,
      );
      this.optionCards.push(card);
    });

    if (confirm) {
      this.confirmButton = uiButton(this, 480, 482, {
        width: 270,
        height: 48,
        label: english ? 'Confirm' : 'Confirmar',
        iconTexture: 'icon-check-white',
        iconSize: 20,
        fill: COLOR_HEX.green,
        fontSize: 20,
        onClick: () => this.confirmSelection(),
      });
      this.confirmButton.setEnabled(false);
      this.screen.add(this.confirmButton.container);
    }
  }

  private confirmSelection(): void {
    if (this.answered || !this.selectedOptionId) return;
    const optionId = this.selectedOptionId;
    this.confirmButton?.setEnabled(false);
    void this.onAnswer(optionId);
  }

  private createOptionCard(
    x: number,
    y: number,
    width: number,
    height: number,
    option: QuestionOption,
    question: Question,
  ): OptionCard {
    const container = this.add.container(x, y);
    const bg = this.add.graphics();
    const radius = 22;
    const draw = (state: DrawState) => {
      bg.clear();
      bg.fillStyle(COLOR_HEX.navy, 0.14);
      bg.fillRoundedRect(-width / 2, -height / 2 + 5, width, height, radius);
      const fill =
        state === 'correct'
          ? 0xe6f7ec
          : state === 'wrong'
            ? 0xfde9e9
            : state === 'eliminated'
              ? 0xe4e9ee
              : state === 'selected'
                ? 0xeaf3ff
                : COLOR_HEX.white;
      bg.fillStyle(fill, 1);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
      const stroke =
        state === 'correct'
          ? COLOR_HEX.green
          : state === 'wrong'
            ? COLOR_HEX.red
            : state === 'eliminated'
              ? 0xaab7c3
              : state === 'hint'
                ? 0xffc93c
                : state === 'selected'
                  ? COLOR_HEX.blue
                  : 0xd9e4ee;
      bg.lineStyle(state === 'normal' ? 3 : 5, stroke, 1);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
    };
    draw('normal');
    container.add(bg);

    const content = this.buildOptionContent(option, question, width, height);
    content.forEach((child) => container.add(child));

    container.setSize(width, height);
    container.setInteractive(
      new Phaser.Geom.Rectangle(0, 0, width, height),
      Phaser.Geom.Rectangle.Contains,
    );
    if (container.input) container.input.cursor = 'pointer';
    container.on('pointerover', () => {
      if (!this.answered && this.selectedOptionId !== option.id) container.setScale(1.025);
    });
    container.on('pointerout', () => {
      if (this.selectedOptionId !== option.id) container.setScale(1);
    });
    container.on('pointerdown', () => {
      if (this.answered || this.eliminatedOptionId === option.id) return;
      const now = performance.now();
      if (now - this.lastOptionTapAt < 320) return;
      this.lastOptionTapAt = now;
      if (this.requiresConfirm(question)) {
        this.selectedOptionId = option.id;
        audio.playSfx('click');
        container.setScale(1);
        this.optionCards.forEach((card) => {
          if (card.optionId === this.eliminatedOptionId) {
            card.draw('eliminated');
            return;
          }
          card.draw(card.optionId === option.id ? 'selected' : 'normal');
        });
        this.confirmButton?.setEnabled(true);
        return;
      }
      container.setScale(0.97);
      audio.playSfx('click');
      void this.onAnswer(option.id);
    });
    container.on('pointerup', () => {
      if (this.selectedOptionId !== option.id) container.setScale(1);
    });

    this.screen.add(container);
    return { optionId: option.id, container, draw };
  }

  private buildOptionContent(
    option: QuestionOption,
    question: Question,
    width: number,
    height: number,
  ): Phaser.GameObjects.GameObject[] {
    const children: Phaser.GameObjects.GameObject[] = [];

    if (option.basket) {
      // MT-09: canasta con asa, cuerpo trapezoidal y la pieza de muestra adentro.
      const info = option.basket;
      const fill = info.color ? parseInt(info.color.replace('#', ''), 16) : 0xf3e3c3;
      const rim = info.color ? shadeColor(fill, 0.78) : 0xd9a441;
      const top = Math.min(72, width / 2 - 20);
      const bottom = top - 16;
      const handle = this.add.graphics();
      handle.lineStyle(6, rim, 1);
      handle.strokeEllipse(0, -26, top * 1.5, 66);
      children.push(handle);
      const body = this.add.graphics();
      const outline = [
        new Phaser.Math.Vector2(-top, -30),
        new Phaser.Math.Vector2(top, -30),
        new Phaser.Math.Vector2(bottom, 24),
        new Phaser.Math.Vector2(-bottom, 24),
      ];
      body.fillStyle(fill, 1);
      body.fillPoints(outline, true);
      body.lineStyle(3, rim, 1);
      body.strokePoints(outline, true);
      body.fillStyle(rim, 1);
      body.fillRoundedRect(-top - 6, -38, (top + 6) * 2, 14, 7);
      children.push(body);
      if (info.emoji) {
        children.push(
          this.add.text(0, -2, info.emoji, { fontFamily: FONT, fontSize: '30px' }).setOrigin(0.5),
        );
      } else if (info.shape) {
        children.push(this.makeShape(0, -3, info.shape, 15, false, COLOR_HEX.blue));
      }
      children.push(
        this.add
          .text(0, height / 2 - 22, option.label ?? '', {
            fontFamily: FONT,
            fontSize: '18px',
            fontStyle: 'bold',
            color: UI.ink,
            align: 'center',
            wordWrap: { width: width - 16 },
          })
          .setOrigin(0.5),
      );
      return children;
    }

    if (option.dir) {
      children.push(
        this.add
          .text(0, option.sublabel ? -14 : 0, ROUTE_GLYPHS[option.dir], {
            fontFamily: ARROW_FONT,
            fontSize: '68px',
            fontStyle: 'bold',
            color: UI.ink,
          })
          .setOrigin(0.5),
      );
      if (option.sublabel) {
        children.push(
          this.add
            .text(0, height / 2 - 24, option.sublabel, {
              fontFamily: FONT,
              fontSize: '18px',
              fontStyle: 'bold',
              color: UI.ink,
            })
            .setOrigin(0.5),
        );
      }
      return children;
    }

    if (question.display.type === 'compare') {
      const side = option.id === 'left' ? question.display.left : question.display.right;
      if (!side) return children;
      const emojis = Array.from({ length: side.count }, () => side.emoji).join(' ');
      children.push(
        this.add
          .text(0, -12, emojis, {
            fontFamily: FONT,
            fontSize: '26px',
            align: 'center',
            wordWrap: { width: width - 30, useAdvancedWrap: true },
            lineSpacing: 2,
          })
          .setOrigin(0.5),
      );
      children.push(
        this.add
          .text(0, height / 2 - 26, option.label ?? '', {
            fontFamily: FONT,
            fontSize: '18px',
            fontStyle: 'bold',
            color: UI.ink,
          })
          .setOrigin(0.5),
      );
      return children;
    }

    if (option.fill !== undefined) {
      const color = parseInt((option.color ?? '#1d6fd1').replace('#', ''), 16);
      const top = -46;
      const bodyHeight = 64;
      const glass = this.add.graphics();
      glass.fillStyle(0xf4f9ff, 1);
      glass.fillRoundedRect(-20, top, 40, bodyHeight, 8);
      const innerHeight = bodyHeight - 10;
      const waterHeight = Math.max(5, Math.round((option.fill / 100) * innerHeight));
      glass.fillStyle(0x58b7e8, 1);
      glass.fillRoundedRect(-16, top + bodyHeight - 5 - waterHeight, 32, waterHeight, 6);
      glass.lineStyle(4, color, 1);
      glass.strokeRoundedRect(-20, top, 40, bodyHeight, 8);
      children.push(glass);
      children.push(
        this.add
          .text(0, height / 2 - 26, option.label ?? '', {
            fontFamily: FONT,
            fontSize: '17px',
            fontStyle: 'bold',
            color: UI.ink,
            align: 'center',
            wordWrap: { width: width - 20 },
          })
          .setOrigin(0.5),
      );
      return children;
    }

    if (option.size !== undefined && option.emoji) {
      const fontSize = Math.round(24 + option.size * 9);
      children.push(
        this.add
          .text(0, option.label ? -14 : 0, option.emoji, {
            fontFamily: FONT,
            fontSize: `${fontSize}px`,
          })
          .setOrigin(0.5),
      );
      if (option.label) {
        children.push(
          this.add
            .text(0, height / 2 - 26, option.label, {
              fontFamily: FONT,
              fontSize: '17px',
              fontStyle: 'bold',
              color: UI.ink,
              align: 'center',
              wordWrap: { width: width - 20 },
            })
            .setOrigin(0.5),
        );
      }
      return children;
    }

    if (option.shape) {
      children.push(this.makeShape(0, option.label ? -14 : 0, option.shape, 28));
      if (option.label) {
        children.push(
          this.add
            .text(0, height / 2 - 26, option.label, {
              fontFamily: FONT,
              fontSize: '17px',
              fontStyle: 'bold',
              color: UI.ink,
            })
            .setOrigin(0.5),
        );
      }
      return children;
    }

    if (option.bars !== undefined) {
      children.push(this.makeTower(option.bars, height));
      return children;
    }

    if (option.color) {
      const color = this.add.graphics();
      color.fillStyle(parseInt(option.color.replace('#', ''), 16), 1);
      color.fillCircle(0, -12, 32);
      color.lineStyle(3, COLOR_HEX.white, 0.9);
      color.strokeCircle(0, -12, 32);
      children.push(color);
      children.push(
        this.add
          .text(0, height / 2 - 26, option.label ?? '', {
            fontFamily: FONT,
            fontSize: '18px',
            fontStyle: 'bold',
            color: UI.ink,
          })
          .setOrigin(0.5),
      );
      return children;
    }

    if (option.image) {
      const image = this.add.image(0, option.label ? -14 : 0, option.image);
      const maxWidth = width - 22;
      const maxHeight = height - (option.label ? 62 : 20);
      image.setScale(Math.min(maxWidth / image.width, maxHeight / image.height));
      children.push(image);
      if (option.label) {
        children.push(
          this.add
            .text(0, height / 2 - 24, option.label, {
              fontFamily: FONT,
              fontSize: '14px',
              fontStyle: 'bold',
              color: UI.ink,
              align: 'center',
              wordWrap: { width: width - 18 },
            })
            .setOrigin(0.5),
        );
      }
      return children;
    }

    if (option.emoji && option.count !== undefined) {
      const emojis = Array.from({ length: option.count }, () => option.emoji).join(' ');
      const market = question.display.type === 'market';
      const size = market ? (option.count <= 4 ? 30 : option.count <= 7 ? 24 : 20) : 19;
      children.push(
        this.add
          .text(0, option.label ? -14 : 0, emojis, {
            fontFamily: FONT,
            fontSize: `${size}px`,
            align: 'center',
            wordWrap: { width: width - 24, useAdvancedWrap: true },
            lineSpacing: 1,
          })
          .setOrigin(0.5),
      );
      children.push(
        this.add
          .text(0, height / 2 - 24, option.label ?? '', {
            fontFamily: FONT,
            fontSize: '20px',
            fontStyle: 'bold',
            color: UI.ink,
          })
          .setOrigin(0.5),
      );
      return children;
    }

    if (option.emoji) {
      children.push(
        this.add.text(0, option.label ? -8 : 0, option.emoji, { fontFamily: FONT, fontSize: '54px' }).setOrigin(0.5),
      );
      if (option.label) {
        children.push(
          this.add
            .text(0, height / 2 - 26, option.label, {
              fontFamily: FONT,
              fontSize: '17px',
              fontStyle: 'bold',
              color: UI.ink,
              align: 'center',
              wordWrap: { width: width - 20 },
            })
            .setOrigin(0.5),
        );
      }
      return children;
    }

    const label = option.label ?? '';
    const fontSize = label.length <= 2 ? 48 : label.length <= 8 ? 32 : 26;
    children.push(
      this.add
        .text(0, option.sublabel ? -10 : 0, label, {
          fontFamily: FONT,
          fontSize: `${fontSize}px`,
          fontStyle: 'bold',
          color: UI.ink,
          align: 'center',
          wordWrap: { width: width - 24 },
        })
        .setOrigin(0.5),
    );
    if (option.sublabel) {
      children.push(
        this.add
          .text(0, height / 2 - 28, option.sublabel, {
            fontFamily: FONT,
            fontSize: '18px',
            fontStyle: 'bold',
            color: UI.muted,
          })
          .setOrigin(0.5),
      );
    }
    return children;
  }

  private isEnglishQuestion(question: Question): boolean {
    return this.areaFor(question) === 'ingles';
  }

  private requiresConfirm(question: Question): boolean {
    // MT-02: la tarjeta de número se responde con un solo toque, como el mercado.
    if (question.display.type === 'numeral') return false;
    return CONFIRM_KINDS.includes(question.kind);
  }

  private speakQuestion(): void {
    const question = this.questions[this.index];
    if (!question) return;
    const english = this.isEnglishQuestion(question);
    const text = english
      ? question.speechEn ?? question.instruction
      : question.speechEs ?? question.instruction;
    const lang = english ? 'en-US' : 'es-MX';
    const instructionAudio = instructionAudioFor(question);
    if (this.introAudioPending) {
      this.introAudioPending = false;
      audio.speakAfterAsset(instructionAudio, text, lang);
      return;
    }
    audio.speakWithFallback(text, instructionAudio, lang);
  }

  private speakQuestionEs(): void {
    const question = this.questions[this.index];
    if (!question) return;
    audio.speak(question.speechEs ?? question.instruction, 'es-MX');
  }

  private useHint(): void {
    if (this.answered || this.hintUsed) return;
    this.hintUsed = true;
    this.hintsUsed = 1;
    const question = this.questions[this.index];
    if (!question) return;
    const english = this.mode === 'practice' && this.isEnglishQuestion(question);
    this.hintButton?.setLabel(english ? 'Hint used' : 'Pista usada');
    this.hintButton?.setEnabled(false);
    const wrongCards = this.optionCards.filter(
      (entry) => entry.optionId !== question.correctOptionId && entry.optionId !== this.eliminatedOptionId,
    );
    const victim = wrongCards[Math.floor(Math.random() * wrongCards.length)];
    if (victim) {
      this.eliminatedOptionId = victim.optionId;
      victim.draw('eliminated');
      victim.container.setAlpha(0.35);
      victim.container.disableInteractive();
      if (this.selectedOptionId === victim.optionId) {
        this.selectedOptionId = null;
        this.confirmButton?.setEnabled(false);
      }
    }
    audio.playSfx('star');
    this.speakQuestion();
  }

  private async onAnswer(optionId: string): Promise<void> {
    if (this.answered) return;
    this.answered = true;
    this.hintButton?.setEnabled(false);
    const question = this.questions[this.index];
    if (!question) return;
    const correct = optionId === question.correctOptionId;
    const duration = performance.now() - this.questionShownAt;
    this.hintsTotal += this.hintsUsed;

    this.optionCards.forEach((card) => {
      if (card.optionId === optionId) {
        card.draw(correct ? 'correct' : 'wrong');
      } else if (card.optionId === question.correctOptionId) {
        card.draw('correct');
      }
    });

    const english = this.mode === 'practice' && this.isEnglishQuestion(question);
    if (correct) {
      this.correctTotal += 1;
      audio.playSfx('correct');
      this.floatStars(this.optionCards.find((card) => card.optionId === optionId)?.container.x ?? 480, 330);
      this.showFeedback(
        english ? 'Great job!' : '¡Muy bien!',
        COLOR_HEX.green,
      );
      audio.speakAsset(
        english ? FEEDBACK_AUDIO.correctEn : FEEDBACK_AUDIO.correctEs,
        english ? 'Great job!' : '¡Muy bien!',
        english ? 'en-US' : 'es-MX',
      );
    } else {
      audio.playSfx('wrong');
      this.showFeedback(
        english ? 'Almost! The correct answer is in green.' : '¡Casi! La respuesta correcta está en verde.',
        0xd88a2e,
      );
      audio.speakAsset(
        english ? FEEDBACK_AUDIO.almostEn : FEEDBACK_AUDIO.almostEs,
        english
          ? 'Almost! Let us look at the correct answer.'
          : '¡Casi! Vamos a ver la respuesta correcta.',
        english ? 'en-US' : 'es-MX',
      );
    }

    const area = this.areaFor(question);
    const activityId =
      this.mode === 'practice'
        ? this.activity?.id ?? 'practica'
        : ACTIVITIES.find((entry) => entry.kind === question.kind)?.id ?? 'evaluacion';

    try {
      const result = await recordAttempt({
        playerId: this.playerId,
        activityId,
        questionKind: question.kind,
        area,
        skillIds: question.skillIds,
        difficulty: question.difficulty,
        correct,
        hintsUsed: this.hintsUsed,
        durationMs: duration,
        isEvaluation: this.mode === 'evaluation',
      });
      this.starsTotal += result.stars;
      this.refreshStarsPill();
    } catch (error) {
      console.warn('No se pudo guardar el intento.', error);
    }

    const delay = correct ? 1150 : 1900;
    this.time.delayedCall(delay, () => {
      this.index += 1;
      if (this.index >= this.questions.length) {
        void this.finishSession();
      } else {
        this.renderQuestion();
      }
    });
  }

  private showFeedback(message: string, color: number): void {
    const hex = `#${color.toString(16).padStart(6, '0')}`;
    this.screen.add(
      addText(this, 480, 310, message, 16, hex, { bold: false }).setDepth(40),
    );
  }

  private floatStars(x: number, y: number): void {
    for (let i = 0; i < 3; i += 1) {
      const star = this.add
        .image(x + (i - 1) * 22, y, 'icon-star')
        .setScale(1.4)
        .setDepth(60);
      this.tweens.add({
        targets: star,
        y: y - 60 - i * 12,
        alpha: 0,
        duration: motionDuration(MOTION.duration.float),
        delay: motionDuration(i * 80),
        ease: MOTION.ease.out,
        onComplete: () => star.destroy(),
      });
    }
    const text = this.add
      .text(x, y - 16, '+2', {
        fontFamily: FONT,
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#e0a51d',
      })
      .setOrigin(0.5)
      .setDepth(60);
    this.tweens.add({
      targets: text,
      y: y - 70,
      alpha: 0,
      duration: motionDuration(MOTION.duration.pulse),
      ease: MOTION.ease.out,
      onComplete: () => text.destroy(),
    });
  }

  private refreshStarsPill(): void {
    this.starsPill?.setLabel(String(this.starsTotal));
  }

  update(_time: number, delta: number): void {
    this.playAccum += delta / 1000;
    if (this.playAccum >= 20) {
      void addPlaytime(this.playerId, this.playAccum);
      this.playAccum = 0;
    }
  }

  private async finishSession(): Promise<void> {
    if (this.sessionFinished) return;
    this.sessionFinished = true;
    this.clearScreen();
    this.drawBackground(null);

    try {
      if (this.mode === 'evaluation') {
        await markEvaluationCompleted(this.playerId);
        this.pendingMissions = [];
      } else if (this.activity) {
        const activity = this.activity;
        const result = await completeActivityForMissions(this.playerId, activity.area, MISSIONS);
        this.pendingMissions = result.completed
          .map((id) => MISSION_BY_ID[id])
          .filter((mission): mission is MissionDefinition => Boolean(mission));
        try {
          await recordMinigameSession({
            playerId: this.playerId,
            gameId: `mg-${activity.id}`,
            area: activity.area,
            rounds: this.questions.length,
            correct: this.correctTotal,
            hints: this.hintsTotal,
            stars: this.starsTotal,
            durationMs: Date.now() - this.sessionStartedAt,
          });
        } catch (error) {
          console.warn('No se pudo registrar la sesión del minijuego.', error);
        }
      }
      const fresh = await getProfile(this.playerId);
      if (fresh) setCurrentProfile(fresh);
    } catch (error) {
      console.warn('No se pudo guardar el progreso final.', error);
    }

    this.renderResults();
  }

  private renderResults(): void {
    const evaluation = this.mode === 'evaluation';
    const english = !evaluation && this.activity?.area === 'ingles';
    this.drawBackground(evaluation ? null : this.activity?.area ?? null);

    this.screen.add(
      addText(
        this,
        480,
        92,
        evaluation ? '¡Ya te conozco un poco mejor!' : english ? 'Great job!' : '¡Buen trabajo!',
        36,
        UI.ink,
        { wrap: 820 },
      ),
    );
    this.screen.add(
      addText(
        this,
        480,
        132,
        evaluation
          ? 'Gracias por jugar conmigo. Ahora exploremos la escuela.'
          : english
            ? 'Every try helps you learn.'
            : 'Cada intento te ayuda a aprender.',
        18,
        UI.muted,
      ),
    );

    this.screen.add(
      this.add.text(480, 206, evaluation ? '🎉' : '🌟', { fontFamily: FONT, fontSize: '76px' }).setOrigin(0.5),
    );

    const starsPanel = addPanel(this, 340, 256, 280, 64, {
      fill: UI_HEX.cream,
      radius: 32,
      stroke: COLOR_HEX.yellow,
    });
    this.screen.add(starsPanel);
    const starsText = this.add
      .text(0, 1, `${this.starsTotal} ${english ? 'stars' : 'estrellas'}`, {
        fontFamily: FONT,
        fontSize: '26px',
        fontStyle: 'bold',
        color: COLOR.yellowDeep,
      })
      .setOrigin(0, 0.5);
    const starIcon = this.add.image(0, 0, 'icon-star').setDisplaySize(26, 26);
    const rowWidth = starIcon.displayWidth + 8 + starsText.width;
    starIcon.setX(-rowWidth / 2 + starIcon.displayWidth / 2);
    starsText.setX(-rowWidth / 2 + starIcon.displayWidth + 8);
    this.screen.add(this.add.container(480, 288, [starIcon, starsText]));

    if (!evaluation && this.pendingMissions.length > 0) {
      const panel = addPanel(this, 240, 338, 480, 74, {
        fill: COLOR_HEX.white,
        radius: 20,
        stroke: COLOR_HEX.green,
      });
      this.screen.add(panel);
      const missionText = `¡Misión completada! ${this.pendingMissions.map((mission) => mission.name).join(' · ')}`;
      const missionLabel = this.add
        .text(0, 1, missionText, {
          fontFamily: FONT,
          fontSize: '17px',
          fontStyle: 'bold',
          color: COLOR.greenDark,
          align: 'center',
          wordWrap: { width: 420 },
        })
        .setOrigin(0, 0.5);
      fitTextHeight(missionLabel, 54, 12);
      const missionIcon = this.add
        .image(0, 1, iconTextureKey(this.pendingMissions[0].icon))
        .setDisplaySize(24, 24);
      const missionWidth = missionIcon.displayWidth + 8 + missionLabel.width;
      missionIcon.setX(480 - missionWidth / 2 + missionIcon.displayWidth / 2);
      missionLabel.setX(480 - missionWidth / 2 + missionIcon.displayWidth + 8);
      this.screen.add(this.add.container(480, 374, [missionIcon, missionLabel]));
    } else if (!evaluation) {
      this.screen.add(
        addText(
          this,
          480,
          370,
          english ? 'Keep practicing to complete more missions.' : 'Sigue practicando para completar más misiones.',
          16,
          UI.muted,
        ),
      );
    }

    const primary = uiButton(this, 480, 446, {
      width: 320,
      height: 58,
      label: evaluation ? 'Ir a la escuela' : english ? 'Keep exploring' : 'Seguir explorando',
      iconTexture: evaluation ? 'icon-school-white' : 'icon-play-white',
      iconSize: 20,
      fill: COLOR_HEX.blue,
      fontSize: 22,
      onClick: () => this.exitToWorld(),
    });
    this.screen.add(primary.container);

    if (!evaluation) {
      const again = uiButton(this, 480, 508, {
        width: 240,
        height: 42,
        label: english ? 'Another activity' : 'Otra actividad',
        iconTexture: 'icon-repeat',
        iconSize: 18,
        fill: COLOR_HEX.white,
        textColor: UI.ink,
        fontSize: 16,
        onClick: () => this.renderPicker(),
      });
      this.screen.add(again.container);
    }

    audio.playSfx('celebrate');
    if (evaluation) {
      this.time.delayedCall(500, () =>
        audio.speakWithFallback(
          '¡Muy bien! Ya te conozco un poco mejor. Ahora exploremos juntos la escuela.',
          ['reaccion-evaluacion-fin', FEEDBACK_AUDIO.complete],
          'es-MX',
        ),
      );
    } else {
      this.time.delayedCall(500, () =>
        audio.speakAsset(
          FEEDBACK_AUDIO.complete,
          english ? 'Great job! Every try helps you learn.' : '¡Buen trabajo! Cada intento te ayuda a aprender.',
          english ? 'en-US' : 'es-MX',
        ),
      );
    }
  }

  private areaFor(question: Question): Area {
    const skillId = question.skillIds[0] ?? '';
    if (skillId.startsWith('lec')) return 'lectura';
    if (skillId.startsWith('mat')) return 'matematicas';
    return 'ingles';
  }

  private exitToWorld(): void {
    audio.cancelVoice();
    if (this.fromWorld) {
      this.scene.resume('World');
      this.scene.stop();
      return;
    }
    const zone = this.returnZone ?? 'exterior';
    const spawn = this.returnSpawn ?? MAPS[zone].spawn;
    this.scene.start('World', { zone, spawn });
  }
}
