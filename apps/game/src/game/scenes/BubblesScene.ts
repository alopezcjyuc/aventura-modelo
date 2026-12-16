import Phaser from 'phaser';
import { COLOR, COLOR_HEX, MOTION } from '@aventura/design-tokens';
import { addPlaytime, recordMinigameSession } from '@aventura/data-store';
import { MAPS } from '@aventura/game-data';
import type { ZoneId } from '@aventura/game-data';
import { audio } from '../audio';
import { FADE, motionDuration, shouldAnimate } from '../motion';
import { requireProfile } from '../state';
import { addText, FONT, uiButton, uiPill, UI, UI_HEX } from '../ui';

interface BubblesSceneData {
  fromWorld?: boolean;
  returnZone?: ZoneId;
  returnSpawn?: { x: number; y: number };
  gameId?: string;
}

interface Bubble {
  container: Phaser.GameObjects.Container;
  radius: number;
  color: number;
  baseX: number;
  phase: number;
  wobble: number;
  wobbleSpeed: number;
  vy: number;
  popped: boolean;
}

const TITLE = 'Burbujas mágicas';
const PROMPT = 'Toca las burbujas para reventarlas.';
const MAX_BUBBLES = 9;
const SPAWN_INTERVAL_MS = 650;
const BUBBLE_COLORS = [0x7fd6f7, 0x9fe3c9, 0xf7b8d8, 0xffe08a, 0xc9b6f5, 0xa8e6ff];

export class BubblesScene extends Phaser.Scene {
  private fromWorld = false;
  private returnZone: BubblesSceneData['returnZone'] = 'patio';
  private returnSpawn: { x: number; y: number } = { x: 20.2, y: 14.8 };
  private minigameId = 'mg-pt-burbujas';

  private playerId = '';
  private created = false;
  private exiting = false;
  private sessionSaved = false;
  private sessionStartedAt = 0;
  private playAccum = 0;
  private spawnAccum = 0;
  private poppedCount = 0;
  private bubbles: Bubble[] = [];
  private counterPill!: ReturnType<typeof uiPill>;

  constructor() {
    super('Bubbles');
  }

  init(data: BubblesSceneData): void {
    this.fromWorld = data.fromWorld ?? false;
    this.returnZone = data.returnZone ?? 'patio';
    this.returnSpawn = data.returnSpawn ?? { x: 20.2, y: 14.8 };
    this.minigameId = `mg-${data.gameId ?? 'pt-burbujas'}`;
    this.created = false;
    this.exiting = false;
    this.sessionSaved = false;
    this.sessionStartedAt = 0;
    this.playAccum = 0;
    this.spawnAccum = 0;
    this.poppedCount = 0;
    this.bubbles = [];
  }

  create(): void {
    try {
      this.playerId = requireProfile().id;
    } catch {
      this.scene.start('Title');
      return;
    }

    this.sessionStartedAt = Date.now();
    this.cameras.main.fadeIn(motionDuration(MOTION.duration.enter), FADE.r, FADE.g, FADE.b);
    this.drawPatio();
    this.buildHud();
    this.spawnInitialBubbles();

    this.input.keyboard?.on('keydown-SPACE', () => this.spawnBurst());

    this.events.once('shutdown', () => {
      this.flushPlaytime();
      audio.cancelVoice();
      if (!this.sessionSaved) void this.persistSession();
    });

    this.created = true;
    this.speakPrompt();
  }

  private drawPatio(): void {
    const sky = this.add.graphics().setDepth(0);
    sky.fillStyle(0x8fc97a, 1);
    sky.fillRect(0, 0, 960, 540);
    const bands = [0x8ed0ff, 0x9fd8ff, 0xb2e1ff, 0xc8ebff, 0xdff3ff];
    bands.forEach((color, index) => {
      sky.fillStyle(color, 1);
      sky.fillRect(0, index * 67, 960, 69);
    });
    sky.fillStyle(0xffe08a, 0.3);
    sky.fillCircle(138, 158, 64);
    sky.fillStyle(COLOR_HEX.yellow, 1);
    sky.fillCircle(138, 158, 38);

    sky.fillStyle(0x8fc97a, 1);
    sky.fillRect(0, 332, 960, 208);
    sky.fillStyle(0x7bb767, 1);
    sky.fillRect(0, 472, 960, 68);
    for (let i = 0; i < 13; i += 1) {
      sky.fillStyle(i % 2 === 0 ? 0x3d995c : 0x54b274, 1);
      sky.fillCircle(20 + i * 78, 336, 26);
    }
    const flowerColors = [0xffffff, 0xffe08a, 0xf7b8d8];
    for (let i = 0; i < 30; i += 1) {
      sky.fillStyle(flowerColors[i % 3], 0.85);
      sky.fillCircle(24 + ((i * 149) % 912), 386 + ((i * 97) % 126), 4);
    }

    const cloudA = this.add.graphics().setDepth(1);
    cloudA.fillStyle(COLOR_HEX.white, 0.9);
    cloudA.fillCircle(250, 150, 24);
    cloudA.fillCircle(284, 140, 32);
    cloudA.fillCircle(320, 152, 22);
    cloudA.fillRoundedRect(228, 148, 114, 24, 12);

    const cloudB = this.add.graphics().setDepth(1);
    cloudB.fillStyle(COLOR_HEX.white, 0.78);
    cloudB.fillCircle(690, 196, 18);
    cloudB.fillCircle(718, 188, 26);
    cloudB.fillCircle(750, 198, 18);
    cloudB.fillRoundedRect(672, 194, 96, 22, 11);

    if (shouldAnimate()) {
      this.tweens.add({
        targets: cloudA,
        x: 34,
        duration: MOTION.duration.ambient,
        yoyo: true,
        repeat: -1,
        ease: MOTION.ease.standard,
      });
      this.tweens.add({
        targets: cloudB,
        x: -28,
        duration: MOTION.duration.ambient * 1.25,
        yoyo: true,
        repeat: -1,
        ease: MOTION.ease.standard,
      });
    }
  }

