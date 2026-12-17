import Phaser from 'phaser';
import { COLOR, COLOR_HEX, MOTION } from '@aventura/design-tokens';
import { addPlaytime, recordMinigameSession } from '@aventura/data-store';
import { MAPS } from '@aventura/game-data';
import type { ZoneId } from '@aventura/game-data';
import { audio } from '../audio';
import { FADE, motionDuration, shouldAnimate } from '../motion';
import { requireProfile } from '../state';
import { addPanel, addText, FONT, uiButton, uiPill, UI, UI_HEX } from '../ui';

interface TorreSceneData {
  fromWorld?: boolean;
  returnZone?: ZoneId;
  returnSpawn?: { x: number; y: number };
  gameId?: string;
}

type Motif = 'star' | 'circle' | 'triangle' | 'square';

interface BlockSpec {
  width: number;
  color: number;
  accent: number;
  motif: Motif;
}

const TITLE = 'La torre más alta';
const PROMPT = 'Toca para colocar un bloque.';
const VIEW_W = 960;
const VIEW_H = 540;
const TOTAL_BLOCKS = 8;
const CENTER_X = 480;
const STACK_BASE_Y = 468;
const BLOCK_H = 32;
const HOVER_Y = 174;
const SWAY_AMPLITUDE = 112;
const SWAY_SPEED = 2.1;
const MAX_OFFSET = 14;

const BLOCK_SPECS: BlockSpec[] = [
  { width: 110, color: 0x9fd8ff, accent: 0x15579f, motif: 'star' },
  { width: 96, color: 0xffd15c, accent: 0x7a520e, motif: 'circle' },
  { width: 106, color: 0xf7b8d8, accent: 0x9b3f6b, motif: 'triangle' },
  { width: 94, color: 0x9fe3c9, accent: 0x2f8453, motif: 'square' },
  { width: 108, color: 0xc9b6f5, accent: 0x5b3aa0, motif: 'star' },
  { width: 98, color: 0xffc59a, accent: 0x9a4a1c, motif: 'circle' },
  { width: 102, color: 0xb9e6a8, accent: 0x2f8453, motif: 'triangle' },
  { width: 92, color: 0xf7b8d8, accent: 0x9b3f6b, motif: 'star' },
];

export class TorreScene extends Phaser.Scene {
  private fromWorld = false;
  private returnZone: ZoneId = 'patio';
  private returnSpawn: { x: number; y: number } = { x: 18.6, y: 11.4 };
  private gameIdParam = 'pt-torre';
  private minigameId = 'mg-pt-torre';

  private playerId = '';
  private created = false;
  private exiting = false;
  private sessionSaved = false;
  private sessionStartedAt = 0;
  private playAccum = 0;
  private placed = 0;
  private phase: 'aiming' | 'dropping' | 'finished' = 'aiming';
  private overlayShown = false;
  private swayTime = 0;

  private towerGroup!: Phaser.GameObjects.Container;
  private movingBlock: Phaser.GameObjects.Container | null = null;
  private counterPill!: ReturnType<typeof uiPill>;

  constructor() {
    super('Torre');
  }

  init(data: TorreSceneData): void {
    this.fromWorld = data.fromWorld ?? false;
    this.returnZone = data.returnZone ?? 'patio';
    this.returnSpawn = data.returnSpawn ?? { x: 18.6, y: 11.4 };
    this.gameIdParam = data.gameId ?? 'pt-torre';
    this.minigameId = `mg-${this.gameIdParam}`;
    this.created = false;
    this.exiting = false;
    this.sessionSaved = false;
    this.sessionStartedAt = 0;
    this.playAccum = 0;
    this.placed = 0;
    this.phase = 'aiming';
    this.overlayShown = false;
    this.swayTime = 0;
    this.movingBlock = null;
  }

  create(): void {
    let profile: ReturnType<typeof requireProfile>;
    try {
      profile = requireProfile();
    } catch {
      this.scene.start('Title');
      return;
    }
    this.playerId = profile.id;
    this.sessionStartedAt = Date.now();
    this.cameras.main.fadeIn(motionDuration(MOTION.duration.enter), FADE.r, FADE.g, FADE.b);

    this.drawBackdrop();
    this.buildBase();
    this.buildHud();
    this.spawnNextBlock();

    this.input.on(
      'pointerdown',
      (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
        if (currentlyOver.length === 0) this.handleTap(pointer.x, pointer.y);
      },
    );
    this.input.keyboard?.on('keydown-SPACE', () => this.dropBlock());
    this.input.keyboard?.on('keydown-ENTER', () => this.dropBlock());

    this.events.once('shutdown', () => {
      this.flushPlaytime();
      audio.cancelVoice();
      if (!this.sessionSaved) void this.persistSession();
    });

    this.created = true;
    this.speakPrompt();
  }

