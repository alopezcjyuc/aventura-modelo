import Phaser from 'phaser';
import { COLOR, COLOR_HEX, MOTION } from '@aventura/design-tokens';
import { listProfiles } from '@aventura/data-store';
import type { PlayerProfile } from '@aventura/shared-types';
import { characterById } from '@aventura/game-data';
import { ensureCharacterTextures } from '../art/characters';
import { audio } from '../audio';
import { FADE, motionDuration, shouldAnimate } from '../motion';
import { loadPosition, savePosition, setCurrentProfile } from '../state';
import { addPanel, addText, FONT, uiButton, UI, UI_HEX } from '../ui';

const MAX_PROFILES = 2;

export class ProfileScene extends Phaser.Scene {
  private loading = true;
  private selecting = false;

  constructor() {
    super('Profiles');
  }

  create(): void {
    this.selecting = false;
    this.cameras.main.fadeIn(motionDuration(MOTION.duration.enter), FADE.r, FADE.g, FADE.b);
    this.drawBackground();
    addText(this, 480, 74, '¿Quién va a jugar?', 46, COLOR.inkDeep, { stroke: COLOR.page, strokeThickness: 6 });
    addText(this, 480, 118, 'Elige tu nombre para continuar', 20, COLOR.inkSoft);

    uiButton(this, 96, 48, {
      width: 120,
      height: 46,
      label: 'Volver',
      iconTexture: 'icon-back',
      iconSize: 18,
      fill: COLOR_HEX.white,
      textColor: UI.ink,
      fontSize: 18,
      onClick: () => this.scene.start('Title'),
    });

    this.input.once('pointerdown', () => {
      audio.unlock();
      audio.startMusic();
    });

    void this.loadProfiles();
  }

  private drawBackground(): void {
    const bg = this.add.graphics();
    bg.fillGradientStyle(COLOR_HEX.skySoft, COLOR_HEX.skySoft, COLOR_HEX.page, COLOR_HEX.page, 1);
    bg.fillRect(0, 0, 960, 540);
    bg.fillStyle(COLOR_HEX.yellow, 0.08);
    bg.fillCircle(120, 430, 160);
    bg.fillCircle(850, 120, 140);
    bg.fillStyle(COLOR_HEX.white, 0.1);
    for (let i = 0; i < 14; i += 1) {
      bg.fillCircle((i * 89 + 40) % 940, (i * 151 + 60) % 500, 2 + (i % 3));
    }
  }

  private async loadProfiles(): Promise<void> {
    try {
      const profiles = await listProfiles();
      if (!this.scene.isActive()) return;
      this.loading = false;
      this.renderProfiles(profiles);
    } catch (error) {
      console.error(error);
      addText(this, 480, 300, 'No se pudieron cargar los perfiles.', 22, COLOR.danger);
    }
  }

  private renderProfiles(profiles: PlayerProfile[]): void {
    const layer = this.add.container(0, 0);
    profiles.forEach((profile, index) => {
      const cx = profiles.length === 1 ? 480 : 320 + index * 320;
      this.renderProfileCard(layer, profile, cx);
    });

    if (profiles.length < MAX_PROFILES) {
      const cx = profiles.length === 0 ? 480 : profiles.length === 1 ? 480 : 800;
      if (profiles.length === 1) {
        this.renderCreateSlot(layer, 800);
      } else if (profiles.length === 0) {
        this.renderCreateSlot(layer, cx);
      }
    }

    addText(this, 480, 512, 'Los perfiles se guardan solo en este dispositivo.', 15, COLOR.mutedSoft);
  }

