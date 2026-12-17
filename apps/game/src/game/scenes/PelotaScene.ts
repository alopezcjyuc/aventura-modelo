import Phaser from 'phaser';
import { COLOR, COLOR_HEX, MOTION } from '@aventura/design-tokens';
import { addPlaytime, recordMinigameSession } from '@aventura/data-store';
import { MAPS } from '@aventura/game-data';
import type { ZoneId } from '@aventura/game-data';
import { audio } from '../audio';
import { ensureCharacterTextures, idleTexture } from '../art/characters';
import type { CharacterTextureSet } from '../art/characters';
import { FADE, motionDuration, shouldAnimate } from '../motion';
import { requireProfile } from '../state';
import { FONT, uiButton, uiPill, UI } from '../ui';

interface PelotaSceneData {
  fromWorld?: boolean;
  returnZone?: ZoneId;
  returnSpawn?: { x: number; y: number };
  gameId?: string;
}

type TargetKind = 'aro' | 'canasta' | 'estrella';

interface Target {
  id: TargetKind;
  x: number;
  y: number;
  radius: number;
  color: number;
  container: Phaser.GameObjects.Container;
}

interface Point {
  x: number;
  y: number;
}

const TITLE = 'La pelota viajera';
const PROMPT = 'Toca hacia dónde quieres lanzar la pelota.';
const VIEW_W = 960;
const VIEW_H = 540;
const PLAYER_X = 180;
const GROUND_Y = 440;
const PLAYER_Y = GROUND_Y - 6;
const HAND_X = PLAYER_X + 36;
const HAND_Y = PLAYER_Y - 58;
const BALL_RADIUS = 16;
const HIT_MARGIN = 22;
const RETURN_DURATION = 0.42;

export class PelotaScene extends Phaser.Scene {
  private fromWorld = false;
  private returnZone: ZoneId = 'patio';
  private returnSpawn: { x: number; y: number } = { x: 17.4, y: 13.2 };
  private gameIdParam = 'pt-pelota';
  private minigameId = 'mg-pt-pelota';

  private playerId = '';
  private created = false;
  private exiting = false;
  private sessionSaved = false;
  private sessionStartedAt = 0;
  private playAccum = 0;
  private throws = 0;
  private hits = 0;
  private autoIndex = 0;
  private phase: 'idle' | 'throw' | 'return' = 'idle';
  private targets: Target[] = [];
  private aimTarget: Target | null = null;
  private flightElapsed = 0;
  private flightDuration = 0;
  private flightStart: Point = { x: HAND_X, y: HAND_Y };
  private flightEnd: Point = { x: HAND_X, y: HAND_Y };
  private flightArc = 0;
  private returnElapsed = 0;
  private returnStart: Point = { x: HAND_X, y: HAND_Y };

  private characterSet!: CharacterTextureSet;
  private player!: Phaser.GameObjects.Sprite;
  private ballG!: Phaser.GameObjects.Graphics;
  private ballShadow!: Phaser.GameObjects.Ellipse;
  private counterPill!: ReturnType<typeof uiPill>;

  constructor() {
    super('Pelota');
  }

