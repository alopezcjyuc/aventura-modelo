import Phaser from 'phaser';
import { COLOR, COLOR_HEX, MOTION } from '@aventura/design-tokens';
import { createProfile, updateProfile } from '@aventura/data-store';
import {
  CHARACTERS,
  MISSIONS,
  characterById,
} from '@aventura/game-data';
import {
  MascotResponseSchema,
  type MascotResponse,
} from '@aventura/story-contracts';
import { MASCOT_IMAGE_MAX } from '@aventura/shared-types';
import { storyApiUrl } from '../../story/create';
import type { ZoneId } from '@aventura/game-data';
import type {
  Accessory,
  BottomStyle,
  CharacterId,
  Customization,
  HairColorId,
  HairStyle,
  SkinTone,
  TopStyle,
} from '@aventura/shared-types';
import { ensureCharacterTextures, idleTexture } from '../art/characters';
import { audio } from '../audio';
import { FADE, motionDuration, shouldAnimate } from '../motion';
import { appState, savePosition, setCurrentProfile } from '../state';
import { addPanel, addText, createNameInput, FONT, uiButton, UI, UI_HEX } from '../ui';

interface CustomizeData {
  editing?: boolean;
  returnToProfiles?: boolean;
  returnZone?: ZoneId;
  returnSpawn?: { x: number; y: number };
}

export class CustomizeScene extends Phaser.Scene {
  private editing = false;
  private returnToProfiles = false;
  private returnZone: ZoneId = 'exterior';
  private returnSpawn: { x: number; y: number } = { x: 12.5, y: 12.5 };
  private characterId: CharacterId = 'nina';
  private customization!: Customization;
  private preview!: Phaser.GameObjects.Image;
  private previewName!: Phaser.GameObjects.Text;
  private rowsContainer!: Phaser.GameObjects.Container;
  private characterCards!: Phaser.GameObjects.Container;
  private characterPanels: Phaser.GameObjects.Graphics[] = [];
  private nameInput: ReturnType<typeof createNameInput> | null = null;
  private lastDefaultName = 'Niña';
  private saving = false;
  private confirmButton!: ReturnType<typeof uiButton>;
  private pendingMascotImage: string | null = null;
  private mascotPreview: Phaser.GameObjects.Image | null = null;
  private mascotButton: ReturnType<typeof uiButton> | null = null;
  private mascotStatus: Phaser.GameObjects.Text | null = null;
  private generatingMascot = false;

  constructor() {
    super('Customize');
  }

  init(data?: CustomizeData): void {
    this.editing = data?.editing === true;
    this.returnToProfiles = data?.returnToProfiles === true;
    this.returnZone = data?.returnZone ?? appState.position.zone;
    this.returnSpawn = data?.returnSpawn
      ? { ...data.returnSpawn }
      : { ...appState.position.spawn };
  }

  create(): void {
    this.saving = false;
    this.generatingMascot = false;
    this.mascotPreview = null;
    this.mascotButton = null;
    this.mascotStatus = null;
    const profile = this.editing ? appState.profile : null;
    if (profile) {
      this.characterId = profile.characterId;
      this.customization = { ...profile.customization };
      this.lastDefaultName = profile.nickname;
      this.pendingMascotImage = profile.mascotImage ?? null;
    } else {
      this.editing = false;
      this.characterId = 'nina';
      this.customization = { ...characterById('nina').defaultCustomization };
      this.lastDefaultName = 'Niña';
      this.pendingMascotImage = null;
    }

    this.cameras.main.fadeIn(motionDuration(MOTION.duration.enter), FADE.r, FADE.g, FADE.b);
    this.drawBackground();

    addText(this, 480, 50, this.editing ? 'Edita tu personaje' : 'Crea tu personaje', 40, UI.cream);
    addText(
      this,
      480,
      88,
      this.editing
        ? 'Mía y Gael tienen su diseño oficial'
        : 'Elige entre Mía y Gael',
      18,
      COLOR.sky,
    );

    uiButton(this, 96, 46, {
      width: 120,
      height: 44,
      label: 'Volver',
      iconTexture: 'icon-back',
      iconSize: 17,
      fill: COLOR_HEX.white,
      textColor: UI.ink,
      fontSize: 17,
      onClick: () => {
        this.nameInput?.destroy();
        if (this.editing) {
          if (this.returnToProfiles) {
            this.scene.start('Profiles');
          } else {
            this.scene.start('World', { zone: this.returnZone, spawn: this.returnSpawn });
          }
        } else {
          this.scene.start('Profiles');
        }
      },
    });

    this.buildCharacterCards();
    this.buildPreview();
    if (this.editing) this.buildMascotControls();
    this.rowsContainer = this.add.container(0, 0);
    this.buildOptionRows();
    this.buildConfirm();

    this.nameInput = createNameInput(this.lastDefaultName, {
      placement: this.editing ? 'right' : 'left',
    });
    this.events.once('shutdown', () => {
      this.nameInput?.destroy();
      this.nameInput = null;
    });

    this.input.once('pointerdown', () => {
      audio.unlock();
      audio.startMusic();
    });
  }