  private renderProfileCard(layer: Phaser.GameObjects.Container, profile: PlayerProfile, cx: number): void {
    const top = 158;
    const width = 300;
    const height = 324;
    const panel = addPanel(this, cx - width / 2, top, width, height, {
      fill: UI_HEX.cream,
      stroke: COLOR_HEX.yellow,
      radius: 28,
    });

    const look = {
      customization: profile.customization,
      outfit: 'uniform' as const,
      adult: false,
    };
    const set = ensureCharacterTextures(this, look, profile.characterId);
    const avatar = this.add.image(cx, top + 132, set.down[0]).setScale(1);
    const avatarShadow = this.add.image(cx, top + 214, 'soft-shadow').setScale(2.1);

    const character = characterById(profile.characterId);
    const name = this.add
      .text(cx, top + 230, profile.nickname, {
        fontFamily: FONT,
        fontSize: '30px',
        fontStyle: 'bold',
        color: UI.ink,
      })
      .setOrigin(0.5);
    const starLabel = profile.stars === 1 ? '1 estrella' : `${profile.stars} estrellas`;
    const characterTag = addText(this, cx, top + 260, `${character.name} · ${starLabel}`, 17, COLOR.muted);

    const play = uiButton(this, cx, top + 292, {
      width: 210,
      height: 48,
      label: 'Jugar',
      iconTexture: 'icon-play-white',
      iconSize: 18,
      fill: COLOR_HEX.blue,
      fontSize: 20,
      onClick: () => this.selectProfile(profile),
    });

    const edit = uiButton(this, cx + 92, top + 26, {
      width: 104,
      height: 36,
      label: 'Editar',
      iconTexture: 'icon-edit',
      iconSize: 16,
      fill: COLOR_HEX.white,
      textColor: UI.ink,
      fontSize: 14,
      onClick: () => this.editProfile(profile),
    });

    const zone = this.add
      .zone(cx, top + height / 2, width, height)
      .setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => this.selectProfile(profile));
    zone.on('pointerover', () => panel.setAlpha(0.94));

    layer.add([panel, avatarShadow, avatar, name, characterTag, zone, play.container, edit.container]);
    zone.on('pointerdown', () => {
      audio.playSfx('click');
    });
    if (shouldAnimate()) {
      this.tweens.add({
        targets: avatar,
        y: top + 128,
        duration: MOTION.duration.bob,
        yoyo: true,
        repeat: -1,
        ease: MOTION.ease.standard,
      });
    }
  }

  private renderCreateSlot(layer: Phaser.GameObjects.Container, cx: number): void {
    const top = 158;
    const width = 300;
    const height = 324;
    const panel = addPanel(this, cx - width / 2, top, width, height, {
      fill: COLOR_HEX.blue,
      alpha: 0.08,
      radius: 28,
      stroke: COLOR_HEX.gold,
      shadow: false,
    });

    const plus = addText(this, cx, top + 120, '+', 86, COLOR.inkDeep);
    const label = addText(this, cx, top + 206, 'Nuevo jugador', 24, COLOR.inkDeep);
    const sub = addText(this, cx, top + 238, 'Crea tu personaje', 16, COLOR.mutedSoft);
    const button = uiButton(this, cx, top + 292, {
      width: 210,
      height: 48,
      label: 'Crear',
      iconTexture: 'icon-plus',
      iconSize: 18,
      fill: COLOR_HEX.yellow,
      textColor: UI.ink,
      fontSize: 20,
      onClick: () => this.openCustomizer(),
    });

    const zone = this.add
      .zone(cx, top + height / 2, width, height)
      .setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => this.openCustomizer());
    // La zona va primero para que el botón quede encima y reciba el clic.
    layer.add([panel, plus, label, sub, zone, button.container]);
  }

  private openCustomizer(): void {
    this.cameras.main.fadeOut(motionDuration(MOTION.duration.fast), FADE.r, FADE.g, FADE.b);
    this.cameras.main.once('camerafadeoutcomplete', () =>
      this.scene.start('Customize', { editing: false, returnToProfiles: true }),
    );
  }

  private editProfile(profile: PlayerProfile): void {
    if (this.selecting) return;
    audio.playSfx('click');
    setCurrentProfile(profile);
    this.cameras.main.fadeOut(motionDuration(MOTION.duration.fast), FADE.r, FADE.g, FADE.b);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('Customize', { editing: true, returnToProfiles: true });
    });
  }

  private selectProfile(profile: PlayerProfile): void {
    if (this.selecting) return;
    this.selecting = true;
    audio.playSfx('star');
    setCurrentProfile(profile);
    const position = loadPosition(profile.id);
    savePosition(profile.id, position);

    this.cameras.main.fadeOut(motionDuration(MOTION.duration.exit), FADE.r, FADE.g, FADE.b);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      if (!profile.flags.evaluationCompleted) {
        this.scene.start('Activity', {
          mode: 'evaluation',
          fromWorld: false,
          returnZone: position.zone,
          returnSpawn: position.spawn,
        });
      } else {
        this.scene.start('World', { zone: position.zone, spawn: position.spawn });
      }
    });
  }
}
