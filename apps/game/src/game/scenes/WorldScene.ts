import Phaser from 'phaser';
import { COLOR, COLOR_HEX, MOTION } from '@aventura/design-tokens';
import {
  addPlaytime,
  getInventory,
  getMissionViews,
  getProfile,
  getSettings,
  recordMinigameSession,
  registerTalkForMissions,
  updateSettings,
} from '@aventura/data-store';
import type { MissionView } from '@aventura/data-store';
import {
  ACTIVITY_BY_ID,
  HIDDEN_OBJECTS,
  HIDDEN_OBJECT_BY_ID,
  ITEM_BY_ID,
  MAPS,
  MISSIONS,
  NPCS,
  PATIO_GAME_BY_ID,
} from '@aventura/game-data';
import type { GameMap, MapPoint, ZoneId } from '@aventura/game-data';
import type { PlayerProfile, Settings } from '@aventura/shared-types';
import { ensureCharacterTextures, idleTexture, portraitTexture } from '../art/characters';
import type { CharacterTextureSet } from '../art/characters';
import { ZONE_BACKGROUNDS } from '../art/backgrounds';
import type { ZoneBackground } from '../art/backgrounds';
import { audio } from '../audio';
import { iconTextureKey } from '../../icons';
import { characterDataUrl, lookFor } from '../../story/avatar';
import {
  closeStories,
  isStoriesOpen,
  openStories as openStoryOverlay,
} from '../../story/overlay';
import { configureMotion, FADE, motionDuration, shouldAnimate } from '../motion';
import {
  collectHideSeekObject,
  endHideSeek,
  getHideSeekSession,
  startHideSeek,
} from '../hideSeek';
import {
  appState,
  loadPosition,
  requireProfile,
  savePosition,
  setCurrentProfile,
} from '../state';
import {
  addPanel,
  addText,
  areaColor,
  DialogueBox,
  FONT,
  fitTextHeight,
  formatSeconds,
  Modal,
  Toast,
  uiButton,
  uiIconButton,
  uiPill,
  UI,
  UI_HEX,
} from '../ui';

const TILE = 48;

interface WorldData {
  zone?: ZoneId;
  spawn?: { x: number; y: number };
}

type InteractKind = 'npc' | 'door' | 'activity' | 'info' | 'story' | 'game' | 'find';

interface Interactable {
  id: string;
  kind: InteractKind;
  x: number;
  y: number;
  radius: number;
  label: string;
  npcId?: string;
  point?: MapPoint;
  /** Objeto oculto de PT-06 «El escondite». */
  hiddenId?: string;
}

type Facing = 'down' | 'up' | 'left' | 'right';

// Muestra la pista de controles solo la primera vez por perfil y sesión.
const hintShownFor = new Set<string>();

export class WorldScene extends Phaser.Scene {
  private profile!: PlayerProfile;
  private zone!: ZoneId;
  private map!: GameMap;
  private spawnPoint!: { x: number; y: number };
  private background: ZoneBackground | null = null;

  private player!: Phaser.Physics.Arcade.Sprite;
  private characterSet!: CharacterTextureSet;
  private facing: Facing = 'down';
  private walls!: Phaser.Physics.Arcade.StaticGroup;
  private obstacles!: Phaser.Physics.Arcade.StaticGroup;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<string, Phaser.Input.Keyboard.Key>;
  private actionKey!: Phaser.Input.Keyboard.Key;
  private mapKey!: Phaser.Input.Keyboard.Key;
  private journalKey!: Phaser.Input.Keyboard.Key;
  private escapeKey!: Phaser.Input.Keyboard.Key;

  private interactables: Interactable[] = [];
  private nearest: Interactable | null = null;
  private prompt!: Phaser.GameObjects.Container;
  private promptText!: Phaser.GameObjects.Text;
  private interactButton!: Phaser.GameObjects.Container;
  private joystickThumb!: Phaser.GameObjects.Graphics;
  private joystickPointer: number | null = null;
  private joystickX = 0;
  private joystickY = 0;

  private dialogue!: DialogueBox;
  private modal!: Modal;
  private toast!: Toast;

  private starText!: Phaser.GameObjects.Text;
  private starIcon!: Phaser.GameObjects.Image;
  private missionText!: Phaser.GameObjects.Text;
  private missionGoalText!: Phaser.GameObjects.Text;
  private missionIcon!: Phaser.GameObjects.Image;
  private soundIcon!: Phaser.GameObjects.Image;
  private settings: Settings | null = null;

  private transitioning = false;
  private playAccum = 0;
  private saveAccum = 0;
  private guideMarker: Phaser.GameObjects.Container | null = null;
  private hiddenVisuals = new Map<string, Phaser.GameObjects.Container>();
  private hideHud!: Phaser.GameObjects.Container;
  private hideText!: Phaser.GameObjects.Text;
  private hideExitButton!: Phaser.GameObjects.Container;

  constructor() {
    super('World');
  }

  init(data: WorldData): void {
    this.zone = data.zone ?? appState.position.zone;
    if (!MAPS[this.zone]) this.zone = 'exterior';
    this.spawnPoint = data.spawn ?? { ...MAPS[this.zone].spawn };
    this.interactables = [];
    this.nearest = null;
    this.transitioning = false;
    this.playAccum = 0;
    this.saveAccum = 0;
    this.joystickPointer = null;
    this.joystickX = 0;
    this.joystickY = 0;
    this.toast?.hide();
    this.guideMarker = null;
    this.hiddenVisuals.clear();
  }

  preload(): void {
    // Una sola pintura viva a la vez: libera las demás y carga la de esta zona.
    for (const [zone, background] of Object.entries(ZONE_BACKGROUNDS) as Array<
      [ZoneId, ZoneBackground]
    >) {
      if (zone !== this.zone && this.textures.exists(background.key)) {
        this.textures.remove(background.key);
      }
    }
    const background = ZONE_BACKGROUNDS[this.zone];
    if (!background || this.textures.exists(background.key)) return;
    const url = new URL(`assets/backgrounds/${background.file}`, document.baseURI).toString();
    this.load.image(background.key, url);
  }

  create(): void {
    try {
      this.profile = requireProfile();
    } catch {
      this.scene.start('Title');
      return;
    }
    this.map = MAPS[this.zone];
    this.cameras.main.fadeIn(motionDuration(MOTION.duration.enter), FADE.r, FADE.g, FADE.b);
    this.cameras.main.setBounds(0, 0, this.map.width * TILE, this.map.height * TILE);
    this.physics.world.setBounds(0, 0, this.map.width * TILE, this.map.height * TILE);

    this.buildBackground();
    this.buildTiles();
    this.buildWalls();
    this.buildTopBarrier();
    this.obstacles = this.physics.add.staticGroup();
    this.buildProps();
    this.buildPoints();
    this.buildNpcs();
    this.buildPlayer();
    this.buildInput();
    this.buildHud();
    this.buildHideHud();
    this.buildHiddenObjects();
    this.dialogue = new DialogueBox(this);
    this.modal = new Modal(this);
    this.toast = new Toast(this, { y: 410, maxWidth: 600 });
    this.buildPrompt();
    this.refreshHideHud();

    this.physics.add.collider(this.player, this.walls);
    this.physics.add.collider(this.player, this.obstacles);

    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.setDeadzone(150, 90);

    savePosition(this.profile.id, { zone: this.zone, spawn: { ...this.spawnPoint } });
    void this.refreshHud();
    void this.loadSettings();

    this.showZoneName();

    if (!this.profile.flags.evaluationCompleted) {
      this.time.delayedCall(1300, () =>
        this.showToast('Habla con la directora Ceci para tu prueba divertida'),
      );
    } else if (!hintShownFor.has(this.profile.id)) {
      hintShownFor.add(this.profile.id);
      this.time.delayedCall(2400, () => {
        if (this.scene.isActive()) {
          this.showToast('Muévete con las flechas o el joystick · E para interactuar');
        }
      });
    }

    this.events.on('resume', this.handleResume);
    this.events.once('shutdown', this.handleShutdown);
  }