  private drawBackdrop(): void {
    const bg = this.add.graphics().setDepth(0);
    bg.fillStyle(0x8fc97a, 1);
    bg.fillRect(0, 0, VIEW_W, VIEW_H);
    const bands = [0x8ed0ff, 0x9fd8ff, 0xb2e1ff, 0xc8ebff, 0xdff3ff];
    bands.forEach((color, index) => {
      bg.fillStyle(color, 1);
      bg.fillRect(0, index * 62, VIEW_W, 66);
    });
    bg.fillStyle(0xffe08a, 0.3);
    bg.fillCircle(140, 148, 58);
    bg.fillStyle(COLOR_HEX.yellow, 1);
    bg.fillCircle(140, 148, 36);

    bg.fillStyle(0xa8d68f, 1);
    bg.fillEllipse(150, 344, 420, 150);
    bg.fillStyle(0x9bce83, 1);
    bg.fillEllipse(540, 356, 500, 160);
    bg.fillStyle(0xa8d68f, 1);
    bg.fillEllipse(880, 344, 400, 140);

    bg.fillStyle(0x7bb767, 1);
    bg.fillRect(0, 328, VIEW_W, 80);

    // Valla blanca al fondo.
    for (let x = 12; x < VIEW_W; x += 96) {
      bg.fillStyle(0xfff9ec, 0.95);
      bg.fillRoundedRect(x, 342, 9, 62, 4);
      bg.fillStyle(0xd9c9a8, 0.9);
      bg.fillRect(x + 6, 344, 3, 58);
    }
    bg.fillStyle(0xfff9ec, 0.95);
    bg.fillRect(0, 354, VIEW_W, 6);
    bg.fillRect(0, 374, VIEW_W, 6);

    // Piso cálido del patio.
    bg.fillStyle(0xffe3b3, 1);
    bg.fillRect(0, 404, VIEW_W, VIEW_H - 404);
    bg.fillStyle(0xfff9ec, 0.95);
    bg.fillRect(0, 404, VIEW_W, 4);
    bg.fillStyle(0xf0cf9b, 0.7);
    bg.fillRect(0, 520, VIEW_W, 4);
    for (let x = 58; x < VIEW_W; x += 128) {
      bg.fillStyle(0xecc792, 0.28);
      bg.fillRect(x, 408, 3, 110);
    }
    const flowerColors = [0xffffff, 0xffe08a, 0xf7b8d8];
    for (let i = 0; i < 10; i += 1) {
      bg.fillStyle(flowerColors[i % 3], 0.85);
      bg.fillCircle(38 + ((i * 197) % 890), 528 + ((i * 17) % 5), 3.5);
    }

    const cloudA = this.add.graphics().setDepth(1);
    cloudA.fillStyle(COLOR_HEX.white, 0.92);
    cloudA.fillCircle(420, 128, 22);
    cloudA.fillCircle(450, 118, 30);
    cloudA.fillCircle(484, 130, 20);
    cloudA.fillRoundedRect(398, 126, 108, 24, 12);

    const cloudB = this.add.graphics().setDepth(1);
    cloudB.fillStyle(COLOR_HEX.white, 0.82);
    cloudB.fillCircle(730, 168, 17);
    cloudB.fillCircle(756, 160, 25);
    cloudB.fillCircle(786, 170, 17);
    cloudB.fillRoundedRect(712, 166, 94, 22, 11);
    if (shouldAnimate()) {
      this.tweens.add({
        targets: cloudA,
        x: 28,
        duration: MOTION.duration.ambient,
        yoyo: true,
        repeat: -1,
        ease: MOTION.ease.standard,
      });
      this.tweens.add({
        targets: cloudB,
        x: -26,
        duration: MOTION.duration.ambient * 1.2,
        yoyo: true,
        repeat: -1,
        ease: MOTION.ease.standard,
      });
    }
  }

  private buildBase(): void {
    this.add.ellipse(CENTER_X, STACK_BASE_Y + 4, 270, 34, 0x14324e, 0.12).setDepth(900);
    this.add.ellipse(CENTER_X, STACK_BASE_Y + 2, 246, 26, 0xfff9ec, 0.55).setDepth(901);
    this.towerGroup = this.add.container(CENTER_X, STACK_BASE_Y).setDepth(2000);
  }

  private spawnNextBlock(): void {
    if (this.placed >= TOTAL_BLOCKS) return;
    const spec = BLOCK_SPECS[this.placed % BLOCK_SPECS.length];
    const container = this.add.container(CENTER_X, HOVER_Y).setDepth(2100);
    this.paintBlock(container, spec);
    this.movingBlock = container;
    this.swayTime = 0;
  }