  private buildHud(): void {
    uiButton(this, 78, 40, {
      width: 124,
      height: 44,
      label: 'Salir',
      iconTexture: 'icon-close',
      iconSize: 16,
      fill: COLOR_HEX.white,
      textColor: UI.ink,
      fontSize: 17,
      onClick: () => void this.exitToWorld(),
    }).container.setDepth(8000);

    this.counterPill = uiPill(this, 196, 40, {
      width: 100,
      height: 36,
      label: '0',
      iconTexture: 'icon-bubble',
      iconSize: 20,
      fill: COLOR_HEX.white,
      alpha: 0.95,
      textColor: UI.ink,
      fontSize: 17,
      stroke: undefined,
    });
    this.counterPill.container.setDepth(8001);

    uiButton(this, 866, 40, {
      width: 140,
      height: 44,
      label: 'Escuchar',
      iconTexture: 'icon-sound',
      iconSize: 18,
      fill: COLOR_HEX.white,
      textColor: UI.ink,
      fontSize: 16,
      onClick: () => this.speakPrompt(),
    }).container.setDepth(8000);

    this.add
      .text(480, 40, TITLE, {
        fontFamily: FONT,
        fontSize: '28px',
        fontStyle: 'bold',
        color: COLOR.inkDeep,
        stroke: COLOR.cream,
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(8000);

    uiPill(this, 480, 88, {
      width: 420,
      height: 36,
      label: PROMPT,
      fill: COLOR_HEX.cream,
      alpha: 0.94,
      textColor: UI.ink,
      fontSize: 17,
    }).container.setDepth(8000);

    uiButton(this, 826, 492, {
      width: 208,
      height: 48,
      label: 'Más burbujas',
      fill: COLOR_HEX.blue,
      textColor: UI.white,
      fontSize: 18,
      onClick: () => this.spawnBurst(),
    }).container.setDepth(8000);
  }

  private speakPrompt(): void {
    audio.speakWithFallback(PROMPT, null, 'es-MX');
  }

  private spawnInitialBubbles(): void {
    [438, 306, 476, 208].forEach((y) => this.spawnBubble(y, Phaser.Math.Between(170, 790)));
  }

  private spawnBurst(): void {
    if (this.exiting || !this.created) return;
    audio.playSfx('open');
    [486, 396, 312].forEach((y) => this.spawnBubble(y));
  }

  private spawnBubble(y?: number, fixedX?: number): Bubble {
    const radius = Phaser.Math.Between(26, 42);
    const color = Phaser.Utils.Array.GetRandom(BUBBLE_COLORS);
    const x = fixedX ?? Phaser.Math.Between(96, 864);
    const startY = y ?? 560 + radius + Phaser.Math.Between(0, 50);

    const g = this.add.graphics();
    g.fillStyle(color, 0.34);
    g.fillCircle(0, 0, radius);
    g.lineStyle(3.5, COLOR_HEX.white, 0.95);
    g.strokeCircle(0, 0, radius);
    g.lineStyle(2, COLOR_HEX.white, 0.32);
    g.strokeCircle(0, 0, radius * 0.78);
    g.fillStyle(COLOR_HEX.white, 0.58);
    g.fillEllipse(-radius * 0.36, -radius * 0.38, radius * 0.44, radius * 0.28);
    g.fillStyle(COLOR_HEX.white, 0.78);
    g.fillCircle(-radius * 0.54, -radius * 0.1, Math.max(2, radius * 0.08));

    const container = this.add.container(x, startY, [g]).setDepth(2000);
    container.setSize(radius * 2, radius * 2);
    container.setInteractive(
      new Phaser.Geom.Circle(radius, radius, radius),
      Phaser.Geom.Circle.Contains,
    );
    if (container.input) container.input.cursor = 'pointer';

    const bubble: Bubble = {
      container,
      radius,
      color,
      baseX: x,
      phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      wobble: Phaser.Math.FloatBetween(14, 30),
      wobbleSpeed: Phaser.Math.FloatBetween(0.8, 1.6),
      vy: -Phaser.Math.FloatBetween(30, 56),
      popped: false,
    };
    container.on('pointerdown', () => this.popBubble(bubble));
    this.bubbles.push(bubble);
    return bubble;
  }

  private popBubble(bubble: Bubble): void {
    if (bubble.popped || this.exiting) return;
    bubble.popped = true;
    const index = this.bubbles.indexOf(bubble);
    if (index >= 0) this.bubbles.splice(index, 1);

    this.poppedCount += 1;
    this.counterPill.setLabel(String(this.poppedCount));
    audio.playSfx('pop');
    if (this.poppedCount % 5 === 0) audio.playSfx('star');

    const { x, y } = bubble.container;
    const r = bubble.radius;
    const burst = this.add.graphics({ x, y }).setDepth(6000);
    burst.lineStyle(4, bubble.color, 0.95);
    burst.strokeCircle(0, 0, r * 0.55);
    burst.fillStyle(bubble.color, 0.85);
    for (let i = 0; i < 7; i += 1) {
      const angle = (Math.PI * 2 * i) / 7 + Phaser.Math.FloatBetween(0, 0.4);
      const distance = r * Phaser.Math.FloatBetween(0.95, 1.3);
      burst.fillCircle(Math.cos(angle) * distance, Math.sin(angle) * distance, Phaser.Math.FloatBetween(3.5, 6));
    }

    if (shouldAnimate()) {
      this.tweens.add({
        targets: burst,
        scale: 1.45,
        alpha: 0,
        duration: MOTION.duration.feedback,
        ease: MOTION.ease.out,
        onComplete: () => burst.destroy(),
      });
      this.tweens.add({
        targets: bubble.container,
        scale: 1.3,
        alpha: 0,
        duration: MOTION.duration.fast,
        ease: MOTION.ease.out,
        onComplete: () => bubble.container.destroy(),
      });
    } else {
      burst.destroy();
      bubble.container.destroy();
    }
  }

  update(time: number, delta: number): void {
    if (!this.created || this.exiting) return;
    const dt = Math.min(delta, 50) / 1000;
    const t = time / 1000;

    this.playAccum += delta / 1000;
    if (this.playAccum >= 20) {
      void addPlaytime(this.playerId, this.playAccum);
      this.playAccum = 0;
    }

    this.spawnAccum += delta;
    if (this.spawnAccum >= SPAWN_INTERVAL_MS) {
      this.spawnAccum = 0;
      if (this.bubbles.length < MAX_BUBBLES) this.spawnBubble();
    }

    for (let i = this.bubbles.length - 1; i >= 0; i -= 1) {
      const bubble = this.bubbles[i];
      bubble.container.y += bubble.vy * dt;
      bubble.container.x = bubble.baseX + Math.sin(t * bubble.wobbleSpeed + bubble.phase) * bubble.wobble;
      if (shouldAnimate()) {
        bubble.container.setScale(1 + Math.sin(t * 2.4 + bubble.phase) * 0.03);
      }
      if (bubble.container.y < -bubble.radius - 16) {
        bubble.popped = true;
        bubble.container.destroy();
        this.bubbles.splice(i, 1);
      }
    }
  }

  private flushPlaytime(): void {
    if (!this.playerId || this.playAccum <= 0) return;
    void addPlaytime(this.playerId, this.playAccum);
    this.playAccum = 0;
  }

  private persistSession(): Promise<void> {
    if (this.sessionSaved || !this.playerId) return Promise.resolve();
    this.sessionSaved = true;
    return recordMinigameSession({
      playerId: this.playerId,
      gameId: this.minigameId,
      area: 'recreacion',
      rounds: Math.max(1, this.poppedCount),
      correct: this.poppedCount,
      hints: 0,
      stars: 0,
      durationMs: Math.max(0, Date.now() - this.sessionStartedAt),
    })
      .then(() => undefined)
      .catch((error) => {
        console.warn('No se pudo registrar la sesión del minijuego.', error);
      });
  }

  private async exitToWorld(): Promise<void> {
    if (this.exiting) return;
    this.exiting = true;
    audio.cancelVoice();
    this.flushPlaytime();
    await this.persistSession();
    if (this.fromWorld) {
      this.scene.resume('World');
      this.scene.stop();
      return;
    }
    const zone = this.returnZone ?? 'patio';
    const spawn = this.returnSpawn ?? MAPS[zone].spawn;
    this.scene.start('World', { zone, spawn });
  }
}