  private buildBackground(): void {
    const background = ZONE_BACKGROUNDS[this.zone];
    if (!background || !this.textures.exists(background.key)) return;
    this.background = background;
    this.add
      .image(0, 0, background.key)
      .setOrigin(0, 0)
      .setDisplaySize(this.map.width * TILE, this.map.height * TILE)
      .setDepth(-20);
  }

  private buildTiles(): void {
    if (this.background) return;
    const zoneFloor = this.zone === 'patio' ? 'tile-patio' : this.zone === 'exterior' ? 'tile-grass' : 'tile-floor';
    for (let row = 0; row < this.map.height; row += 1) {
      for (let col = 0; col < this.map.width; col += 1) {
        const tile = this.map.tiles[row][col];
        let texture: string;
        if (tile === '#') continue;
        if (tile === ',') texture = 'tile-pavement';
        else if (tile === 'b') texture = 'tile-patio';
        else if (tile === 'f') texture = 'tile-floor';
        else if (tile === 'd') texture = 'tile-threshold';
        else if (tile === '.') texture = 'tile-grass';
        else texture = zoneFloor;
        const image = this.add.image(col * TILE + TILE / 2, row * TILE + TILE / 2, texture);
        image.setDepth(0);
      }
    }
  }

  private buildWalls(): void {
    this.walls = this.physics.add.staticGroup();
    for (let row = 0; row < this.map.height; row += 1) {
      for (let col = 0; col < this.map.width; col += 1) {
        if (this.map.tiles[row][col] !== '#') continue;
        const wall = this.walls.create(col * TILE + TILE / 2, row * TILE + TILE / 2, 'tile-wall');
        wall.setDepth(1);
        if (this.background) wall.setVisible(false);
      }
    }
  }

  private buildTopBarrier(): void {
    const background = this.background;
    if (!background) return;
    const height = Math.min(background.topBarrierTiles, this.map.height - 2) * TILE;
    const width = this.map.width * TILE;
    const barrier = this.walls.create(width / 2, height / 2, 'tile-wall');
    barrier.setVisible(false);
    barrier.setDisplaySize(width, height);
    barrier.refreshBody();
  }

  private buildProps(): void {
    const textureByKind: Record<string, string> = {
      tree: 'prop-tree',
      planter: 'prop-planter',
      bench: 'prop-bench',
      slide: 'prop-slide',
      swings: 'prop-swings',
      bookshelf: 'prop-bookshelf',
      desk: 'prop-desk',
      rug: 'prop-rug',
      sign: 'prop-sign',
      fountain: 'prop-fountain',
      stairs: 'prop-stairs',
      playhouse: 'prop-playhouse',
      'stairs-sign': 'prop-stairs-sign',
    };
    this.map.props.forEach((prop) => {
      const px = prop.x * TILE;
      const py = prop.y * TILE;
      const texture = textureByKind[prop.kind];
      if (!texture) return;
      const image = this.add
        .image(px, py, texture)
        .setOrigin(0.5, 0.92)
        // Tapete y escalera son decales del piso: siempre debajo de props y
        // personajes para poder caminar sobre ellos sin quedar escondido.
        .setDepth(prop.kind === 'rug' || prop.kind === 'stairs' ? 2 : py);
      if (prop.scale) image.setScale(prop.scale);
      if (prop.kind === 'rug') image.setAlpha(0.96);
      if (!prop.solid) return;
      const width = Math.min(76, Math.max(28, image.displayWidth * 0.55));
      const height = Math.min(24, Math.max(12, image.displayHeight * 0.2));
      const blocker = this.add.rectangle(px, py - 6, width, height, 0xff0000, 0);
      this.obstacles.add(blocker);
    });
  }