  private paintBlock(container: Phaser.GameObjects.Container, spec: BlockSpec): void {
    const g = this.add.graphics();
    const w = spec.width;
    const h = BLOCK_H;
    g.fillStyle(0x14324e, 0.14);
    g.fillRoundedRect(-w / 2, -h / 2 + 4, w, h, 9);
    g.fillStyle(spec.color, 1);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, 9);
    g.fillStyle(0xffffff, 0.32);
    g.fillRoundedRect(-w / 2 + 8, -h / 2 + 5, w - 16, 7, 3.5);
    g.lineStyle(2.5, spec.accent, 0.55);
    g.strokeRoundedRect(-w / 2, -h / 2, w, h, 9);
    this.paintMotif(g, spec.motif, 0, 2, spec.accent);
    container.add(g);
  }

  private paintMotif(
    g: Phaser.GameObjects.Graphics,
    motif: Motif,
    x: number,
    y: number,
    accent: number,
  ): void {
    g.fillStyle(accent, 0.78);
    if (motif === 'circle') {
      g.fillCircle(x, y, 7);
      return;
    }
    if (motif === 'square') {
      g.fillRoundedRect(x - 7, y - 7, 14, 14, 3);
      return;
    }
    if (motif === 'triangle') {
      g.fillTriangle(x, y - 8, x + 8, y + 6, x - 8, y + 6);
      return;
    }
    const points: Phaser.Math.Vector2[] = [];
    for (let i = 0; i < 10; i += 1) {
      const radius = i % 2 === 0 ? 9.5 : 4.5;
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      points.push(new Phaser.Math.Vector2(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius));
    }
    g.fillPoints(points, true);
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

    this.counterPill = uiPill(this, 200, 40, {
      width: 116,
      height: 36,
      label: `0/${TOTAL_BLOCKS}`,
      iconTexture: 'icon-tower',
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
      width: 480,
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
      label: 'Colocar',
      fill: COLOR_HEX.blue,
      textColor: UI.white,
      fontSize: 19,
      onClick: () => this.dropBlock(),
    }).container.setDepth(8000);
  }

  private speakPrompt(): void {
    audio.speakWithFallback(PROMPT, null, 'es-MX');
  }

  private handleTap(x: number, y: number): void {
    if (!this.created || this.exiting || this.phase !== 'aiming' || y < 120) return;
    this.dropBlock();
  }

  private dropBlock(): void {
    if (!this.created || this.exiting || this.phase !== 'aiming') return;
    const block = this.movingBlock;
    if (!block) return;

    const index = this.placed;
    const offset = Phaser.Math.Clamp(block.x - CENTER_X, -MAX_OFFSET, MAX_OFFSET);
    const targetX = CENTER_X + offset;
    const targetY = STACK_BASE_Y - BLOCK_H / 2 - index * BLOCK_H;
    this.phase = 'dropping';
    this.movingBlock = null;

    const finishDrop = () => {
      if (this.exiting) return;
      this.towerGroup.add(block);
      block.setPosition(targetX - CENTER_X, targetY - STACK_BASE_Y);
      block.setScale(1);
      this.placed += 1;
      this.updateCounter(true);
      audio.playSfx('stack');
      this.wobbleTower();
      if (this.placed % 4 === 0 && this.placed < TOTAL_BLOCKS) audio.playSfx('star');
      if (this.placed >= TOTAL_BLOCKS) {
        this.triggerFinish();
        return;
      }
      this.phase = 'aiming';
      this.spawnNextBlock();
    };

    if (!shouldAnimate()) {
      block.setPosition(targetX, targetY);
      finishDrop();
      return;
    }

    this.tweens.add({
      targets: block,
      x: targetX,
      y: targetY,
      duration: Phaser.Math.Clamp((targetY - HOVER_Y) / 1.6, 140, 240),
      ease: 'Quad.easeIn',
      onComplete: finishDrop,
    });
  }

  private wobbleTower(): void {
    if (!shouldAnimate()) return;
    this.tweens.killTweensOf(this.towerGroup);
    this.towerGroup.setAngle(0);
    this.tweens.add({
      targets: this.towerGroup,
      angle: 2.2,
      duration: 90,
      yoyo: true,
      repeat: 1,
      ease: 'Sine.easeInOut',
      onComplete: () => this.towerGroup.setAngle(0),
    });
  }

  private updateCounter(pulse = false): void {
    this.counterPill.setLabel(`${this.placed}/${TOTAL_BLOCKS}`);
    if (pulse && shouldAnimate()) {
      this.counterPill.container.setScale(1.12);
      this.tweens.add({
        targets: this.counterPill.container,
        scale: 1,
        duration: MOTION.duration.fast,
        ease: MOTION.ease.out,
      });
    }
  }

  private triggerFinish(): void {
    if (this.phase === 'finished' || this.exiting) return;
    this.phase = 'finished';
    audio.playSfx('celebrate');
    this.spawnConfetti();
    void this.persistSession();
    this.time.delayedCall(650, () => this.showFinishOverlay());
  }

  private spawnConfetti(): void {
    if (!shouldAnimate()) return;
    const colors = [
      COLOR_HEX.yellow,
      COLOR_HEX.blue,
      COLOR_HEX.green,
      COLOR_HEX.orange,
      COLOR_HEX.purple,
      0xf7b8d8,
    ];
    const layer = this.add.container(0, 0).setDepth(7000);
    for (let i = 0; i < 26; i += 1) {
      const piece = this.add.graphics();
      piece.fillStyle(colors[i % colors.length], 1);
      piece.fillRoundedRect(0, 0, Phaser.Math.Between(7, 11), Phaser.Math.Between(5, 8), 2);
      const startX = Phaser.Math.Between(90, 870);
      const startY = Phaser.Math.Between(-70, -10);
      piece.setPosition(startX, startY);
      piece.setAngle(Phaser.Math.Between(0, 360));
      layer.add(piece);
      this.tweens.add({
        targets: piece,
        y: startY + Phaser.Math.Between(430, 560),
        x: startX + Phaser.Math.Between(-70, 70),
        angle: piece.angle + Phaser.Math.Between(180, 420),
        duration: Phaser.Math.Between(1200, 1900),
        delay: i * 22,
        ease: MOTION.ease.standard,
        onComplete: () => piece.destroy(),
      });
    }
    this.time.delayedCall(2700, () => layer.destroy());
  }

  private showFinishOverlay(): void {
    if (this.exiting || this.phase !== 'finished' || this.overlayShown) return;
    this.overlayShown = true;

    const shade = this.add
      .rectangle(480, 270, VIEW_W, VIEW_H, 0x14324e, 0.4)
      .setDepth(8800)
      .setInteractive();
    shade.on('pointerdown', () => undefined);

    addPanel(this, 200, 136, 560, 300, {
      fill: UI_HEX.cream,
      alpha: 0.98,
      radius: 28,
      stroke: COLOR_HEX.gold,
    }).setDepth(8900);
    addText(this, 480, 192, '¡La torre más alta!', 34, UI.ink).setDepth(9000);
    addText(this, 480, 250, `Apilaste los ${TOTAL_BLOCKS} bloques de la torre.`, 19, UI.ink, {
      bold: false,
      wrap: 480,
    }).setDepth(9000);

    uiButton(this, 392, 356, {
      width: 220,
      height: 56,
      label: 'Otra vuelta',
      fill: COLOR_HEX.blue,
      textColor: UI.white,
      fontSize: 21,
      onClick: () => this.restartLap(),
    }).container.setDepth(9000);
    uiButton(this, 598, 356, {
      width: 156,
      height: 56,
      label: 'Salir',
      fill: COLOR_HEX.white,
      textColor: UI.ink,
      fontSize: 20,
      stroke: COLOR_HEX.gold,
      onClick: () => void this.exitToWorld(),
    }).container.setDepth(9000);
  }

  private restartLap(): void {
    if (this.exiting) return;
    this.scene.restart({
      fromWorld: this.fromWorld,
      returnZone: this.returnZone,
      returnSpawn: this.returnSpawn,
      gameId: this.gameIdParam,
    });
  }

  update(_time: number, delta: number): void {
    if (!this.created || this.exiting) return;
    const dt = Math.min(delta, 50) / 1000;
    this.playAccum += delta / 1000;
    if (this.playAccum >= 20) {
      void addPlaytime(this.playerId, this.playAccum);
      this.playAccum = 0;
    }
    if (this.phase === 'aiming' && this.movingBlock) {
      this.swayTime += dt;
      this.movingBlock.x = CENTER_X + Math.sin(this.swayTime * SWAY_SPEED) * SWAY_AMPLITUDE;
      this.movingBlock.y = HOVER_Y;
    }
  }

  private flushPlaytime(): void {
    if (!this.playerId || this.playAccum <= 0) return;
    void addPlaytime(this.playerId, this.playAccum);
    this.playAccum = 0;
  }

  private persistSession(): Promise<void> {
    if (this.sessionSaved || !this.playerId || this.placed <= 0) return Promise.resolve();
    this.sessionSaved = true;
    return recordMinigameSession({
      playerId: this.playerId,
      gameId: this.minigameId,
      area: 'recreacion',
      rounds: Math.max(1, this.placed),
      correct: this.placed,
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