  private drawBackground(): void {
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x123a5f, 0x123a5f, 0x1c5d8c, 0x1c5d8c, 1);
    bg.fillRect(0, 0, 960, 540);
    bg.fillStyle(COLOR_HEX.yellow, 0.09);
    bg.fillCircle(445, 320, 190);
    bg.fillStyle(COLOR_HEX.white, 0.07);
    bg.fillCircle(120, 470, 130);
    bg.fillCircle(880, 150, 110);
  }

  private buildCharacterCards(): void {
    this.characterCards = this.add.container(0, 0);
    this.characterPanels = [];
    const positions = [180, 372];
    CHARACTERS.forEach((character, index) => {
      const y = positions[index];
      const panel = addPanel(this, 26, y - 54, 214, 108, {
        fill: UI_HEX.cream,
        radius: 20,
        stroke: COLOR_HEX.yellow,
      });
      const look = {
        customization: character.defaultCustomization,
        outfit: 'uniform' as const,
        adult: false,
      };
      const set = ensureCharacterTextures(this, look, character.id);
      const avatar = this.add.image(78, y + 10, set.down[0]).setScale(0.45);
      const name = this.add
        .text(122, y - 18, character.name, {
          fontFamily: FONT,
          fontSize: '24px',
          fontStyle: 'bold',
          color: UI.ink,
        })
        .setOrigin(0, 0.5);
      const tagline = this.add
        .text(122, y + 14, character.tagline, {
          fontFamily: FONT,
          fontSize: '13px',
          color: COLOR.muted,
          wordWrap: { width: 104 },
        })
        .setOrigin(0, 0.5);
      const zone = this.add
        .zone(133, y, 214, 108)
        .setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => this.chooseCharacter(character.id));
      this.characterCards.add([panel, avatar, name, tagline, zone]);
      this.characterPanels.push(panel);
    });
    this.refreshCharacterCards();
  }

  private refreshCharacterCards(): void {
    const index = CHARACTERS.findIndex((character) => character.id === this.characterId);
    this.characterPanels.forEach((panel, panelIndex) => {
      panel.setAlpha(panelIndex === index ? 1 : 0.72);
    });
  }

  private chooseCharacter(id: CharacterId): void {
    if (id === this.characterId) return;
    audio.playSfx('click');
    const character = characterById(id);
    this.characterId = id;
    this.customization = { ...character.defaultCustomization };
    if (this.nameInput) {
      const current = this.nameInput.getValue();
      if (!current || (!this.editing && current === this.lastDefaultName)) {
        this.nameInput.setValue(character.name);
      }
    }
    if (!this.editing) this.lastDefaultName = character.name;
    this.refreshCharacterCards();
    this.invalidateMascot();
    this.buildOptionRows();
    this.refreshPreview();
  }

  private buildPreview(): void {
    const floor = this.add.image(470, 470, 'soft-shadow').setScale(4.4, 2.2);
    floor.setAlpha(0.55);
    const set = ensureCharacterTextures(
      this,
      {
        customization: this.customization,
        outfit: 'uniform',
        adult: false,
      },
      this.characterId,
    );
    this.preview = this.add
      .image(470, 370, idleTexture(set, 'down'))
      .setOrigin(0.5, 0.9)
      .setScale(1.1);
    this.previewName = addText(this, 470, 452, '', 20, COLOR.yellowPale);
    this.refreshPreview();
    if (this.pendingMascotImage) this.showMascotPreview(this.pendingMascotImage);
  }

  private buildMascotControls(): void {
    this.mascotButton = uiButton(this, 230, 505, {
      width: 196,
      height: 56,
      label: 'Avatar con IA',
      iconTexture: 'icon-sparkle',
      iconSize: 20,
      fill: COLOR_HEX.blue,
      textColor: UI.cream,
      fontSize: 19,
      onClick: () => {
        void this.generateMascot();
      },
    });
    this.mascotButton.container.setDepth(50);
    this.mascotStatus = this.add
      .text(230, 444, '', {
        fontFamily: FONT,
        fontSize: '12px',
        color: COLOR.sky,
        align: 'center',
        wordWrap: { width: 220 },
      })
      .setOrigin(0.5, 0)
      .setDepth(50);
    this.setMascotStatus(
      this.pendingMascotImage
        ? 'Avatar listo. Toca para cambiarlo.'
        : 'Tu avatar aparecerá en los cuentos.',
      COLOR.sky,
    );
  }

  private setMascotStatus(message: string, color: string): void {
    this.mascotStatus?.setText(message);
    this.mascotStatus?.setColor(color);
  }

  private showMascotPreview(dataUrl: string): void {
    const key = `mascot-preview-${Date.now()}`;
    const image = new Image();
    image.onload = () => {
      if (!this.scene.isActive()) return;
      this.mascotPreview?.destroy();
      const texture = this.textures.addImage(key, image);
      if (!texture) return;
      const preview = this.add.image(470, 436, texture).setOrigin(0.5, 1);
      const scale = Math.min(230 / preview.width, 230 / preview.height, 1);
      preview.setScale(scale);
      this.preview.setVisible(false);
      this.mascotPreview = preview;
    };
    image.src = dataUrl;
  }

  private clearMascotPreview(): void {
    this.mascotPreview?.destroy();
    this.mascotPreview = null;
    this.preview.setVisible(true);
  }

  private invalidateMascot(): void {
    this.pendingMascotImage = null;
    this.clearMascotPreview();
    this.setMascotStatus('El avatar se actualizará con el nuevo look.', COLOR.sky);
  }

  private mascotDescription(): string {
    const hairStyles: Record<HairStyle, string> = {
      corto: 'short hair',
      coleta: 'a ponytail',
      trenzas: 'braids',
      fleco: 'hair with bangs',
    };
    const hairColors: Record<HairColorId, string> = {
      castano: 'brown',
      negro: 'black',
      rubio: 'blonde',
      rojo: 'red',
      azul: 'blue',
    };
    const skinTones: Record<SkinTone, string> = {
      clara: 'light',
      media: 'medium',
      morena: 'tan',
    };
    const tops: Record<TopStyle, string> = { blusa: 'blouse', playera: 't-shirt' };
    const bottoms: Record<BottomStyle, string> = {
      falda: 'blue skirt',
      short: 'blue shorts',
    };
    const accessories: Record<Accessory, string> = {
      ninguno: '',
      gorra: 'wearing a cap',
      lentes: 'wearing glasses',
      mono: 'with a hair bow',
      corona: 'wearing a small crown',
    };
    const who = this.characterId === 'nina' ? 'girl' : 'boy';
    const accessory = accessories[this.customization.accessory];
    return [
      `Full body child mascot for a Mexican kindergarten storybook game: a cheerful ${who}`,
      `with ${hairStyles[this.customization.hairStyle]} in ${hairColors[this.customization.hairColor]}`,
      `and ${skinTones[this.customization.skinTone]} skin,`,
      `wearing a ${this.customization.shirtColor === 'blanco' ? 'white' : 'blue'} ${tops[this.customization.topStyle]}`,
      `and ${bottoms[this.customization.bottomStyle]}${accessory ? `, ${accessory}` : ''}.`,
      'Standing and facing the viewer, friendly smile, big eyes,',
      'soft gouache picture-book style with gentle outlines,',
      'centered sticker on a transparent background, no text, no letters, no shadow.',
    ].join(' ');
  }

  private async generateMascot(): Promise<void> {
    if (this.generatingMascot || this.saving) return;
    this.generatingMascot = true;
    this.mascotButton?.setEnabled(false);
    this.mascotButton?.setLabel('Generando…');
    this.setMascotStatus('Dibujando tu avatar, puede tardar…', COLOR.yellowPale);

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 90_000);
    try {
      const response = await fetch(`${storyApiUrl()}/v1/mascot/generate`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          characterId: this.characterId,
          description: this.mascotDescription(),
        }),
        signal: controller.signal,
      });
      if (!response.ok) {
        this.setMascotStatus(
          response.status === 503
            ? 'El avatar mágico no está disponible ahora.'
            : 'No se pudo crear el avatar. Intenta de nuevo.',
          COLOR.redPale,
        );
        audio.playSfx('click');
        return;
      }
      const parsed = MascotResponseSchema.safeParse(await response.json());
      if (!parsed.success) {
        this.setMascotStatus('El avatar llegó incompleto. Intenta de nuevo.', COLOR.redPale);
        return;
      }
      const result: MascotResponse = parsed.data;
      const dataUrl = `data:image/png;base64,${result.image}`;
      if (dataUrl.length > MASCOT_IMAGE_MAX) {
        this.setMascotStatus('El avatar salió muy grande. Intenta de nuevo.', COLOR.redPale);
        return;
      }
      this.pendingMascotImage = dataUrl;
      this.showMascotPreview(dataUrl);
      this.setMascotStatus('¡Avatar listo! Se guardará con tu perfil.', COLOR.yellowPale);
      audio.playSfx('celebrate');
    } catch {
      this.setMascotStatus('Sin conexión con el estudio de avatares.', COLOR.redPale);
    } finally {
      window.clearTimeout(timeout);
      this.generatingMascot = false;
      this.mascotButton?.setEnabled(true);
      this.mascotButton?.setLabel('Avatar con IA');
    }
  }

  private refreshPreview(): void {
    const look = {
      customization: this.customization,
      outfit: 'uniform' as const,
      adult: false,
    };
    const set = ensureCharacterTextures(this, look, this.characterId);
    this.preview.setTexture(idleTexture(set, 'down'));
    this.previewName.setText(characterById(this.characterId).name);
    this.tweens.killTweensOf(this.preview);
    this.preview.setY(370);
    if (shouldAnimate()) {
      this.tweens.add({
        targets: this.preview,
        y: 362,
        duration: MOTION.duration.bob,
        yoyo: true,
        repeat: -1,
        ease: MOTION.ease.standard,
      });
    }
  }

  private buildConfirm(): void {
    this.confirmButton = uiButton(this, 480, 505, {
      width: 290,
      height: 56,
      label: this.editing ? 'Guardar cambios' : '¡Listo, a jugar!',
      iconTexture: this.editing ? 'icon-check' : 'icon-sparkle',
      iconSize: 22,
      fill: COLOR_HEX.yellow,
      textColor: UI.ink,
      fontSize: 23,
      onClick: () => {
        void this.confirm();
      },
    });
    this.confirmButton.container.setDepth(50);
  }

  private buildOptionRows(): void {
    this.rowsContainer.removeAll(true);
    const panel = addPanel(this, 696, 108, 250, 214, {
      fill: UI_HEX.cream,
      radius: 18,
      shadow: true,
    });
    const title = addText(this, 821, 128, 'Diseño oficial', 18, UI.ink, { bold: true }).setOrigin(0.5, 0);
    const body = addText(
      this,
      821,
      160,
      'Mía y Gael ya usan su arte de PixelLab. Muy pronto podrás elegir más avatares y personalizar su ropa y cabello.',
      15,
      COLOR.muted,
      { wrap: 214 },
    ).setOrigin(0.5, 0);
    this.rowsContainer.add([panel, title, body]);
  }

  private async confirm(): Promise<void> {
    if (this.saving) return;
    this.saving = true;
    this.confirmButton.setEnabled(false);
    this.confirmButton.setLabel('Guardando…');

    const nickname = this.nameInput?.getValue() || characterById(this.characterId).name;
    try {
      if (this.editing && appState.profile) {
        const updated = await updateProfile(appState.profile.id, {
          nickname,
          characterId: this.characterId,
          customization: this.customization,
          mascotImage: this.pendingMascotImage,
        });
        setCurrentProfile(updated);
        this.nameInput?.destroy();
        this.nameInput = null;
        audio.playSfx('celebrate');
        this.cameras.main.fadeOut(motionDuration(MOTION.duration.exit), FADE.r, FADE.g, FADE.b);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          if (this.returnToProfiles) {
            this.scene.start('Profiles');
          } else {
            this.scene.start('World', { zone: this.returnZone, spawn: this.returnSpawn });
          }
        });
        return;
      }

      const profile = await createProfile(
        {
          nickname,
          characterId: this.characterId,
          customization: this.customization,
        },
        MISSIONS,
      );
      setCurrentProfile(profile);
      savePosition(profile.id, { zone: 'exterior', spawn: { x: 12.5, y: 12.5 } });
      this.nameInput?.destroy();
      this.nameInput = null;
      audio.playSfx('celebrate');
      this.cameras.main.fadeOut(motionDuration(MOTION.duration.enter), FADE.r, FADE.g, FADE.b);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('Activity', {
          mode: 'evaluation',
          fromWorld: false,
          returnZone: 'exterior',
          returnSpawn: { x: 12.5, y: 12.5 },
        });
      });
    } catch (error) {
      console.error(error);
      this.saving = false;
      this.confirmButton.setEnabled(true);
      this.confirmButton.setLabel(this.editing ? 'Guardar cambios' : '¡Listo, a jugar!');
      addText(this, 480, 470, 'No se pudo guardar. Intenta de nuevo.', 18, COLOR.redPale);
    }
  }
}