  private buildPoints(): void {
    this.map.points.forEach((point) => {
      const px = point.x * TILE;
      const py = point.y * TILE;
      if (point.kind === 'door') {
        const hasStairs = this.map.props.some(
          (prop) =>
            prop.kind === 'stairs' &&
            Math.abs(prop.x - point.x) < 0.7 &&
            Math.abs(prop.y - point.y) < 0.7,
        );
        // Las salidas del borde inferior se marcan con un tapete: una puerta
        // de pie ahí flotaría sobre el piso.
        const atBottomEdge = point.y > this.map.height - 1.5;
        if (point.hideDoorSprite || hasStairs) {
          // La puerta o la escalera ya están pintadas en el fondo.
        } else if (point.showDoorSprite) {
          // Salida de un salón: marco en la pared del frente con la puerta azul.
          const frame = this.add.graphics();
          frame.fillStyle(COLOR_HEX.inkDeep, 0.1);
          frame.fillEllipse(px, py + 4, 74, 14);
          frame.fillStyle(COLOR_HEX.cream, 1);
          frame.fillRoundedRect(px - 38, py - 84, 76, 92, 10);
          frame.lineStyle(3, COLOR_HEX.gold, 0.5);
          frame.strokeRoundedRect(px - 38, py - 84, 76, 92, 10);
          frame.setDepth(py + 1);
          this.add.image(px, py + 2, 'prop-door').setOrigin(0.5, 0.95).setDepth(py + 2);
        } else if (atBottomEdge) {
          const mat = this.add.graphics();
          mat.fillStyle(COLOR_HEX.cream, 0.96);
          mat.fillRoundedRect(px - 58, py - 34, 116, 36, 12);
          mat.lineStyle(3, COLOR_HEX.gold, 0.9);
          mat.strokeRoundedRect(px - 58, py - 34, 116, 36, 12);
          mat.setDepth(py + 1);
          this.add
            .text(px, py - 16, 'Salida', {
              fontFamily: FONT,
              fontSize: '16px',
              fontStyle: 'bold',
              color: COLOR.inkDeep,
            })
            .setOrigin(0.5)
            .setDepth(py + 2);
        } else {
          this.add.image(px, py + 6, 'prop-door').setOrigin(0.5, 0.9).setDepth(py + 2);
        }
        this.interactables.push({
          id: point.id,
          kind: 'door',
          x: px,
          y: py,
          radius: 78,
          label: point.label,
          point,
        });
      } else if (point.kind === 'activity') {
        const area = ACTIVITY_BY_ID[point.activityIds?.[0] ?? '']?.area ?? 'lectura';
        const color = areaColor(area);
        const pad = this.add.graphics();
        pad.fillStyle(color, 0.22);
        pad.fillCircle(px, py + 8, 36);
        pad.lineStyle(3, color, 0.85);
        pad.strokeCircle(px, py + 8, 36);
        pad.setDepth(py - 1);

        const star = this.add.image(px, py - 54, 'marker-star').setDepth(py + 2);
        if (shouldAnimate()) {
          this.tweens.add({
            targets: star,
            y: py - 64,
            scale: 1.1,
            angle: 8,
            duration: MOTION.duration.bob,
            yoyo: true,
            repeat: -1,
            ease: MOTION.ease.standard,
          });
        }

        const bubble = this.add.graphics();
        bubble.fillStyle(COLOR_HEX.white, 0.95);
        bubble.fillCircle(px, py - 58, 27);
        bubble.lineStyle(3, color, 0.9);
        bubble.strokeCircle(px, py - 58, 27);
        bubble.setDepth(py + 1);

        this.add
          .image(px, py - 58, iconTextureKey(point.icon ?? 'star'))
          .setDisplaySize(30, 30)
          .setDepth(py + 3);

        this.add
          .text(px, py + 34, point.label, {
            fontFamily: FONT,
            fontSize: '14px',
            fontStyle: 'bold',
            color: UI.ink,
            backgroundColor: COLOR.cream,
            padding: { x: 9, y: 4 },
          })
          .setOrigin(0.5)
          .setDepth(py + 3);

        this.interactables.push({
          id: point.id,
          kind: 'activity',
          x: px,
          y: py,
          radius: 88,
          label: point.label,
          point,
        });
      } else if (point.kind === 'game') {
        const color = COLOR_HEX.blue;
        const pad = this.add.graphics();
        pad.fillStyle(color, 0.22);
        pad.fillCircle(px, py + 8, 36);
        pad.lineStyle(3, color, 0.85);
        pad.strokeCircle(px, py + 8, 36);
        pad.setDepth(py - 1);

        const star = this.add.image(px, py - 54, 'marker-star').setDepth(py + 2);
        if (shouldAnimate()) {
          this.tweens.add({
            targets: star,
            y: py - 64,
            scale: 1.1,
            angle: 8,
            duration: MOTION.duration.bob,
            yoyo: true,
            repeat: -1,
            ease: MOTION.ease.standard,
          });
        }

        const bubble = this.add.graphics();
        bubble.fillStyle(COLOR_HEX.white, 0.95);
        bubble.fillCircle(px, py - 58, 27);
        bubble.lineStyle(3, color, 0.9);
        bubble.strokeCircle(px, py - 58, 27);
        bubble.setDepth(py + 1);

        this.add
          .image(px, py - 58, iconTextureKey(point.icon ?? 'bubble'))
          .setDisplaySize(30, 30)
          .setDepth(py + 3);

        this.add
          .text(px, py + 34, point.label, {
            fontFamily: FONT,
            fontSize: '14px',
            fontStyle: 'bold',
            color: UI.ink,
            backgroundColor: COLOR.cream,
            padding: { x: 9, y: 4 },
          })
          .setOrigin(0.5)
          .setDepth(py + 3);

        this.interactables.push({
          id: point.id,
          kind: 'game',
          x: px,
          y: py,
          radius: 88,
          label: point.label,
          point,
        });
      } else if (point.kind === 'story') {
        // El Cuentacuentos es un easter egg: no dibuja nada y se descubre con
        // el aviso de interacción al caminar cerca. Los clásicos muestran solo
        // el libro flotante, sin texto.
        if (!point.hidden) {
          const bubble = this.add.graphics();
          bubble.fillStyle(COLOR_HEX.white, 0.92);
          bubble.fillCircle(px, py - 26, 20);
          bubble.setDepth(py + 1);
          const icon = this.add
            .image(px, py - 26, iconTextureKey(point.icon ?? 'book'))
            .setDisplaySize(24, 24)
            .setDepth(py + 2);
          if (shouldAnimate()) {
            this.tweens.add({
              targets: icon,
              y: py - 31,
              duration: MOTION.duration.bob,
              yoyo: true,
              repeat: -1,
              ease: MOTION.ease.standard,
            });
          }
          if (!point.hideLabel) {
            this.add
              .text(px, py + 34, point.label, {
                fontFamily: FONT,
                fontSize: '14px',
                fontStyle: 'bold',
                color: UI.ink,
                backgroundColor: COLOR.cream,
                padding: { x: 9, y: 4 },
              })
              .setOrigin(0.5)
              .setDepth(py + 3);
          }
        }

        this.interactables.push({
          id: point.id,
          kind: 'story',
          x: px,
          y: py,
          // Ambos libreros exigen acercarse: el radio es menor que el de las
          // estaciones de actividad para no robar interacción al salón.
          radius: 56,
          label: point.label,
          point,
        });
      } else {
        const bubble = this.add.graphics();
        bubble.fillStyle(COLOR_HEX.white, 0.92);
        bubble.fillCircle(px, py - 26, 20);
        bubble.setDepth(py + 1);
        const icon = this.add
          .image(px, py - 26, iconTextureKey(point.icon ?? 'sign'))
          .setDisplaySize(24, 24)
          .setDepth(py + 2);
        if (shouldAnimate()) {
          this.tweens.add({
            targets: icon,
            y: py - 31,
            duration: MOTION.duration.bob,
            yoyo: true,
            repeat: -1,
            ease: MOTION.ease.standard,
          });
        }
        this.interactables.push({
          id: point.id,
          kind: 'info',
          x: px,
          y: py,
          radius: 76,
          label: point.label,
          point,
        });
      }
    });
  }

  private buildNpcs(): void {
    this.map.npcs.forEach((placement) => {
      const npc = NPCS[placement.npcId];
      if (!npc) return;
      const set = ensureCharacterTextures(this, npc.look);
      const px = placement.x * TILE;
      const py = placement.y * TILE;
      // Las texturas se generan al doble de resolución; 0.5 restaura el tamaño.
      const scale = (npc.look.adult ? 1.12 : 0.98) * 0.5;
      const sprite = this.add
        .image(px, py, idleTexture(set, 'down'))
        .setOrigin(0.5, 0.9)
        .setDepth(py)
        .setScale(scale);
      sprite.setFlipX(px > this.map.width * TILE * 0.5);
      if (shouldAnimate()) {
        this.tweens.add({
          targets: sprite,
          y: py - 1.5,
          duration: MOTION.duration.bob + (placement.x % 3) * 180,
          yoyo: true,
          repeat: -1,
          ease: MOTION.ease.standard,
        });
      }

      if (npc.name) {
        this.add
          .text(px, py - 108, npc.name, {
            fontFamily: FONT,
            fontSize: '14px',
            fontStyle: 'bold',
            color: UI.ink,
            backgroundColor: COLOR.cream,
            padding: { x: 8, y: 3 },
          })
          .setOrigin(0.5)
          .setDepth(py + 2);
      }

      const blocker = this.add.rectangle(px, py - 8, 24, 12, 0xff0000, 0);
      this.obstacles.add(blocker);

      this.interactables.push({
        id: `npc-${npc.id}`,
        kind: 'npc',
        x: px,
        y: py,
        radius: 40,
        label: npc.name ? `Hablar con ${npc.name}` : `Hablar con ${npc.role === 'Alumna' ? 'una alumna' : 'un alumno'}`,
        npcId: npc.id,
      });

      if (npc.id === 'ceci' && !this.profile.flags.evaluationCompleted) {
        const marker = this.add.container(px + 30, py - 118).setDepth(py + 5);
        const bubble = this.add.graphics();
        bubble.fillStyle(COLOR_HEX.yellow, 1);
        bubble.fillCircle(0, 0, 15);
        bubble.lineStyle(2, COLOR_HEX.white, 0.9);
        bubble.strokeCircle(0, 0, 15);
        const bang = this.add
          .text(0, -1, '!', {
            fontFamily: FONT,
            fontSize: '22px',
            fontStyle: 'bold',
            color: UI.ink,
          })
          .setOrigin(0.5);
        marker.add([bubble, bang]);
        if (shouldAnimate()) {
          this.tweens.add({
            targets: marker,
            y: py - 126,
            duration: MOTION.duration.float,
            yoyo: true,
            repeat: -1,
            ease: MOTION.ease.standard,
          });
        }
        this.guideMarker = marker;
      }
    });
  }

