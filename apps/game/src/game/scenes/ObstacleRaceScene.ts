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

interface ObstacleRaceSceneData {
  fromWorld?: boolean;
  returnZone?: ZoneId;
  returnSpawn?: { x: number; y: number };
  gameId?: string;
}

type ObstacleKind = 'cone' | 'hurdle' | 'box' | 'tire' | 'puddle';

interface Obstacle {
  kind: ObstacleKind;
  x: number;
  width: number;
  height: number;
  visual: Phaser.GameObjects.Container;
  blocker: Phaser.GameObjects.Rectangle;
  collider?: Phaser.Physics.Arcade.Collider;
  passed: boolean;
  bumped: boolean;
}

const TITLE = 'Carrera de obstáculos';
const PROMPT = 'Toca para saltar los obstáculos.';
const VIEW_W = 960;
const VIEW_H = 540;
const PLAYER_X = 190;
const GROUND_Y = 440;
const GRAVITY_Y = 1500;
const JUMP_VELOCITY = -600;
const SCROLL_SPEED = 230;
const FIRST_OBSTACLE_X = 1220;
const FINISH_GAP = 430;
const CLEAN_PASS_MARGIN = 58;
const OBSTACLE_ORDER: ObstacleKind[] = ['cone', 'hurdle', 'puddle', 'box', 'tire', 'hurdle', 'cone', 'box'];
const OBSTACLE_GAPS = [340, 315, 360, 325, 350, 320, 355];
const TOTAL_OBSTACLES = OBSTACLE_ORDER.length;
const OBSTACLE_SPECS: Record<ObstacleKind, { width: number; height: number }> = {
  cone: { width: 34, height: 46 },
  hurdle: { width: 54, height: 44 },
  box: { width: 46, height: 42 },
  tire: { width: 48, height: 40 },
  puddle: { width: 68, height: 14 },
};

export class ObstacleRaceScene extends Phaser.Scene {
  private fromWorld = false;
  private returnZone: ZoneId = 'patio';
  private returnSpawn: { x: number; y: number } = { x: 11.6, y: 12.8 };
  private gameIdParam = 'pt-carrera';
  private minigameId = 'mg-pt-carrera';

  private playerId = '';
  private created = false;
  private exiting = false;
  private sessionSaved = false;
  private sessionStartedAt = 0;
  private playAccum = 0;
  private clearedCount = 0;
  private cleanCount = 0;
  private state: 'running' | 'finishing' | 'finished' = 'running';
  private scrollSpeed = SCROLL_SPEED;
  private travel = 0;
  private obstacles: Obstacle[] = [];

  private characterSet!: CharacterTextureSet;
  private player!: Phaser.Physics.Arcade.Sprite;
  private shadow!: Phaser.GameObjects.Ellipse;
  private blockers!: Phaser.Physics.Arcade.StaticGroup;
  private fenceG!: Phaser.GameObjects.Graphics;
  private laneG!: Phaser.GameObjects.Graphics;
  private finishArch: Phaser.GameObjects.Container | null = null;
  private counterPill!: ReturnType<typeof uiPill>;

  constructor() {
    super('ObstacleRace');
  }

