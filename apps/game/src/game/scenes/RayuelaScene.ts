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
import { addPanel, addText, FONT, uiButton, uiPill, UI, UI_HEX } from '../ui';

interface RayuelaSceneData {
  fromWorld?: boolean;
  returnZone?: ZoneId;
  returnSpawn?: { x: number; y: number };
  gameId?: string;
}

interface SquareDef {
  label: string;
  col: number;
  row: 'top' | 'single' | 'bottom';
  color: number;
  size?: number;
  cielo?: boolean;
}

interface Square {
  index: number;
  label: string;
  x: number;
  y: number;
  size: number;
  container: Phaser.GameObjects.Container;
}

const TITLE = 'Rayuela mágica';
const PROMPT = 'Es tu turno: toca el cuadro que brilla.';
const VIEW_W = 960;
const VIEW_H = 540;
const TOTAL_SQUARES = 10;
const COL_X = [132, 250, 368, 486, 604, 722, 840];
const ROW_Y = { top: 286, single: 338, bottom: 390 } as const;
const START_POS = { x: 54, y: 352 };
const SQUARE_DEFS: SquareDef[] = [
  { label: '1', col: 0, row: 'single', color: 0xffd15c },
  { label: '2', col: 1, row: 'top', color: 0xf7b8d8 },
  { label: '3', col: 1, row: 'bottom', color: 0x9fe3c9 },
  { label: '4', col: 2, row: 'single', color: 0xc9b6f5 },
  { label: '5', col: 3, row: 'top', color: 0x9fd8ff },
  { label: '6', col: 3, row: 'bottom', color: 0xffc59a },
  { label: '7', col: 4, row: 'single', color: 0xffe08a },
  { label: '8', col: 5, row: 'top', color: 0xb9e6a8 },
  { label: '9', col: 5, row: 'bottom', color: 0xf7b8d8 },
  { label: 'CIELO', col: 6, row: 'single', color: 0x7fc8f8, size: 92, cielo: true },
];

export class RayuelaScene extends Phaser.Scene {
  private fromWorld = false;
  private returnZone: ZoneId = 'patio';
  private returnSpawn: { x: number; y: number } = { x: 14.6, y: 13.2 };
  private gameIdParam = 'pt-rayuela';
  private minigameId = 'mg-pt-rayuela';

  private playerId = '';
  private created = false;
  private exiting = false;
  private sessionSaved = false;
  private sessionStartedAt = 0;
  private playAccum = 0;
  private progress = 0;
  private phase: 'idle' | 'hopping' | 'finished' = 'idle';
  private overlayShown = false;
  private squares: Square[] = [];
  private pos = { ...START_POS };

  private characterSet!: CharacterTextureSet;
  private player!: Phaser.GameObjects.Sprite;
  private shadow!: Phaser.GameObjects.Ellipse;
  private highlight!: Phaser.GameObjects.Container;
  private highlightG!: Phaser.GameObjects.Graphics;
  private highlightStar!: Phaser.GameObjects.Image;
  private counterPill!: ReturnType<typeof uiPill>;

  constructor() {
    super('Rayuela');
  }