  private buildPlayer(): void {
    const look = {
      customization: this.profile.customization,
      outfit: 'uniform' as const,
      adult: false,
    };
    this.characterSet = ensureCharacterTextures(this, look, this.profile.characterId);
    const px = this.spawnPoint.x * TILE;
    const py = this.spawnPoint.y * TILE;
    this.player = this.physics.add
      .sprite(px, py, idleTexture(this.characterSet, 'down'))
      .setOrigin(0.5, 0.9)
      .setDepth(py)
      .setScale(0.5);
    this.player.setCollideWorldBounds(true);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    // Tamaño y desplazamiento se expresan en píxeles de la textura (128x176).
    body.setSize(44, 32);
    body.setOffset(42, 136);
    this.player.setMaxVelocity(240, 240);
    this.facing = 'down';
  }

  private buildInput(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) return;
    this.cursors = keyboard.createCursorKeys();
    this.wasd = keyboard.addKeys('W,A,S,D') as Record<string, Phaser.Input.Keyboard.Key>;
    this.actionKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.mapKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.M);
    this.journalKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.J);
    this.escapeKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
  }

  private buildHud(): void {
    const hud = this.add.container(0, 0).setScrollFactor(0).setDepth(10000);

    const profilePanel = addPanel(this, 20, 18, 300, 64, {
      fill: UI_HEX.cream,
      alpha: 0.97,
      radius: 20,
      stroke: COLOR_HEX.gold,
    });
    const avatar = this.add.image(54, 50, idleTexture(this.characterSet, 'down')).setScale(0.31);
    const nameText = this.add
      .text(92, 36, this.profile.nickname, {
        fontFamily: FONT,
        fontSize: '19px',
        fontStyle: 'bold',
        color: UI.ink,
      })
      .setOrigin(0, 0.5);
    this.starIcon = this.add.image(96, 58, 'icon-star').setDisplaySize(16, 16);
    this.starText = this.add
      .text(110, 58, '0', {
        fontFamily: FONT,
        fontSize: '15px',
        fontStyle: 'bold',
        color: COLOR.yellowDeep,
      })
      .setOrigin(0, 0.5);
    hud.add([profilePanel, avatar, nameText, this.starIcon, this.starText]);

    const missionPanel = addPanel(this, 334, 18, 308, 64, {
      fill: UI_HEX.cream,
      alpha: 0.92,
      radius: 20,
    });
    this.missionIcon = this.add.image(360, 50, 'icon-school').setDisplaySize(22, 22);
    this.missionText = this.add
      .text(378, 35, 'Cargando misión…', {
        fontFamily: FONT,
        fontSize: '14px',
        fontStyle: 'bold',
        color: COLOR.inkSoft,
        align: 'left',
        wordWrap: { width: 242 },
      })
      .setOrigin(0, 0.5);
    this.missionGoalText = this.add
      .text(378, 58, '', {
        fontFamily: FONT,
        fontSize: '11px',
        color: COLOR.inkSoft,
        align: 'left',
        wordWrap: { width: 242 },
      })
      .setOrigin(0, 0.5);
    hud.add([missionPanel, this.missionIcon, this.missionText, this.missionGoalText]);

    const soundBtn = this.makeRoundButton(924, 48, 'icon-sound', () => {
      void this.toggleMute();
    });
    this.soundIcon = soundBtn.list.find(
      (child): child is Phaser.GameObjects.Image =>
        child instanceof Phaser.GameObjects.Image,
    ) as Phaser.GameObjects.Image;
    const mapBtn = this.makeRoundButton(858, 48, 'icon-map', () => this.openMap());
    const journalBtn = this.makeRoundButton(792, 48, 'icon-journal', () => {
      void this.openJournal();
    });
    this.makeRoundButton(726, 48, 'icon-home', () => this.openMenu());

    // La barra se dibuja antes que los botones para no atenuarlos.
    const toolbar = this.add.graphics();
    toolbar.fillStyle(COLOR_HEX.white, 0.55);
    toolbar.fillRoundedRect(704, 20, 248, 56, 28);
    hud.add(toolbar);
    soundBtn.setScrollFactor(0);
    mapBtn.setScrollFactor(0);
    journalBtn.setScrollFactor(0);

    this.buildJoystick(hud);
    this.buildInteractButton();
  }

  private buildHideHud(): void {
    const panel = addPanel(this, 0, 0, 300, 44, {
      fill: UI_HEX.cream,
      alpha: 0.96,
      radius: 18,
      stroke: COLOR_HEX.gold,
    });
    const icon = this.add.image(26, 22, 'icon-search').setDisplaySize(20, 20);
    this.hideText = this.add
      .text(44, 22, `El escondite · 0/${HIDDEN_OBJECTS.length}`, {
        fontFamily: FONT,
        fontSize: '15px',
        fontStyle: 'bold',
        color: UI.ink,
      })
      .setOrigin(0, 0.5);
    this.hideHud = this.add
      .container(20, 94, [panel, icon, this.hideText])
      .setScrollFactor(0)
      .setDepth(10002)
      .setVisible(false);
    this.hideExitButton = uiButton(this, 360, 116, {
      width: 80,
      height: 34,
      label: 'Salir',
      fill: COLOR_HEX.white,
      textColor: UI.ink,
      fontSize: 14,
      stroke: COLOR_HEX.gold,
      onClick: () => this.exitHideSeek(),
    }).container;
    this.hideExitButton.setScrollFactor(0).setDepth(10003).setVisible(false);
  }

  private buildHiddenObjects(): void {
    const session = getHideSeekSession(this.profile.id);
    if (!session?.active) return;
    for (const object of HIDDEN_OBJECTS) {
      if (object.zone !== this.zone || session.collected.includes(object.id)) continue;
      const px = object.x * TILE;
      const py = object.y * TILE;
      const glow = this.add.ellipse(0, 2, 46, 14, 0x14324e, 0.14);
      const icon = this.add.image(0, -20, iconTextureKey(object.icon)).setDisplaySize(30, 30);
      const sparkle = this.add.image(15, -38, 'icon-sparkle').setDisplaySize(14, 14);
      const container = this.add.container(px, py, [glow, icon, sparkle]).setDepth(py + 2);
      if (shouldAnimate()) {
        this.tweens.add({
          targets: container,
          y: py - 3,
          duration: MOTION.duration.bob,
          yoyo: true,
          repeat: -1,
          ease: MOTION.ease.standard,
        });
      }
      this.hiddenVisuals.set(object.id, container);
      this.interactables.push({
        id: `hide-${object.id}`,
        kind: 'find',
        x: px,
        y: py,
        radius: 46,
        label: object.label,
        hiddenId: object.id,
      });
    }
  }

  private destroyHiddenObjects(): void {
    for (const visual of this.hiddenVisuals.values()) {
      this.tweens.killTweensOf(visual);
      visual.destroy();
    }
    this.hiddenVisuals.clear();
    this.interactables = this.interactables.filter((item) => item.kind !== 'find');
    if (this.nearest?.kind === 'find') {
      this.nearest = null;
      this.prompt?.setVisible(false);
    }
  }

  private refreshHideHud(): void {
    const session = getHideSeekSession(this.profile.id);
    const active = Boolean(session?.active);
    this.hideHud?.setVisible(active);
    this.hideExitButton?.setVisible(active);
    if (active && session && this.hideText) {
      this.hideText.setText(
        `El escondite · ${session.collected.length}/${HIDDEN_OBJECTS.length}`,
      );
    }
  }

  private handleHideAndSeekStation(): void {
    const current = getHideSeekSession(this.profile.id);
    if (current?.active) {
      audio.playSfx('click');
      this.showToast(
        `El escondite sigue en marcha: ${current.collected.length}/${HIDDEN_OBJECTS.length}. Toca Salir para terminar.`,
      );
      return;
    }
    startHideSeek(this.profile.id);
    audio.playSfx('open');
    audio.speakWithFallback(
      '¡A buscar! Encuentra los objetos escondidos por la escuela.',
      null,
      'es-MX',
    );
    this.showToast(`¡A buscar! Encuentra los ${HIDDEN_OBJECTS.length} objetos escondidos.`);
    this.buildHiddenObjects();
    this.refreshHideHud();
  }

  private collectHiddenObject(objectId: string): void {
    const object = HIDDEN_OBJECT_BY_ID[objectId];
    if (!object) return;
    const result = collectHideSeekObject(this.profile.id, objectId);
    if (!result) return;

    const visual = this.hiddenVisuals.get(objectId);
    if (visual) {
      this.tweens.killTweensOf(visual);
      visual.destroy();
      this.hiddenVisuals.delete(objectId);
    }
    this.interactables = this.interactables.filter((item) => item.hiddenId !== objectId);
    if (this.nearest?.hiddenId === objectId) {
      this.nearest = null;
      this.prompt.setVisible(false);
    }
    this.spawnFindBurst(object.x * TILE, object.y * TILE);

    const found = result.session.collected.length;
    const total = HIDDEN_OBJECTS.length;
    if (result.completed) {
      audio.playSfx('celebrate');
      this.refreshHideHud();
      void this.finishHideSeek(result.session, true);
      return;
    }
    audio.playSfx('pop');
    this.showToast(`¡Encontraste ${object.name}! (${found}/${total})`);
    this.refreshHideHud();
  }

  private exitHideSeek(): void {
    const session = getHideSeekSession(this.profile.id);
    if (!session?.active) return;
    audio.playSfx('click');
    void this.finishHideSeek(session, false);
  }

  private async finishHideSeek(
    session: { profileId: string; collected: string[]; startedAt: number },
    completed: boolean,
  ): Promise<void> {
    const collected = session.collected.length;
    const startedAt = session.startedAt;
    endHideSeek(this.profile.id);
    this.destroyHiddenObjects();
    this.refreshHideHud();
    if (collected > 0) void this.saveHideSeek(collected, startedAt);
    if (completed) {
      this.modal.openModal(
        '¡Encontraste todos los objetos!',
        `Buscaste por toda la escuela y encontraste los ${HIDDEN_OBJECTS.length} objetos escondidos. ¡Muy bien!`,
        [
          {
            label: 'Seguir explorando',
            iconTexture: 'icon-play-white',
            fill: COLOR_HEX.blue,
            onClick: () => this.modal.close(),
          },
        ],
      );
      return;
    }
    this.showToast(
      collected > 0
        ? `El escondite terminó: encontraste ${collected} de ${HIDDEN_OBJECTS.length} objetos.`
        : 'El escondite terminó. Puedes volver a intentarlo cuando quieras.',
    );
  }

  private async saveHideSeek(collected: number, startedAt: number): Promise<void> {
    try {
      await recordMinigameSession({
        playerId: this.profile.id,
        gameId: 'mg-pt-escondite',
        area: 'recreacion',
        rounds: Math.max(1, collected),
        correct: collected,
        hints: 0,
        stars: 0,
        durationMs: Math.max(0, Date.now() - startedAt),
      });
    } catch (error) {
      console.warn('No se pudo registrar la sesión del minijuego.', error);
    }
  }

  private spawnFindBurst(x: number, y: number): void {
    const burst = this.add.graphics({ x, y: y - 20 }).setDepth(y + 5);
    burst.lineStyle(4, COLOR_HEX.yellow, 0.95);
    burst.strokeCircle(0, 0, 26);
    burst.fillStyle(COLOR_HEX.yellow, 0.95);
    for (let i = 0; i < 8; i += 1) {
      const angle = (Math.PI * 2 * i) / 8;
      const distance = Phaser.Math.Between(32, 50);
      burst.fillCircle(Math.cos(angle) * distance, Math.sin(angle) * distance, Phaser.Math.Between(3, 5));
    }
    if (shouldAnimate()) {
      this.tweens.add({
        targets: burst,
        scale: 1.4,
        alpha: 0,
        duration: MOTION.duration.feedback,
        ease: MOTION.ease.out,
        onComplete: () => burst.destroy(),
      });
    } else {
      burst.destroy();
    }
  }

  private makeRoundButton(
    x: number,
    y: number,
    iconKey: string,
    onClick: () => void,
  ): Phaser.GameObjects.Container {
    const button = uiIconButton(this, x, y, {
      size: 52,
      iconTexture: iconKey,
      iconSize: 28,
      fill: COLOR_HEX.white,
      stroke: COLOR_HEX.gold,
      onClick,
    });
    button.container.setScrollFactor(0).setDepth(10001);
    return button.container;
  }

  private buildJoystick(hud: Phaser.GameObjects.Container): void {
    const base = this.add.graphics();
    base.fillStyle(COLOR_HEX.white, 0.14);
    base.fillCircle(0, 0, 52);
    base.lineStyle(3, COLOR_HEX.white, 0.45);
    base.strokeCircle(0, 0, 52);
    base.fillStyle(COLOR_HEX.white, 0.08);
    base.fillCircle(0, 0, 34);
    this.joystickThumb = this.add.graphics();
    this.joystickThumb.fillStyle(COLOR_HEX.yellow, 0.95);
    this.joystickThumb.fillCircle(0, 0, 23);
    this.joystickThumb.lineStyle(3, COLOR_HEX.white, 0.8);
    this.joystickThumb.strokeCircle(0, 0, 23);
    const label = this.add
      .text(0, 66, 'Mover', { fontFamily: FONT, fontSize: '13px', color: COLOR.inkDeep })
      .setOrigin(0.5)
      .setAlpha(0.8);

    const container = this.add.container(96, 466, [base, this.joystickThumb, label]);
    hud.add(container);

    const zone = this.add
      .zone(96, 466, 190, 190)
      .setScrollFactor(0)
      .setDepth(10002)
      .setInteractive();
    zone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.joystickPointer = pointer.id;
      this.updateJoystick(pointer);
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.joystickPointer !== null && pointer.id === this.joystickPointer) {
        this.updateJoystick(pointer);
      }
    });
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.joystickPointer !== null && pointer.id === this.joystickPointer) {
        this.resetJoystick();
      }
    });
    this.input.on('pointerupoutside', (pointer: Phaser.Input.Pointer) => {
      if (this.joystickPointer !== null && pointer.id === this.joystickPointer) {
        this.resetJoystick();
      }
    });
  }

  private updateJoystick(pointer: Phaser.Input.Pointer): void {
    const dx = pointer.x - 96;
    const dy = pointer.y - 466;
    const length = Math.hypot(dx, dy);
    const limit = 44;
    const scale = length > limit ? limit / length : 1;
    const x = dx * scale;
    const y = dy * scale;
    this.joystickThumb.setPosition(x, y);
    const nx = x / limit;
    const ny = y / limit;
    this.joystickX = Math.abs(nx) < 0.16 ? 0 : nx;
    this.joystickY = Math.abs(ny) < 0.16 ? 0 : ny;
  }

  private resetJoystick(): void {
    this.joystickPointer = null;
    this.joystickX = 0;
    this.joystickY = 0;
    this.joystickThumb.setPosition(0, 0);
  }

  private buildInteractButton(): void {
    const container = this.add.container(862, 466);
    const bg = this.add.graphics();
    bg.fillStyle(COLOR_HEX.yellow, 1);
    bg.fillCircle(0, 0, 43);
    bg.lineStyle(4, COLOR_HEX.white, 0.85);
    bg.strokeCircle(0, 0, 43);
    bg.fillStyle(COLOR_HEX.white, 0.22);
    bg.fillCircle(-8, -10, 14);
    const icon = this.add.image(0, -2, 'icon-hand').setDisplaySize(34, 34);
    const label = this.add
      .text(0, 60, 'Interactuar', { fontFamily: FONT, fontSize: '13px', color: COLOR.inkDeep })
      .setOrigin(0.5)
      .setAlpha(0.85);
    container.add([bg, icon, label]);
    container.setSize(96, 96);
    container.setInteractive(new Phaser.Geom.Circle(48, 48, 48), Phaser.Geom.Circle.Contains);
    if (container.input) container.input.cursor = 'pointer';
    container.on('pointerdown', () => container.setScale(0.94));
    container.on('pointerup', () => {
      container.setScale(1);
      this.doAction();
    });
    container.on('pointerout', () => container.setScale(1));
    this.interactButton = container;
    container.setScrollFactor(0).setDepth(10002);
  }

  private buildPrompt(): void {
    const container = this.add.container(0, 0).setDepth(9000).setVisible(false);
    const bg = this.add.graphics();
    bg.fillStyle(COLOR_HEX.navy, 0.92);
    bg.fillRoundedRect(-150, -22, 300, 44, 22);
    bg.lineStyle(2, COLOR_HEX.yellow, 0.9);
    bg.strokeRoundedRect(-150, -22, 300, 44, 22);
    const badge = this.add.graphics();
    badge.fillStyle(COLOR_HEX.yellow, 1);
    badge.fillCircle(-128, 0, 14);
    const key = this.add
      .text(-128, 0, 'E', { fontFamily: FONT, fontSize: '16px', fontStyle: 'bold', color: UI.ink })
      .setOrigin(0.5);
    this.promptText = this.add
      .text(-110, 0, '', {
        fontFamily: FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        color: COLOR.cream,
        align: 'center',
        wordWrap: { width: 250 },
      })
      .setOrigin(0, 0.5);
    // La insignia de la tecla no debe tapar el texto aunque la etiqueta sea larga.
    fitTextHeight(this.promptText, 38, 12);
    container.add([bg, badge, key, this.promptText]);
    this.prompt = container;
  }

  private async loadSettings(): Promise<void> {
    try {
      this.settings = await getSettings();
      this.refreshSoundIcon();
    } catch (error) {
      console.warn(error);
    }
  }

  private async toggleMute(): Promise<void> {
    const current = this.settings ?? (await getSettings());
    const next = await updateSettings({ muted: !current.muted });
    this.settings = next;
    audio.configure(next);
    configureMotion(next);
    if (!next.muted) {
      audio.unlock();
      audio.startMusic();
      audio.playSfx('star');
    }
    this.refreshSoundIcon();
  }

  private refreshSoundIcon(): void {
    if (!this.soundIcon) return;
    this.soundIcon.setTexture(this.settings?.muted ? 'icon-muted' : 'icon-sound');
  }

  private showZoneName(): void {
    const banner = this.add
      .text(480, 132, this.map.name, {
        fontFamily: FONT,
        fontSize: '34px',
        fontStyle: 'bold',
        color: COLOR.cream,
        stroke: COLOR.navy,
        strokeThickness: 7,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(9900);
    if (!shouldAnimate()) {
      banner.destroy();
      return;
    }
    this.tweens.add({
      targets: banner,
      alpha: 0,
      y: 108,
      delay: 1500,
      duration: MOTION.duration.banner,
      ease: MOTION.ease.out,
      onComplete: () => banner.destroy(),
    });
  }

  private showToast(message: string): void {
    this.toast.show(message);
  }

  private async refreshHud(): Promise<void> {
    try {
      const fresh = await getProfile(this.profile.id);
      if (fresh) {
        this.profile = fresh;
        setCurrentProfile(fresh);
      }
      const views = await getMissionViews(this.profile.id, MISSIONS);
      if (!this.scene.isActive()) return;
      if (this.starText) this.starText.setText(String(this.profile.stars));
      const active = views.find((view) => view.status === 'active');
      if (this.missionText) {
        this.missionText.setText(
          active
            ? `${active.definition.name} · ${active.progress}/${active.target}`
            : '¡Misiones completadas!',
        );
        this.missionText.setFontSize(14);
        fitTextHeight(this.missionText, 20, 11);
      }
      if (this.missionGoalText) {
        this.missionGoalText.setText(
          active ? active.definition.description : '¡Explora la escuela y presume tus insignias!',
        );
        this.missionGoalText.setFontSize(11);
        fitTextHeight(this.missionGoalText, 28, 9);
      }
      this.missionIcon.setTexture(
        active ? iconTextureKey(active.definition.icon) : 'icon-star',
      );
      if (this.profile.flags.evaluationCompleted && this.guideMarker) {
        this.guideMarker.destroy();
        this.guideMarker = null;
      }
    } catch (error) {
      console.warn(error);
    }
  }

  private handleResume = (): void => {
    this.transitioning = false;
    if (this.joystickPointer !== null) this.resetJoystick();
    this.player?.setVelocity(0, 0);
    void this.refreshHud();
    this.showToast('¡Seguimos explorando!');
  };

  private handleShutdown = (): void => {
    this.events.off('resume', this.handleResume);
    closeStories();
    void addPlaytime(this.profile.id, this.playAccum);
    this.playAccum = 0;
    audio.cancelVoice();
    this.input.removeAllListeners('pointermove');
    this.input.removeAllListeners('pointerup');
    this.input.removeAllListeners('pointerupoutside');
  };

  private refreshNearest(): void {
    const px = this.player.x;
    const py = this.player.y;
    let best: Interactable | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const interactable of this.interactables) {
      const distance = Math.hypot(interactable.x - px, interactable.y - py);
      if (distance <= interactable.radius && distance < bestDistance) {
        best = interactable;
        bestDistance = distance;
      }
    }
    this.nearest = best;
    if (best) {
      this.prompt.setVisible(true);
      this.promptText.setText(best.label);
      this.promptText.setFontSize(16);
      fitTextHeight(this.promptText, 38, 12);
      this.prompt.setPosition(
        Phaser.Math.Clamp(px, 170, this.map.width * TILE - 170),
        Math.max(60, py - 112),
      );
    } else {
      this.prompt.setVisible(false);
    }
  }

  private isBusy(): boolean {
    return this.transitioning || this.dialogue.isOpen || this.modal.isOpen;
  }

  update(_time: number, delta: number): void {
    if (!this.player || !this.dialogue) return;

    if (this.actionKey && Phaser.Input.Keyboard.JustDown(this.actionKey)) {
      this.doAction();
    }
    if (this.mapKey && Phaser.Input.Keyboard.JustDown(this.mapKey)) {
      this.openMap();
    }
    if (this.journalKey && Phaser.Input.Keyboard.JustDown(this.journalKey)) {
      void this.openJournal();
    }
    if (this.escapeKey && Phaser.Input.Keyboard.JustDown(this.escapeKey)) {
      if (this.modal.isOpen) this.modal.close();
      else if (this.dialogue.isOpen) this.dialogue.closeDialogue();
      else this.openMenu();
    }

    const busy = this.isBusy();
    if (busy) {
      this.player.setVelocity(0, 0);
      this.player.anims.stop();
      this.prompt.setVisible(false);
    } else {
      this.playAccum += delta / 1000;
      this.saveAccum += delta;
      if (this.playAccum >= 20) {
        void addPlaytime(this.profile.id, this.playAccum);
        this.playAccum = 0;
      }
      if (this.saveAccum >= 4000) {
        savePosition(this.profile.id, {
          zone: this.zone,
          spawn: { x: this.player.x / TILE, y: this.player.y / TILE },
        });
        this.saveAccum = 0;
      }
      this.handleMovement();
      this.refreshNearest();
    }

    this.player.setDepth(this.player.y);
    if (this.nearest && !busy) {
      this.interactButton.setScale(
        1 + Math.sin(this.time.now / 260) * 0.03,
      );
    } else {
      this.interactButton.setScale(1);
    }
  }

  private handleMovement(): void {
    const left =
      this.cursors?.left.isDown || this.wasd?.A?.isDown || this.joystickX < -0.16;
    const right =
      this.cursors?.right.isDown || this.wasd?.D?.isDown || this.joystickX > 0.16;
    const up = this.cursors?.up.isDown || this.wasd?.W?.isDown || this.joystickY < -0.16;
    const down =
      this.cursors?.down.isDown || this.wasd?.S?.isDown || this.joystickY > 0.16;

    let vx = (right ? 1 : 0) - (left ? 1 : 0);
    let vy = (down ? 1 : 0) - (up ? 1 : 0);
    if (this.joystickX !== 0 || this.joystickY !== 0) {
      vx = this.joystickX;
      vy = this.joystickY;
    }
    const length = Math.hypot(vx, vy);
    if (length > 0) {
      vx /= length;
      vy /= length;
    }
    const speed = 185;
    this.player.setVelocity(vx * speed, vy * speed);

    if (length > 0) {
      if (Math.abs(vy) >= Math.abs(vx)) {
        this.facing = vy < 0 ? 'up' : 'down';
      } else {
        this.facing = vx < 0 ? 'left' : 'right';
      }
      this.player.setFlipX(this.facing === 'left');
      const directionKey =
        this.facing === 'up' ? 'up' : this.facing === 'down' ? 'down' : 'side';
      this.player.anims.play(`${this.characterSet.key}-walk-${directionKey}`, true);
    } else {
      this.player.anims.stop();
      this.player.setTexture(idleTexture(this.characterSet, this.facing));
      this.player.setFlipX(this.facing === 'left');
    }
  }

  private doAction(): void {
    if (this.modal.isOpen) {
      this.modal.close();
      return;
    }
    if (this.dialogue.isOpen) {
      this.dialogue.advance();
      return;
    }
    if (this.transitioning) return;
    const target = this.nearest;
    if (!target) return;

    if (target.kind === 'find' && target.hiddenId) {
      this.collectHiddenObject(target.hiddenId);
      return;
    }
    if (target.kind === 'npc' && target.npcId) {
      this.talkToNpc(target.npcId);
      return;
    }
    if (target.kind === 'door' && target.point) {
      const point = target.point;
      if (!point.targetZone) return;
      this.transitionTo(point.targetZone, point.targetSpawn ?? MAPS[point.targetZone].spawn);
      return;
    }
    if (target.kind === 'activity' && target.point) {
      const ids = target.point.activityIds ?? [];
      if (ids.length === 0) {
        this.showToast('Esta estación estará disponible pronto.');
        return;
      }
      this.scene.pause();
      this.scene.launch('Activity', {
        mode: 'practice',
        activityIds: ids,
        fromWorld: true,
        returnZone: this.zone,
        returnSpawn: { x: this.player.x / TILE, y: this.player.y / TILE },
      });
      return;
    }
    if (target.kind === 'game' && target.point) {
      const point = target.point;
      const ids = point.gameIds ?? (point.gameId ? [point.gameId] : []);
      const games = ids
        .map((id) => PATIO_GAME_BY_ID[id])
        .filter((game): game is NonNullable<typeof game> => Boolean(game));
      if (games.length === 0) {
        this.showToast('Esta estación estará disponible pronto.');
        return;
      }
      if (games.length === 1) {
        this.launchPatioGame(games[0].id);
        return;
      }
      this.openPatioHub(point.label, games);
      return;
    }
    if (target.kind === 'info' && target.point) {
      this.dialogue.openDialogue(
        'Letrero',
        target.point.icon ?? 'sign',
        [target.point.message ?? 'Este lugar guarda una sorpresa.'],
      );
      return;
    }
    if (target.kind === 'story') {
      this.openStoryLibrary(target.point?.mode ?? 'workshop');
    }
  }

  private openPatioHub(title: string, games: NonNullable<(typeof PATIO_GAME_BY_ID)[string]>[]): void {
    audio.playSfx('open');
    this.modal.openModal(
      title,
      'Elige un juego para empezar. Puedes salir cuando quieras.',
      games.map((game) => ({
        label: game.name,
        iconTexture: iconTextureKey(game.icon),
        fill: COLOR_HEX.blue,
        textColor: UI.white,
        onClick: () => {
          this.modal.close();
          this.launchPatioGame(game.id);
        },
      })),
    );
  }

  private launchPatioGame(gameId: string): void {
    const game = PATIO_GAME_BY_ID[gameId];
    if (!game) {
      this.showToast('Esta estación estará disponible pronto.');
      return;
    }
    if (game.inWorld) {
      this.handleHideAndSeekStation();
      return;
    }
    this.scene.pause();
    this.scene.launch(game.sceneKey, {
      fromWorld: true,
      returnZone: this.zone,
      returnSpawn: { x: this.player.x / TILE, y: this.player.y / TILE },
      gameId: game.id,
    });
  }

  private openStoryLibrary(entry: 'workshop' | 'classics'): void {
    if (isStoriesOpen() || this.transitioning) return;
    audio.playSfx('open');
    this.player.setVelocity(0, 0);
    this.prompt.setVisible(false);
    this.scene.pause();
    const opened = openStoryOverlay({
      profile: this.profile,
      avatarFor: (customization) =>
        characterDataUrl(this, lookFor(this.profile.characterId, customization)),
      entry,
      salonId: this.zone,
      onClose: () => {
        this.scene.resume();
      },
    });
    if (!opened) this.scene.resume();
  }

  private transitionTo(zone: ZoneId, spawn: { x: number; y: number }): void {
    if (this.transitioning) return;
    this.transitioning = true;
    this.player.setVelocity(0, 0);
    this.prompt.setVisible(false);
    this.interactButton.setScale(1);
    savePosition(this.profile.id, { zone, spawn });
    audio.playSfx('door');
    audio.cancelVoice();
    this.cameras.main.fadeOut(motionDuration(MOTION.duration.exit), FADE.r, FADE.g, FADE.b);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.restart({ zone, spawn } satisfies WorldData);
    });
  }

  private talkToNpc(npcId: string): void {
    const npc = NPCS[npcId];
    if (!npc) return;
    const portrait = portraitTexture(this, ensureCharacterTextures(this, npc.look));
    const evaluationPending = !this.profile.flags.evaluationCompleted;
    const guide = npcId === 'ceci';

    if (guide && evaluationPending) {
      this.dialogue.openDialogue(
        npc.name,
        npc.icon,
        [
          '¡Hola! Soy la directora Ceci.',
          'Antes de explorar, hagamos una prueba divertida para conocer lo que ya sabes.',
          'No hay respuestas malas: solo quiero saber qué te gusta y qué podemos aprender juntos.',
        ],
        () => {
          this.scene.pause();
          this.scene.launch('Activity', { mode: 'evaluation', fromWorld: true });
        },
        ['voz-ceci-saludo', 'dialogo-ceci-prueba', 'dialogo-ceci-sin-respuestas-malas'],
        npc.audioLang,
        portrait,
      );
      return;
    }

    const lines = [...npc.baseLines];
    const lineIds: Array<string | null> = [...npc.audioIds];
    if (guide) {
      lines.push('Recuerda: puedes visitar el Jardín Matemático, el rincón de lectura y el English corner.');
      lineIds.push('dialogo-ceci-recuerda');
    }
    this.dialogue.openDialogue(npc.name || npc.role, npc.icon, lines, () => {
      void registerTalkForMissions(this.profile.id, npcId, MISSIONS).then((result) => {
        if (result.completed.length > 0) {
          const mission = MISSIONS.find((entry) => entry.id === result.completed[0]);
          if (mission) {
            audio.playSfx('celebrate');
            this.showToast(`¡Misión completada! ${mission.name}`);
          }
        }
        void this.refreshHud();
      });
    }, lineIds, npc.audioLang, portrait);
  }

  private openMenu(): void {
    if (this.modal.isOpen) return;
    this.toast.hide();
    this.modal.openModal(
      'Menú',
      '¿Quieres seguir explorando, cambiar tu personaje o volver al inicio?\n\nControles: flechas/WASD o joystick · E o botón para interactuar.',
      [
      {
        label: 'Seguir jugando',
        iconTexture: 'icon-play-white',
        fill: COLOR_HEX.blue,
        onClick: () => this.modal.close(),
      },
      {
        label: 'Editar personaje',
        iconTexture: 'icon-edit',
        fill: COLOR_HEX.white,
        textColor: UI.ink,
        onClick: () => {
          this.modal.close();
          savePosition(this.profile.id, {
            zone: this.zone,
            spawn: { x: this.player.x / TILE, y: this.player.y / TILE },
          });
          audio.cancelVoice();
          this.scene.start('Customize', {
            editing: true,
            returnZone: this.zone,
            returnSpawn: { x: this.player.x / TILE, y: this.player.y / TILE },
          });
        },
      },
      {
        label: 'Ir al menú',
        iconTexture: 'icon-home',
        fill: COLOR_HEX.white,
        textColor: UI.ink,
        onClick: () => this.exitToTitle(),
      },
    ]);
  }

  private exitToTitle(): void {
    audio.cancelVoice();
    savePosition(this.profile.id, {
      zone: this.zone,
      spawn: { x: this.player.x / TILE, y: this.player.y / TILE },
    });
    this.scene.start('Title');
  }

  private openMap(): void {
    if (this.isBusy()) return;
    this.toast.hide();
    const lines = MAPS ? Object.values(MAPS).map((map) => {
      const current = map.id === this.zone ? '►' : '•';
      return `${current} ${map.name}`;
    }) : [];
    this.modal.openModal(
      'Mapa de la escuela',
      `${lines.join('\n')}\n\nLa escuela tiene planta baja y primer piso. Toca las puertas para moverte y las estrellas brillantes para jugar.`,
    );
  }

  private async openJournal(): Promise<void> {
    if (this.isBusy()) return;
    this.toast.hide();
    try {
      const views = await getMissionViews(this.profile.id, MISSIONS);
      const inventory = await getInventory(this.profile.id);
      const active = views.find((view) => view.status === 'active');
      const others = views.filter((view) => view !== active);
      const otherLine =
        others.length > 0
          ? `Otras misiones: ${others
              .map(
                (view: MissionView) =>
                  `${view.definition.name} (${view.progress}/${view.target})`,
              )
              .join(' · ')}`
          : null;
      const missionLines = active
        ? [
            `En curso: ${active.definition.name} (${active.progress}/${active.target})`,
            active.definition.description,
            ...(otherLine ? [otherLine] : []),
          ]
        : ['¡Completaste todas las misiones!'];
      const badgeLines = inventory
        .map((entry) => ITEM_BY_ID[entry.itemId])
        .filter(Boolean)
        .map((item) => item.name);
      const fresh = await getProfile(this.profile.id);
      if (fresh) {
        this.profile = fresh;
        setCurrentProfile(fresh);
      }
      const body = [
        `Estrellas: ${this.profile.stars} · Tiempo: ${formatSeconds(this.profile.playSeconds)}`,
        ...missionLines,
        'INSIGNIAS',
        ...(badgeLines.length > 0 ? badgeLines : ['Aún no tienes insignias.']),
      ].join('\n');
      this.modal.openModal('Mi diario de aventuras', body);
    } catch (error) {
      console.warn(error);
      this.showToast('No se pudo abrir el diario.');
    }
  }
}