  init(data: PelotaSceneData): void {
    this.fromWorld = data.fromWorld ?? false;
    this.returnZone = data.returnZone ?? 'patio';
    this.returnSpawn = data.returnSpawn ?? { x: 17.4, y: 13.2 };
    this.gameIdParam = data.gameId ?? 'pt-pelota';
    this.minigameId = `mg-${this.gameIdParam}`;
    this.created = false;
    this.exiting = false;
    this.sessionSaved = false;
    this.sessionStartedAt = 0;
    this.playAccum = 0;
    this.throws = 0;
    this.hits = 0;
    this.autoIndex = 0;
    this.phase = 'idle';
    this.targets = [];
    this.aimTarget = null;
    this.flightElapsed = 0;
    this.flightDuration = 0;
    this.flightStart = { x: HAND_X, y: HAND_Y };
    this.flightEnd = { x: HAND_X, y: HAND_Y };
    this.flightArc = 0;
    this.returnElapsed = 0;
    this.returnStart = { x: HAND_X, y: HAND_Y };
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
    this.buildTargets();
    this.buildPlayer(profile);
    this.buildBall();
    this.buildHud();

    this.input.on(
      'pointerdown',
      (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
        if (currentlyOver.length === 0 && pointer.y >= 120) {
          this.throwAt(pointer.x, pointer.y);
        }
      },
    );
    this.input.keyboard?.on('keydown-SPACE', () => this.throwAtTarget());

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
      bg.fillRect(0, index * 68, VIEW_W, 72);
    });
    bg.fillStyle(0xffe08a, 0.3);
    bg.fillCircle(140, 154, 62);
    bg.fillStyle(COLOR_HEX.yellow, 1);
    bg.fillCircle(140, 154, 38);

    bg.fillStyle(0xa8d68f, 1);
    bg.fillEllipse(150, 352, 420, 150);
    bg.fillStyle(0x9bce83, 1);
    bg.fillEllipse(530, 366, 500, 160);
    bg.fillStyle(0xa8d68f, 1);
    bg.fillEllipse(880, 352, 400, 140);

    bg.fillStyle(0x7bb767, 1);
    bg.fillRect(0, 336, VIEW_W, 68);

    // Valla blanca al fondo del patio.
    bg.fillStyle(0xfff9ec, 0.95);
    for (let x = 12; x < VIEW_W; x += 96) {
      bg.fillRoundedRect(x, 366, 9, 44, 4);
      bg.fillStyle(0xd9c9a8, 0.9);
      bg.fillRect(x + 6, 368, 3, 40);
      bg.fillStyle(0xfff9ec, 0.95);
    }
    bg.fillRect(0, 376, VIEW_W, 6);
    bg.fillRect(0, 392, VIEW_W, 6);

    // Piso cálido del patio.
    bg.fillStyle(0xffe3b3, 1);
    bg.fillRect(0, 404, VIEW_W, VIEW_H - 404);
    bg.fillStyle(0xfff9ec, 0.95);
    bg.fillRect(0, 404, VIEW_W, 4);
    bg.fillStyle(0xf0cf9b, 0.75);
    bg.fillRect(0, 518, VIEW_W, 4);
    for (let x = 64; x < VIEW_W; x += 128) {
      bg.fillStyle(0xecc792, 0.35);
      bg.fillRect(x, 408, 3, 110);
    }
    const flowerColors = [0xffffff, 0xffe08a, 0xf7b8d8];
    for (let i = 0; i < 12; i += 1) {
      bg.fillStyle(flowerColors[i % 3], 0.85);
      bg.fillCircle(30 + ((i * 173) % 900), 528 + ((i * 13) % 6), 3.5);
    }

    const cloudA = this.add.graphics().setDepth(1);
    cloudA.fillStyle(COLOR_HEX.white, 0.92);
    cloudA.fillCircle(420, 140, 22);
    cloudA.fillCircle(450, 130, 30);
    cloudA.fillCircle(484, 142, 20);
    cloudA.fillRoundedRect(398, 138, 108, 24, 12);

    const cloudB = this.add.graphics().setDepth(1);
    cloudB.fillStyle(COLOR_HEX.white, 0.82);
    cloudB.fillCircle(718, 178, 17);
    cloudB.fillCircle(744, 170, 25);
    cloudB.fillCircle(774, 180, 17);
    cloudB.fillRoundedRect(700, 176, 94, 22, 11);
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

  private buildTargets(): void {
    const specs: Array<Omit<Target, 'container'>> = [
      { id: 'aro', x: 655, y: 246, radius: 52, color: COLOR_HEX.orange },
      { id: 'canasta', x: 768, y: 382, radius: 52, color: COLOR_HEX.blue },
      { id: 'estrella', x: 852, y: 246, radius: 50, color: COLOR_HEX.purple },
    ];
    for (const spec of specs) {
      const g = this.add.graphics();
      if (spec.id === 'aro') this.paintHoop(g, spec.color);
      else if (spec.id === 'canasta') this.paintBasket(g, spec.color);
      else this.paintStarBoard(g, spec.color);
      const container = this.add.container(spec.x, spec.y, [g]).setDepth(2000);
      this.targets.push({ ...spec, container });
    }
  }

  private paintHoop(g: Phaser.GameObjects.Graphics, color: number): void {
    g.fillStyle(color, 0.16);
    g.fillCircle(0, 0, 52);
    g.lineStyle(10, color, 1);
    g.strokeCircle(0, 0, 40);
    g.lineStyle(3, COLOR_HEX.white, 0.9);
    g.strokeCircle(0, 0, 40);
    g.lineStyle(3, COLOR_HEX.white, 0.72);
    g.strokeCircle(0, 0, 26);
    g.lineStyle(4, 0xd9c9a8, 1);
    g.lineBetween(0, -56, 0, -96);
    g.fillStyle(0xfff9ec, 1);
    g.fillCircle(0, -100, 6);
    g.lineStyle(2.5, color, 1);
    g.strokeCircle(0, -100, 6);
  }

  private paintBasket(g: Phaser.GameObjects.Graphics, color: number): void {
    g.fillStyle(0x14324e, 0.14);
    g.fillEllipse(0, 52, 78, 14);
    g.fillStyle(0xe9c58f, 1);
    g.fillRoundedRect(-34, -28, 68, 72, 10);
    g.fillStyle(0xd9b074, 0.95);
    for (let i = 0; i < 4; i += 1) {
      g.fillRect(-28, -10 + i * 16, 56, 4);
    }
    g.fillStyle(color, 1);
    g.fillEllipse(0, -28, 76, 22);
    g.fillStyle(0xfff9ec, 0.95);
    g.fillEllipse(0, -26, 58, 12);
    g.lineStyle(3, color, 0.9);
    g.strokeEllipse(0, -28, 76, 22);
    g.lineStyle(2.5, 0xd9b074, 0.85);
    g.strokeRoundedRect(-34, -28, 68, 72, 10);
  }

  private paintStarBoard(g: Phaser.GameObjects.Graphics, color: number): void {
    g.fillStyle(color, 0.16);
    g.fillCircle(0, 0, 52);
    g.fillStyle(0xfff9ec, 0.97);
    g.fillCircle(0, 0, 44);
    g.lineStyle(7, color, 1);
    g.strokeCircle(0, 0, 42);
    const points: Phaser.Math.Vector2[] = [];
    for (let i = 0; i < 10; i += 1) {
      const radius = i % 2 === 0 ? 26 : 12;
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      points.push(new Phaser.Math.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius + 2));
    }
    g.fillStyle(COLOR_HEX.gold, 1);
    g.fillPoints(points, true);
    g.lineStyle(2.5, 0xa8781b, 0.85);
    g.strokePoints(points, true);
    g.lineStyle(4, 0xd9c9a8, 1);
    g.lineBetween(0, -46, 0, -84);
    g.fillStyle(0xfff9ec, 1);
    g.fillCircle(0, -88, 6);
    g.lineStyle(2.5, color, 1);
    g.strokeCircle(0, -88, 6);
  }

  private buildPlayer(profile: ReturnType<typeof requireProfile>): void {
    const look = {
      customization: profile.customization,
      outfit: 'uniform' as const,
      adult: false,
    };
    this.characterSet = ensureCharacterTextures(this, look, profile.characterId);
    this.add.ellipse(PLAYER_X, GROUND_Y - 2, 50, 12, 0x14324e, 0.16).setDepth(2900);
    this.player = this.add
      .sprite(PLAYER_X, PLAYER_Y, idleTexture(this.characterSet, 'right'))
      .setOrigin(0.5, 0.9)
      .setDepth(3000)
      .setScale(0.6);
  }

  private buildBall(): void {
    this.ballShadow = this.add
      .ellipse(HAND_X, GROUND_Y - 2, 34, 10, 0x14324e, 0)
      .setDepth(3100)
      .setVisible(false);
    this.ballG = this.add.graphics({ x: HAND_X, y: HAND_Y }).setDepth(3200);
    this.paintBall(this.ballG, BALL_RADIUS);
  }

  private paintBall(g: Phaser.GameObjects.Graphics, radius: number): void {
    const colors = [0xe85d5d, 0xffd15c, 0x1d6fd1, 0xfff9ec];
    for (let i = 0; i < 6; i += 1) {
      const start = -Math.PI / 2 + (i * Math.PI) / 3;
      const end = -Math.PI / 2 + ((i + 1) * Math.PI) / 3;
      g.fillStyle(colors[i % colors.length], 1);
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, radius - 2, start, end, false);
      g.closePath();
      g.fillPath();
    }
    g.fillStyle(0xffffff, 0.82);
    g.fillCircle(-radius * 0.32, -radius * 0.36, radius * 0.26);
    g.lineStyle(2.5, 0x16334f, 0.75);
    g.strokeCircle(0, 0, radius);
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
      width: 108,
      height: 36,
      label: '0',
      iconTexture: 'icon-ball',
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
      width: 520,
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
      label: 'Lanzar',
      iconTexture: 'icon-ball',
      iconSize: 20,
      fill: COLOR_HEX.blue,
      textColor: UI.white,
      fontSize: 19,
      onClick: () => this.throwAtTarget(),
    }).container.setDepth(8000);
  }

  private speakPrompt(): void {
    audio.speakWithFallback(PROMPT, null, 'es-MX');
  }

  private throwAtTarget(): void {
    if (!this.created || this.exiting || this.phase !== 'idle' || this.targets.length === 0) return;
    const target = this.targets[this.autoIndex % this.targets.length];
    this.autoIndex += 1;
    this.throwAt(target.x, target.y);
  }

  private throwAt(x: number, y: number): void {
    if (!this.created || this.exiting || this.phase !== 'idle') return;

    let chosen: Target | null = null;
    let best = Number.POSITIVE_INFINITY;
    for (const target of this.targets) {
      const distance = Phaser.Math.Distance.Between(x, y, target.x, target.y);
      if (distance <= target.radius + HIT_MARGIN && distance < best) {
        chosen = target;
        best = distance;
      }
    }

    this.throws += 1;
    this.aimTarget = chosen;
    const start: Point = { x: HAND_X, y: HAND_Y };
    const end: Point = chosen
      ? { x: chosen.x, y: chosen.y }
      : { x: Phaser.Math.Clamp(x, 430, 906), y: GROUND_Y - BALL_RADIUS - 2 };

    this.flightStart = start;
    this.flightEnd = end;
    const distance = Phaser.Math.Distance.Between(start.x, start.y, end.x, end.y);
    this.flightDuration = Phaser.Math.Clamp(distance / 920, 0.42, 0.78);
    this.flightArc = Phaser.Math.Clamp(Math.min(start.y, end.y) - 150, 80, 230);
    this.flightElapsed = 0;
    this.phase = 'throw';

    this.ballShadow.setVisible(true);
    this.player.setTexture(this.characterSet.side[2]);
    this.time.delayedCall(280, () => {
      if (!this.exiting) this.player.setTexture(idleTexture(this.characterSet, 'right'));
    });
    audio.playSfx('throw');
  }

  private resolveThrow(): void {
    const target = this.aimTarget;
    if (target) {
      this.hits += 1;
      this.updateCounter(true);
      audio.playSfx('pop');
      this.spawnHitBurst(target.x, target.y, target.color);
      if (shouldAnimate()) {
        this.tweens.add({
          targets: target.container,
          scale: 1.14,
          duration: 110,
          yoyo: true,
          ease: MOTION.ease.out,
        });
      }
      if (this.hits % 3 === 0) {
        audio.playSfx('star');
        this.spawnConfetti();
      }
    } else {
      audio.playSfx('bounce');
      this.spawnDust(this.flightEnd.x, GROUND_Y - 10);
    }
    this.returnStart = { x: this.flightEnd.x, y: this.flightEnd.y };
    this.returnElapsed = 0;
    this.phase = 'return';
  }

  private finishReturn(): void {
    this.phase = 'idle';
    this.aimTarget = null;
    this.ballG.setPosition(HAND_X, HAND_Y);
    this.ballG.setRotation(0);
    this.ballShadow.setVisible(false).setAlpha(0);
  }

  private updateCounter(pulse = false): void {
    this.counterPill.setLabel(String(this.hits));
    if (pulse && shouldAnimate()) {
      this.counterPill.container.setScale(1.14);
      this.tweens.add({
        targets: this.counterPill.container,
        scale: 1,
        duration: MOTION.duration.fast,
        ease: MOTION.ease.out,
      });
    }
  }

  private arcPoint(start: Point, end: Point, arc: number, t: number): Point {
    return {
      x: start.x + (end.x - start.x) * t,
      y: start.y + (end.y - start.y) * t - arc * 4 * t * (1 - t),
    };
  }

  private setBallPosition(x: number, y: number): void {
    this.ballG.setPosition(x, y);
    const air = Math.max(0, GROUND_Y - y - BALL_RADIUS);
    const width = Phaser.Math.Clamp(34 - air * 0.09, 10, 34);
    this.ballShadow.setPosition(x, GROUND_Y - 2);
    this.ballShadow.setDisplaySize(width, Math.max(4, width * 0.28));
    this.ballShadow.setAlpha(Phaser.Math.Clamp(0.18 - air / 900, 0.05, 0.18));
  }

  private spawnHitBurst(x: number, y: number, color: number): void {
    const burst = this.add.graphics({ x, y }).setDepth(6000);
    burst.lineStyle(5, color, 0.95);
    burst.strokeCircle(0, 0, 30);
    burst.fillStyle(color, 0.9);
    for (let i = 0; i < 8; i += 1) {
      const angle = (Math.PI * 2 * i) / 8 + Phaser.Math.FloatBetween(0, 0.3);
      const distance = Phaser.Math.FloatBetween(34, 54);
      burst.fillCircle(Math.cos(angle) * distance, Math.sin(angle) * distance, Phaser.Math.FloatBetween(4, 6.5));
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
    } else {
      burst.destroy();
    }
  }

  private spawnDust(x: number, y: number): void {
    if (!shouldAnimate()) return;
    const puff = this.add.graphics({ x, y }).setDepth(6000);
    puff.fillStyle(0xfff9ec, 0.9);
    const offsets: Array<[number, number]> = [
      [-14, -2],
      [-4, -8],
      [8, -6],
      [16, 0],
      [2, 2],
    ];
    offsets.forEach(([ox, oy], i) => puff.fillCircle(ox, oy, 5 + (i % 2)));
    this.tweens.add({
      targets: puff,
      y: y - 26,
      scale: 1.35,
      alpha: 0,
      duration: MOTION.duration.feedback,
      ease: MOTION.ease.out,
      onComplete: () => puff.destroy(),
    });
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
    for (let i = 0; i < 22; i += 1) {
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
        y: startY + Phaser.Math.Between(420, 550),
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

  update(_time: number, delta: number): void {
    if (!this.created || this.exiting) return;
    const dt = Math.min(delta, 50) / 1000;

    this.playAccum += delta / 1000;
    if (this.playAccum >= 20) {
      void addPlaytime(this.playerId, this.playAccum);
      this.playAccum = 0;
    }

    if (this.phase === 'throw') {
      this.flightElapsed += dt;
      const t = Phaser.Math.Clamp(this.flightElapsed / this.flightDuration, 0, 1);
      const point = this.arcPoint(this.flightStart, this.flightEnd, this.flightArc, t);
      this.setBallPosition(point.x, point.y);
      this.ballG.rotation += 9 * dt;
      if (t >= 1) this.resolveThrow();
    } else if (this.phase === 'return') {
      this.returnElapsed += dt;
      const t = Phaser.Math.Clamp(this.returnElapsed / RETURN_DURATION, 0, 1);
      const hand: Point = { x: HAND_X, y: HAND_Y };
      const point = this.arcPoint(this.returnStart, hand, 72, t);
      this.setBallPosition(point.x, point.y);
      this.ballG.rotation -= 6 * dt;
      if (t >= 1) this.finishReturn();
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
      rounds: Math.max(1, this.throws),
      correct: this.hits,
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