  init(data: RayuelaSceneData): void {
    this.fromWorld = data.fromWorld ?? false;
    this.returnZone = data.returnZone ?? 'patio';
    this.returnSpawn = data.returnSpawn ?? { x: 14.6, y: 13.2 };
    this.gameIdParam = data.gameId ?? 'pt-rayuela';
    this.minigameId = `mg-${this.gameIdParam}`;
    this.created = false;
    this.exiting = false;
    this.sessionSaved = false;
    this.sessionStartedAt = 0;
    this.playAccum = 0;
    this.progress = 0;
    this.phase = 'idle';
    this.overlayShown = false;
    this.squares = [];
    this.pos = { ...START_POS };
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
    this.buildSquares();
    this.buildAvatar(profile);
    this.buildHighlight();
    this.buildHud();
    this.refreshHighlight();

    this.input.on(
      'pointerdown',
      (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
        if (currentlyOver.length === 0) this.handleTap(pointer.x, pointer.y);
      },
    );
    this.input.keyboard?.on('keydown-SPACE', () => this.hopToNext());
    this.input.keyboard?.on('keydown-ENTER', () => this.hopToNext());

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
    bg.fillStyle(0xffe3b3, 1);
    bg.fillRect(0, 0, VIEW_W, VIEW_H);
    const bands = [0x8ed0ff, 0x9fd8ff, 0xb2e1ff, 0xc8ebff];
    bands.forEach((color, index) => {
      bg.fillStyle(color, 1);
      bg.fillRect(0, index * 44, VIEW_W, 46);
    });
    bg.fillStyle(0xffe08a, 0.3);
    bg.fillCircle(138, 122, 52);
    bg.fillStyle(COLOR_HEX.yellow, 1);
    bg.fillCircle(138, 122, 32);

    bg.fillStyle(0xa8d68f, 1);
    bg.fillEllipse(160, 172, 380, 120);
    bg.fillStyle(0x9bce83, 1);
    bg.fillEllipse(540, 180, 460, 130);
    bg.fillStyle(0xa8d68f, 1);
    bg.fillEllipse(880, 172, 380, 116);

    bg.fillStyle(0x7bb767, 1);
    bg.fillRect(0, 162, VIEW_W, 46);

    // Valla blanca al fondo.
    for (let x = 12; x < VIEW_W; x += 96) {
      bg.fillStyle(0xfff9ec, 0.95);
      bg.fillRoundedRect(x, 144, 9, 44, 4);
      bg.fillStyle(0xd9c9a8, 0.9);
      bg.fillRect(x + 6, 146, 3, 40);
    }
    bg.fillStyle(0xfff9ec, 0.95);
    bg.fillRect(0, 154, VIEW_W, 6);
    bg.fillRect(0, 170, VIEW_W, 6);

    // Piso cálido del patio.
    bg.fillStyle(0xffe3b3, 1);
    bg.fillRect(0, 204, VIEW_W, VIEW_H - 204);
    bg.fillStyle(0xfff9ec, 0.95);
    bg.fillRect(0, 204, VIEW_W, 4);
    bg.fillStyle(0xf0cf9b, 0.7);
    bg.fillRect(0, 518, VIEW_W, 4);
    for (let x = 42; x < VIEW_W; x += 118) {
      bg.fillStyle(0xecc792, 0.28);
      bg.fillRect(x, 208, 3, 310);
    }
    for (const y of [300, 432]) {
      bg.fillStyle(0xecc792, 0.22);
      bg.fillRect(0, y, VIEW_W, 3);
    }
    const flowerColors = [0xffffff, 0xffe08a, 0xf7b8d8];
    for (let i = 0; i < 10; i += 1) {
      bg.fillStyle(flowerColors[i % 3], 0.85);
      bg.fillCircle(36 + ((i * 197) % 890), 528 + ((i * 17) % 5), 3.5);
    }

    const cloudA = this.add.graphics().setDepth(1);
    cloudA.fillStyle(COLOR_HEX.white, 0.92);
    cloudA.fillCircle(430, 96, 20);
    cloudA.fillCircle(458, 88, 28);
    cloudA.fillCircle(490, 98, 18);
    cloudA.fillRoundedRect(410, 94, 102, 22, 11);

    const cloudB = this.add.graphics().setDepth(1);
    cloudB.fillStyle(COLOR_HEX.white, 0.82);
    cloudB.fillCircle(720, 116, 15);
    cloudB.fillCircle(744, 109, 22);
    cloudB.fillCircle(772, 118, 15);
    cloudB.fillRoundedRect(704, 114, 86, 20, 10);
    if (shouldAnimate()) {
      this.tweens.add({
        targets: cloudA,
        x: 24,
        duration: MOTION.duration.ambient,
        yoyo: true,
        repeat: -1,
        ease: MOTION.ease.standard,
      });
      this.tweens.add({
        targets: cloudB,
        x: -22,
        duration: MOTION.duration.ambient * 1.2,
        yoyo: true,
        repeat: -1,
        ease: MOTION.ease.standard,
      });
    }

    this.add.ellipse(START_POS.x, START_POS.y + 10, 58, 16, 0xfff9ec, 0.5).setDepth(900);
  }