  init(data: ObstacleRaceSceneData): void {
    this.fromWorld = data.fromWorld ?? false;
    this.returnZone = data.returnZone ?? 'patio';
    this.returnSpawn = data.returnSpawn ?? { x: 11.6, y: 12.8 };
    this.gameIdParam = data.gameId ?? 'pt-carrera';
    this.minigameId = `mg-${this.gameIdParam}`;
    this.created = false;
    this.exiting = false;
    this.sessionSaved = false;
    this.sessionStartedAt = 0;
    this.playAccum = 0;
    this.clearedCount = 0;
    this.cleanCount = 0;
    this.state = 'running';
    this.scrollSpeed = SCROLL_SPEED;
    this.travel = 0;
    this.obstacles = [];
    this.finishArch = null;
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
    this.buildPlayer(profile);
    this.buildGround();
    this.blockers = this.physics.add.staticGroup();
    this.buildObstacles();
    this.buildHud();
    this.drawScrollDecor();

    this.input.on(
      'pointerdown',
      (_pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
        if (currentlyOver.length === 0) this.tryJump();
      },
    );
    this.input.keyboard?.on('keydown-SPACE', () => this.tryJump());
    this.input.keyboard?.on('keydown-UP', () => this.tryJump());
    this.input.keyboard?.on('keydown-W', () => this.tryJump());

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
      bg.fillRect(0, index * 67, VIEW_W, 70);
    });
    bg.fillStyle(0xffe08a, 0.28);
    bg.fillCircle(150, 172, 58);
    bg.fillStyle(COLOR_HEX.yellow, 1);
    bg.fillCircle(150, 172, 34);

    bg.fillStyle(0xa8d68f, 1);
    bg.fillEllipse(140, 372, 400, 150);
    bg.fillStyle(0x9bce83, 1);
    bg.fillEllipse(520, 386, 480, 170);
    bg.fillStyle(0xa8d68f, 1);
    bg.fillEllipse(870, 372, 380, 140);

    for (let i = 0; i < 14; i += 1) {
      bg.fillStyle(i % 2 === 0 ? 0x54b274 : 0x47a36a, 1);
      bg.fillCircle(18 + i * 72, 420, 30);
    }

    const cloudA = this.add.graphics().setDepth(1);
    cloudA.fillStyle(COLOR_HEX.white, 0.92);
    cloudA.fillCircle(430, 150, 22);
    cloudA.fillCircle(460, 140, 30);
    cloudA.fillCircle(494, 152, 20);
    cloudA.fillRoundedRect(408, 148, 108, 24, 12);

    const cloudB = this.add.graphics().setDepth(1);
    cloudB.fillStyle(COLOR_HEX.white, 0.8);
    cloudB.fillCircle(720, 190, 17);
    cloudB.fillCircle(746, 182, 25);
    cloudB.fillCircle(776, 192, 17);
    cloudB.fillRoundedRect(702, 188, 94, 22, 11);
    if (shouldAnimate()) {
      this.tweens.add({
        targets: cloudA,
        x: 26,
        duration: MOTION.duration.ambient,
        yoyo: true,
        repeat: -1,
        ease: MOTION.ease.standard,
      });
      this.tweens.add({
        targets: cloudB,
        x: -24,
        duration: MOTION.duration.ambient * 1.2,
        yoyo: true,
        repeat: -1,
        ease: MOTION.ease.standard,
      });
    }

    this.fenceG = this.add.graphics().setDepth(15);

    const track = this.add.graphics().setDepth(30);
    track.fillStyle(0xf3b26b, 1);
    track.fillRect(0, GROUND_Y, VIEW_W, 66);
    track.fillStyle(0xfff9ec, 0.9);
    track.fillRect(0, GROUND_Y, VIEW_W, 4);
    track.fillRect(0, GROUND_Y + 62, VIEW_W, 4);
    track.fillStyle(0x7bb767, 1);
    track.fillRect(0, GROUND_Y + 66, VIEW_W, VIEW_H - GROUND_Y - 66);
    track.fillStyle(0x5da556, 1);
    track.fillRect(0, 522, VIEW_W, 18);
    const flowerColors = [0xffffff, 0xffe08a, 0xf7b8d8];
    for (let i = 0; i < 16; i += 1) {
      track.fillStyle(flowerColors[i % 3], 0.85);
      track.fillCircle(26 + ((i * 157) % 910), 512 + ((i * 37) % 6), 3.5);
    }

    this.laneG = this.add.graphics().setDepth(31);
  }

  private drawScrollDecor(): void {
    const fence = this.fenceG;
    fence.clear();
    const fenceOffset = this.travel % 104;
    for (let i = -1; i < 11; i += 1) {
      const px = i * 104 - fenceOffset + 30;
      fence.fillStyle(0xfff9ec, 0.95);
      fence.fillRoundedRect(px, 398, 9, 44, 4);
      fence.fillStyle(0xd9c9a8, 0.9);
      fence.fillRect(px + 6, 400, 3, 40);
    }
    fence.fillStyle(0xfff9ec, 0.95);
    fence.fillRect(0, 408, VIEW_W, 6);
    fence.fillRect(0, 424, VIEW_W, 6);

    const lane = this.laneG;
    lane.clear();
    const dashOffset = this.travel % 84;
    lane.fillStyle(0xfff9ec, 0.85);
    for (let x = -dashOffset; x < VIEW_W + 84; x += 84) {
      lane.fillRoundedRect(x, GROUND_Y + 29, 46, 6, 3);
    }
  }

  private buildPlayer(profile: ReturnType<typeof requireProfile>): void {
    const look = {
      customization: profile.customization,
      outfit: 'uniform' as const,
      adult: false,
    };
    this.characterSet = ensureCharacterTextures(this, look, profile.characterId);
    this.shadow = this.add.ellipse(PLAYER_X, GROUND_Y + 2, 50, 12, 0x14324e, 0.16).setDepth(2900);
    this.player = this.physics.add
      .sprite(PLAYER_X, GROUND_Y - 50, idleTexture(this.characterSet, 'right'))
      .setOrigin(0.5, 0.9)
      .setDepth(3000)
      .setScale(0.6);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(44, 34);
    body.setOffset(42, 134);
    body.setGravityY(GRAVITY_Y);
    body.setMaxVelocity(0, 1500);
    this.player.anims.play(`${this.characterSet.key}-walk-side`, true);
  }

  private buildGround(): void {
    const ground = this.add.rectangle(480, GROUND_Y + 220, 1400, 440, 0xff0000, 0);
    const solids = this.physics.add.staticGroup();
    solids.add(ground);
    this.physics.add.collider(this.player, ground);
  }

  private buildObstacles(): void {
    const kinds = [...OBSTACLE_ORDER];
    Phaser.Utils.Array.Shuffle(kinds);
    let x = FIRST_OBSTACLE_X;
    kinds.forEach((kind, index) => {
      if (index > 0) x += OBSTACLE_GAPS[(index - 1) % OBSTACLE_GAPS.length];
      this.spawnObstacle(kind, x);
    });
    this.finishArch = this.buildFinishArch(x + FINISH_GAP);
  }

  private spawnObstacle(kind: ObstacleKind, x: number): void {
    const spec = OBSTACLE_SPECS[kind];
    const visual = this.add.container(x, GROUND_Y).setDepth(2500);
    const g = this.add.graphics();
    this.paintObstacle(g, kind);
    visual.add(g);

    const hitW = Math.max(12, spec.width * 0.84);
    const hitH = Math.max(10, spec.height * 0.9);
    const blocker = this.add.rectangle(x, GROUND_Y - hitH / 2, hitW, hitH, 0xff0000, 0);
    this.blockers.add(blocker);
    const obstacle: Obstacle = {
      kind,
      x,
      width: spec.width,
      height: spec.height,
      visual,
      blocker,
      passed: false,
      bumped: false,
    };
    obstacle.collider = this.physics.add.overlap(this.player, blocker, () =>
      this.bumpObstacle(obstacle),
    );
    this.obstacles.push(obstacle);
  }

  private paintObstacle(g: Phaser.GameObjects.Graphics, kind: ObstacleKind): void {
    switch (kind) {
      case 'cone': {
        g.fillStyle(0xc9562c, 0.25);
        g.fillEllipse(0, 0, 44, 10);
        g.fillStyle(0xf47a3c, 1);
        g.fillTriangle(-13, -4, 13, -4, 0, -44);
        g.fillStyle(0xfff9ec, 0.95);
        g.fillPoints([
          new Phaser.Math.Vector2(-9.5, -22),
          new Phaser.Math.Vector2(9.5, -22),
          new Phaser.Math.Vector2(6.5, -32),
          new Phaser.Math.Vector2(-6.5, -32),
        ]);
        g.lineStyle(2.5, 0xc9562c, 0.9);
        g.strokeTriangle(-13, -4, 13, -4, 0, -44);
        g.fillStyle(0xd9622e, 1);
        g.fillRoundedRect(-18, -6, 36, 8, 4);
        break;
      }
      case 'hurdle': {
        g.fillStyle(0x14324e, 0.14);
        g.fillEllipse(0, 0, 58, 10);
        g.fillStyle(0xfff9ec, 1);
        g.fillRoundedRect(-26, -42, 7, 42, 3);
        g.fillRoundedRect(19, -42, 7, 42, 3);
        g.fillStyle(0xd9c9a8, 1);
        g.fillRect(-21, -40, 2, 38);
        g.fillRect(24, -40, 2, 38);
        g.fillStyle(0xe85d5d, 1);
        g.fillRoundedRect(-27, -44, 54, 12, 5);
        g.fillStyle(0xfff9ec, 0.95);
        g.fillRect(-13, -44, 8, 12);
        g.fillRect(5, -44, 8, 12);
        break;
      }
      case 'box': {
        g.fillStyle(0x14324e, 0.14);
        g.fillEllipse(0, 0, 50, 10);
        g.fillStyle(0xc98d55, 1);
        g.fillRoundedRect(-23, -42, 46, 42, 5);
        g.fillStyle(0xe9c58f, 1);
        g.fillRect(-4, -42, 8, 42);
        g.lineStyle(2.5, 0x9c6a3a, 0.9);
        g.strokeRoundedRect(-23, -42, 46, 42, 5);
        g.lineBetween(-23, -30, 23, -30);
        break;
      }
      case 'tire': {
        g.fillStyle(0x14324e, 0.14);
        g.fillEllipse(0, 0, 52, 10);
        g.fillStyle(0x3d4451, 1);
        g.fillCircle(0, -22, 22);
        g.fillStyle(0x57606f, 1);
        g.fillCircle(0, -22, 17);
        g.fillStyle(0xf6e7c8, 1);
        g.fillCircle(0, -22, 9);
        g.fillStyle(0x3d4451, 1);
        g.fillCircle(0, -22, 3.5);
        break;
      }
      case 'puddle': {
        g.fillStyle(0x6fbfe8, 0.92);
        g.fillEllipse(0, -6, 68, 14);
        g.fillStyle(0xffffff, 0.55);
        g.fillEllipse(-12, -8, 22, 4);
        g.fillStyle(0x4fa6d8, 0.85);
        g.fillEllipse(14, -4, 18, 4);
        break;
      }
    }
  }

  private buildFinishArch(x: number): Phaser.GameObjects.Container {
    const g = this.add.graphics();
    g.fillStyle(0x14324e, 0.16);
    g.fillEllipse(0, 2, 230, 16);
    g.fillStyle(0x1d6fd1, 1);
    g.fillRoundedRect(-92, -168, 22, 168, 8);
    g.fillRoundedRect(70, -168, 22, 168, 8);
    g.fillStyle(0xffffff, 0.28);
    g.fillRect(-88, -160, 5, 152);
    g.fillRect(74, -160, 5, 152);
    g.fillStyle(COLOR_HEX.gold, 1);
    g.fillRoundedRect(-104, -206, 208, 52, 16);
    g.fillStyle(0xfff9ec, 1);
    g.fillRoundedRect(-98, -200, 196, 40, 12);
    g.fillStyle(0xffd15c, 1);
    g.fillTriangle(-92, -206, -92, -232, -62, -218);
    g.fillStyle(0xe85d5d, 1);
    g.fillTriangle(92, -206, 92, -232, 62, -218);
    const label = this.add
      .text(0, -180, 'META', {
        fontFamily: FONT,
        fontSize: '30px',
        fontStyle: 'bold',
        color: COLOR.inkDeep,
      })
      .setOrigin(0.5);
    return this.add.container(x, GROUND_Y, [g, label]).setDepth(2400);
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
      label: `0/${TOTAL_OBSTACLES}`,
      iconTexture: 'icon-run',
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
      width: 470,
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
      onClick: () => this.tryJump(),
    }).container.setDepth(8000);
  }

  private speakPrompt(): void {
    audio.speakWithFallback(PROMPT, null, 'es-MX');
  }

  private tryJump(): void {
    if (!this.created || this.exiting || this.state !== 'running') return;
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (!(body.blocked.down || body.touching.down)) return;
    body.setVelocityY(JUMP_VELOCITY);
    this.player.anims.stop();
    this.player.setTexture(this.characterSet.side[2]);
    audio.playSfx('jump');
  }

  private bumpObstacle(obstacle: Obstacle): void {
    if (obstacle.bumped || obstacle.passed || this.exiting || this.state !== 'running') return;
    obstacle.bumped = true;
    obstacle.passed = true;
    const index = this.obstacles.indexOf(obstacle);
    if (index >= 0) this.obstacles.splice(index, 1);

    this.clearedCount += 1;
    this.updateCounter(true);

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setVelocityY(-250);
    this.player.anims.stop();
    this.player.setTexture(this.characterSet.side[2]);

    audio.playSfx('pop');
    this.spawnDust(obstacle.x, GROUND_Y - 16);

    obstacle.collider?.destroy();
    obstacle.blocker.destroy();

    if (shouldAnimate()) {
      this.tweens.add({
        targets: obstacle.visual,
        x: obstacle.visual.x + 64,
        y: GROUND_Y - 92,
        angle: obstacle.kind === 'puddle' ? 0 : Phaser.Math.Between(-40, 40),
        alpha: 0,
        duration: MOTION.duration.feedback + 90,
        ease: MOTION.ease.out,
        onComplete: () => obstacle.visual.destroy(),
      });
    } else {
      obstacle.visual.destroy();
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

  private updateCounter(pulse = false): void {
    this.counterPill.setLabel(`${this.clearedCount}/${TOTAL_OBSTACLES}`);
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

  private moveObstacles(dx: number): void {
    for (let i = this.obstacles.length - 1; i >= 0; i -= 1) {
      const obstacle = this.obstacles[i];
      obstacle.x -= dx;
      obstacle.visual.x = obstacle.x;
      obstacle.blocker.x = obstacle.x;
      (obstacle.blocker.body as Phaser.Physics.Arcade.StaticBody).updateFromGameObject();

      if (!obstacle.passed && obstacle.x < PLAYER_X - CLEAN_PASS_MARGIN) {
        obstacle.passed = true;
        this.clearedCount += 1;
        this.cleanCount += 1;
        this.updateCounter(true);
        audio.playSfx('correct');
      }
      if (obstacle.x < -120) {
        obstacle.collider?.destroy();
        obstacle.blocker.destroy();
        obstacle.visual.destroy();
        this.obstacles.splice(i, 1);
      }
    }
  }

  private triggerFinish(): void {
    if (this.state !== 'running' || this.exiting) return;
    this.state = 'finishing';
    audio.playSfx('celebrate');
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (body.blocked.down || body.touching.down) {
      body.setVelocityY(-330);
      this.player.anims.stop();
      this.player.setTexture(this.characterSet.side[2]);
    }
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
    if (this.exiting || this.state !== 'finishing') return;
    this.state = 'finished';
    this.scrollSpeed = 0;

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
    addText(this, 480, 192, '¡Llegaste a la meta!', 34, UI.ink).setDepth(9000);
    const detail =
      this.cleanCount >= TOTAL_OBSTACLES
        ? `¡Saltaste los ${TOTAL_OBSTACLES} obstáculos sin tocar ninguno!`
        : `Pasaste los ${TOTAL_OBSTACLES} obstáculos. ¡Intenta saltarlos todos!`;
    addText(this, 480, 250, detail, 19, UI.ink, { bold: false, wrap: 480 }).setDepth(9000);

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

    if (this.state === 'finishing') {
      this.scrollSpeed = Math.max(0, this.scrollSpeed - 650 * dt);
    }
    const dx = this.state === 'finished' ? 0 : this.scrollSpeed * dt;
    if (dx > 0) {
      this.travel += dx;
      this.drawScrollDecor();
      this.moveObstacles(dx);
      if (this.finishArch) {
        this.finishArch.x -= dx;
        if (this.state === 'running' && this.finishArch.x <= PLAYER_X + 44) {
          this.triggerFinish();
        }
      }
    }

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const grounded = body.blocked.down || body.touching.down;
    const moving =
      this.state === 'running' || (this.state === 'finishing' && this.scrollSpeed > 70);
    if (moving) {
      if (grounded) this.player.anims.play(`${this.characterSet.key}-walk-side`, true);
    } else if (grounded) {
      this.player.anims.stop();
      this.player.setTexture(idleTexture(this.characterSet, 'right'));
    }

    const airHeight = Math.max(0, GROUND_Y - body.bottom);
    this.shadow.setScale(Phaser.Math.Clamp(1 - airHeight / 260, 0.55, 1));
    this.shadow.setAlpha(Phaser.Math.Clamp(0.16 * (1 - airHeight / 220), 0.05, 0.16));
  }

  private flushPlaytime(): void {
    if (!this.playerId || this.playAccum <= 0) return;
    void addPlaytime(this.playerId, this.playAccum);
    this.playAccum = 0;
  }

  private persistSession(): Promise<void> {
    if (this.sessionSaved || !this.playerId || this.clearedCount <= 0) return Promise.resolve();
    this.sessionSaved = true;
    return recordMinigameSession({
      playerId: this.playerId,
      gameId: this.minigameId,
      area: 'recreacion',
      rounds: Math.max(1, this.clearedCount),
      correct: this.cleanCount,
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