  private buildSquares(): void {
    SQUARE_DEFS.forEach((def, index) => {
      const size = def.size ?? 86;
      const x = COL_X[def.col];
      const y = ROW_Y[def.row];
      const container = this.add.container(x, y).setDepth(1000);
      const g = this.add.graphics();

      g.fillStyle(0x14324e, 0.14);
      g.fillRoundedRect(-size / 2, -size / 2 + 5, size, size, 16);
      g.fillStyle(def.color, 1);
      g.fillRoundedRect(-size / 2, -size / 2, size, size, 16);
      g.fillStyle(0xffffff, 0.3);
      g.fillRoundedRect(-size / 2 + 9, -size / 2 + 9, size - 18, 16, 8);
      g.lineStyle(4, 0xfff9ec, 0.95);
      g.strokeRoundedRect(-size / 2, -size / 2, size, size, 16);

      if (def.cielo) {
        const points: Phaser.Math.Vector2[] = [];
        for (let i = 0; i < 10; i += 1) {
          const radius = i % 2 === 0 ? 22 : 10;
          const angle = -Math.PI / 2 + (i * Math.PI) / 5;
          points.push(new Phaser.Math.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius - 12));
        }
        g.fillStyle(COLOR_HEX.gold, 1);
        g.fillPoints(points, true);
        g.lineStyle(2.5, 0xa8781b, 0.85);
        g.strokePoints(points, true);
        const label = this.add
          .text(0, 26, 'CIELO', {
            fontFamily: FONT,
            fontSize: '13px',
            fontStyle: 'bold',
            color: COLOR.inkDeep,
          })
          .setOrigin(0.5);
        container.add([g, label]);
      } else {
        const label = this.add
          .text(-size / 2 + 23, -size / 2 + 21, def.label, {
            fontFamily: FONT,
            fontSize: '22px',
            fontStyle: 'bold',
            color: COLOR.inkDeep,
          })
          .setOrigin(0.5);
        container.add([g, label]);
      }
      this.squares.push({ index, label: def.label, x, y, size, container });
    });
  }

  private buildAvatar(profile: ReturnType<typeof requireProfile>): void {
    const look = {
      customization: profile.customization,
      outfit: 'uniform' as const,
      adult: false,
    };
    this.characterSet = ensureCharacterTextures(this, look, profile.characterId);
    this.shadow = this.add
      .ellipse(START_POS.x, START_POS.y + 8, 46, 12, 0x14324e, 0.16)
      .setDepth(2900);
    this.player = this.add
      .sprite(START_POS.x, START_POS.y, idleTexture(this.characterSet, 'down'))
      .setOrigin(0.5, 0.9)
      .setDepth(3000)
      .setScale(0.62);
  }

  private buildHighlight(): void {
    this.highlightG = this.add.graphics();
    this.highlightStar = this.add
      .image(0, -66, 'icon-star')
      .setDisplaySize(26, 26);
    this.highlight = this.add
      .container(this.squares[0]?.x ?? 132, this.squares[0]?.y ?? 338, [
        this.highlightG,
        this.highlightStar,
      ])
      .setDepth(1500);
    if (shouldAnimate()) {
      this.tweens.add({
        targets: this.highlight,
        scale: 1.04,
        duration: 620,
        yoyo: true,
        repeat: -1,
        ease: MOTION.ease.standard,
      });
    }
  }

  private refreshHighlight(): void {
    if (this.progress >= this.squares.length) {
      this.highlight.setVisible(false);
      return;
    }
    const square = this.squares[this.progress];
    this.highlight.setVisible(true).setAlpha(1);
    this.highlight.setPosition(square.x, square.y);
    const half = square.size / 2;
    const g = this.highlightG;
    g.clear();
    g.fillStyle(0xffffff, 0.24);
    g.fillRoundedRect(-half - 7, -half - 7, square.size + 14, square.size + 14, 20);
    g.lineStyle(6, COLOR_HEX.yellow, 1);
    g.strokeRoundedRect(-half - 5, -half - 5, square.size + 10, square.size + 10, 18);
    g.lineStyle(2.5, COLOR_HEX.white, 0.95);
    g.strokeRoundedRect(-half - 9, -half - 9, square.size + 18, square.size + 18, 20);
    this.highlightStar.setPosition(0, -half - 22);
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
      label: `0/${TOTAL_SQUARES}`,
      iconTexture: 'icon-hopscotch',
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
      width: 500,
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
      label: 'Saltar',
      fill: COLOR_HEX.blue,
      textColor: UI.white,
      fontSize: 19,
      onClick: () => this.hopToNext(),
    }).container.setDepth(8000);
  }

  private speakPrompt(): void {
    audio.speakWithFallback(PROMPT, null, 'es-MX');
  }

  private handleTap(x: number, y: number): void {
    if (!this.created || this.exiting || this.phase !== 'idle' || y < 120) return;
    for (const square of this.squares) {
      const half = square.size / 2 + 6;
      if (Math.abs(x - square.x) <= half && Math.abs(y - square.y) <= half) {
        if (square.index === this.progress) this.hopToNext();
        else this.giveHint();
        return;
      }
    }
  }

  private giveHint(): void {
    if (!this.created || this.exiting || this.phase !== 'idle') return;
    audio.playSfx('bounce');
    if (shouldAnimate()) {
      this.highlight.setAlpha(0.35);
      this.tweens.add({
        targets: this.highlight,
        alpha: 1,
        duration: MOTION.duration.fast,
        ease: MOTION.ease.out,
      });
    }
  }

  private hopToNext(): void {
    if (!this.created || this.exiting || this.phase !== 'idle') return;
    if (this.progress >= this.squares.length) return;
    const square = this.squares[this.progress];
    const start = { x: this.pos.x, y: this.pos.y };
    const end = { x: square.x, y: square.y };
    const distance = Phaser.Math.Distance.Between(start.x, start.y, end.x, end.y);
    const arc = 42 + distance * 0.12;

    this.phase = 'hopping';
    this.highlight.setVisible(false);
    audio.playSfx('jump');
    if (shouldAnimate()) {
      this.player.anims.play(`${this.characterSet.key}-walk-down`, true);
    } else {
      this.player.anims.stop();
    }

    const arrive = () => {
      this.player.anims.stop();
      this.player.setTexture(idleTexture(this.characterSet, 'down'));
      this.pos = { x: end.x, y: end.y };
      this.player.setPosition(end.x, end.y);
      this.shadow.setPosition(end.x, end.y + 8).setDisplaySize(46, 12).setAlpha(0.16);
      this.progress += 1;
      this.updateCounter(true);
      if (this.progress >= this.squares.length) {
        this.triggerFinish();
        return;
      }
      this.phase = 'idle';
      this.refreshHighlight();
    };

    if (!shouldAnimate()) {
      arrive();
      return;
    }

    const proxy = { t: 0 };
    this.tweens.add({
      targets: proxy,
      t: 1,
      duration: 380,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        const t = proxy.t;
        const baseY = start.y + (end.y - start.y) * t;
        const x = start.x + (end.x - start.x) * t;
        const height = arc * 4 * t * (1 - t);
        this.player.setPosition(x, baseY - height);
        const scale = Phaser.Math.Clamp(1 - height / 260, 0.55, 1);
        this.shadow.setPosition(x, baseY + 8);
        this.shadow.setDisplaySize(46 * scale, 12 * scale);
        this.shadow.setAlpha(Phaser.Math.Clamp(0.16 * (1 - height / 220), 0.05, 0.16));
      },
      onComplete: () => {
        this.player.setPosition(end.x, end.y);
        arrive();
      },
    });
  }

  private updateCounter(pulse = false): void {
    this.counterPill.setLabel(`${this.progress}/${TOTAL_SQUARES}`);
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
    this.highlight.setVisible(false);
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
    addText(this, 480, 192, '¡Llegaste al cielo!', 34, UI.ink).setDepth(9000);
    addText(this, 480, 250, `Saltaste los ${TOTAL_SQUARES} cuadros de la rayuela.`, 19, UI.ink, {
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
    this.playAccum += delta / 1000;
    if (this.playAccum >= 20) {
      void addPlaytime(this.playerId, this.playAccum);
      this.playAccum = 0;
    }
  }

  private flushPlaytime(): void {
    if (!this.playerId || this.playAccum <= 0) return;
    void addPlaytime(this.playerId, this.playAccum);
    this.playAccum = 0;
  }

  private persistSession(): Promise<void> {
    if (this.sessionSaved || !this.playerId || this.progress <= 0) return Promise.resolve();
    this.sessionSaved = true;
    return recordMinigameSession({
      playerId: this.playerId,
      gameId: this.minigameId,
      area: 'recreacion',
      rounds: Math.max(1, this.progress),
      correct: this.progress,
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
