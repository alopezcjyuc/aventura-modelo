import Phaser from 'phaser';
import { COLOR, COLOR_HEX, MOTION } from '@aventura/design-tokens';
import { createProfile, updateProfile } from '@aventura/data-store';
import {
  ACCESSORIES,
  BOTTOM_STYLES,
  CHARACTERS,
  HAIR_COLORS,
  HAIR_STYLES,
  MISSIONS,
  SHIRT_COLORS,
  SKIN_TONES,
  TOP_STYLES,
  bottomStylesFor,
  characterById,
  galleryAvatarsFor,
  galleryLook,
  hairStylesFor,
  matchGalleryAvatar,
  normalizeUniformCustomization,
  shirtColorsFor,
  topStylesFor,
} from '@aventura/game-data';
import {
  MascotResponseSchema,
  type MascotResponse,
} from '@aventura/story-contracts';
import { MASCOT_IMAGE_MAX } from '@aventura/shared-types';
import { storyApiUrl } from '../../story/create';
import type { GalleryAvatar, ZoneId } from '@aventura/game-data';
import type {
  Accessory,
  BottomStyle,
  CharacterId,
  Customization,
  HairColorId,
  HairStyle,
  ShirtColorId,
  SkinTone,
  TopStyle,
} from '@aventura/shared-types';
import { ensureCharacterTextures, idleTexture } from '../art/characters';
import { audio } from '../audio';
import { FADE, motionDuration, shouldAnimate } from '../motion';
import { appState, savePosition, setCurrentProfile } from '../state';
import { addPanel, addText, createNameInput, FONT, uiButton, UI, UI_HEX } from '../ui';

interface OptionRowSpec {
  label: string;
  value: () => string;
  swatch: () => string | undefined;
  prev: () => void;
  next: () => void;
}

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
  private statusText!: Phaser.GameObjects.Text;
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
  private galleryContainer: Phaser.GameObjects.Container | null = null;
  private galleryEscHandler: (() => void) | null = null;
  private galleryTab: CharacterId = 'nina';
  private galleryPage = 0;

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
    this.galleryContainer = null;
    this.galleryEscHandler = null;
    const profile = this.editing ? appState.profile : null;
    if (profile) {
      this.characterId = profile.characterId;
      this.customization = normalizeUniformCustomization(profile.characterId, profile.customization);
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
        ? 'Cambia el look y el nombre cuando quieras'
        : 'Elige un estilo y personalízalo a tu gusto',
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
    this.buildGalleryButton();
    this.buildConfirm();

    this.nameInput = createNameInput(this.lastDefaultName, {
      placement: this.editing ? 'right' : 'left',
    });
    this.events.once('shutdown', () => {
      this.closeGallery(true);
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
      const portraitKey = `avatar-${character.id}`;
      const avatar = this.textures.exists(portraitKey)
        ? this.add.image(82, y + 52, portraitKey).setOrigin(0.5, 1).setScale(0.74)
        : this.add
            .image(78, y + 10, ensureCharacterTextures(this, look, character.id).down[0])
            .setScale(0.45);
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
    this.syncNameForCharacter();
    this.refreshCharacterCards();
    this.invalidateMascot();
    this.buildOptionRows();
    this.refreshPreview();
  }

  private syncNameForCharacter(): void {
    const character = characterById(this.characterId);
    if (this.nameInput) {
      const current = this.nameInput.getValue();
      if (!current || (!this.editing && current === this.lastDefaultName)) {
        this.nameInput.setValue(character.name);
      }
    }
    if (!this.editing) this.lastDefaultName = character.name;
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
    this.statusText = addText(this, 470, 150, '', 15, COLOR.sky).setOrigin(0.5, 0);
    // Zona de toque de 44 px de alto aunque el texto sea pequeño.
    this.statusText.setInteractive(
      new Phaser.Geom.Rectangle(-190, -12, 380, 44),
      Phaser.Geom.Rectangle.Contains,
    );
    if (this.statusText.input) this.statusText.input.cursor = 'pointer';
    this.statusText.on('pointerup', () => this.resetToOfficial());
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
      'dos-coletas': 'two low pigtails',
      rizos: 'curly afro hair',
    };
    const hairColors: Record<HairColorId, string> = {
      castano: 'brown',
      negro: 'black',
      rubio: 'blonde',
      rojo: 'red',
      azul: 'blue',
      violeta: 'violet',
      rosa: 'pink',
    };
    const skinTones: Record<SkinTone, string> = {
      clara: 'light',
      media: 'medium',
      morena: 'tan',
      bronce: 'bronze',
    };
    const shirtColors: Record<ShirtColorId, string> = {
      blanco: 'white',
      azul: 'blue',
    };
    const tops: Record<TopStyle, string> = { blusa: 'blouse', playera: 't-shirt' };
    const bottoms: Record<BottomStyle, string> = {
      falda: 'blue skirt',
      short: 'blue shorts',
      pantalon: 'blue trousers',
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
      `wearing a ${shirtColors[this.customization.shirtColor]} ${tops[this.customization.topStyle]}`,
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
    this.refreshStatus();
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

  private isOfficialLook(): boolean {
    const official = characterById(this.characterId).defaultCustomization;
    return (Object.keys(official) as Array<keyof Customization>).every(
      (key) => official[key] === this.customization[key],
    );
  }

  private refreshStatus(): void {
    const gallery = matchGalleryAvatar({
      customization: this.customization,
      outfit: 'uniform',
      adult: false,
    });
    if (gallery) {
      this.statusText
        .setText(`Galería: ${gallery.name} · toca para volver al oficial`)
        .setColor(COLOR.yellowPale);
      return;
    }
    const official = this.isOfficialLook();
    this.statusText
      .setText(official ? 'Diseño oficial' : 'Tu diseño · toca para volver al oficial')
      .setColor(official ? COLOR.sky : COLOR.yellowPale);
  }

  private buildGalleryButton(): void {
    const button = uiButton(this, 811, 46, {
      width: 250,
      height: 56,
      label: 'Galería',
      iconTexture: 'icon-palette',
      iconSize: 20,
      fill: COLOR_HEX.blue,
      textColor: UI.cream,
      fontSize: 19,
      onClick: () => this.openGallery(),
    });
    button.container.setDepth(50);
  }

  private openGallery(): void {
    if (this.galleryContainer) return;
    this.nameInput?.setVisible(false);
    const active = matchGalleryAvatar({
      customization: this.customization,
      outfit: 'uniform',
      adult: false,
    });
    this.galleryTab = active?.characterId ?? this.characterId;
    this.galleryPage = 0;
    this.buildGallery();
    this.galleryEscHandler = () => this.closeGallery();
    this.input.keyboard?.on('keydown-ESC', this.galleryEscHandler);
  }

  private rebuildGallery(tab: CharacterId, page: number): void {
    audio.playSfx('click');
    this.galleryTab = tab;
    this.galleryPage = page;
    if (this.galleryContainer) {
      this.galleryContainer.destroy();
      this.galleryContainer = null;
    }
    this.buildGallery();
  }

  private buildGallery(): void {
    const activeId =
      matchGalleryAvatar({
        customization: this.customization,
        outfit: 'uniform',
        adult: false,
      })?.id ?? null;
    const official = this.characterId === this.galleryTab && this.isOfficialLook();
    const allOptions = galleryAvatarsFor(this.galleryTab);
    const pageSize = 5;
    const pageCount = Math.max(1, Math.ceil(allOptions.length / pageSize));
    const page = Math.min(Math.max(this.galleryPage, 0), pageCount - 1);
    this.galleryPage = page;
    const options = allOptions.slice(page * pageSize, page * pageSize + pageSize);

    const container = this.add.container(0, 0).setDepth(120);
    const backdrop = this.add
      .rectangle(480, 270, 960, 540, COLOR_HEX.navy, 0.82)
      .setInteractive();
    backdrop.on('pointerup', () => this.closeGallery());
    const panel = addPanel(this, 80, 52, 800, 408, {
      fill: UI_HEX.cream,
      radius: 26,
      stroke: COLOR_HEX.yellow,
    });
    panel.setInteractive(new Phaser.Geom.Rectangle(0, 0, 800, 408), Phaser.Geom.Rectangle.Contains);
    const title = addText(this, 480, 84, 'Galería de diseños', 26, UI.ink);
    const subtitle = addText(
      this,
      480,
      112,
      'Looks completos ya dibujados. Elige uno y ajusta lo que quieras después.',
      13,
      COLOR.muted,
    );
    const close = uiButton(this, 838, 84, {
      width: 44,
      height: 44,
      label: '',
      iconTexture: 'icon-close',
      iconSize: 18,
      fill: COLOR_HEX.blue,
      textColor: UI.cream,
      fontSize: 14,
      onClick: () => this.closeGallery(true),
    });
    container.add([backdrop, panel, title, subtitle, close.container]);

    const tabs: Array<{ id: CharacterId; label: string }> = [
      { id: 'nina', label: 'Niñas' },
      { id: 'nino', label: 'Niños' },
    ];
    tabs.forEach((entry, index) => {
      const active = entry.id === this.galleryTab;
      const tab = uiButton(this, 420 + index * 120, 144, {
        width: 112,
        height: 38,
        label: entry.label,
        fill: active ? COLOR_HEX.blue : COLOR_HEX.white,
        textColor: active ? UI.cream : UI.ink,
        fontSize: 15,
        onClick: () => this.rebuildGallery(entry.id, 0),
      });
      container.add(tab.container);
    });

    const tiles: Array<GalleryAvatar | null> =
      page === 0 ? [null, ...options] : [...options];
    const width = 112;
    const height = 218;
    const gap = 12;
    const totalWidth = tiles.length * width + Math.max(0, tiles.length - 1) * gap;
    const startX = 480 - totalWidth / 2;
    const y = 172;
    tiles.forEach((avatar, index) => {
      const x = startX + index * (width + gap);
      const selected = avatar ? avatar.id === activeId : official;
      const tile = addPanel(this, x, y, width, height, {
        fill: selected ? UI_HEX.yellowSoft : UI_HEX.white,
        radius: 18,
        stroke: selected ? COLOR_HEX.yellow : UI_HEX.line,
        shadow: true,
      });
      const tileLook = avatar
        ? galleryLook(avatar)
        : {
            customization: characterById(this.galleryTab).defaultCustomization,
            outfit: 'uniform' as const,
            adult: false,
          };
      const set = ensureCharacterTextures(this, tileLook, this.galleryTab);
      const portrait = this.add
        .image(x + width / 2, y + 186, idleTexture(set, 'down'))
        .setOrigin(0.5, 1)
        .setScale(0.8);
      const name = this.add
        .text(x + width / 2, y + 190, avatar ? avatar.name : 'Oficial', {
          fontFamily: FONT,
          fontSize: '14px',
          fontStyle: 'bold',
          color: selected ? COLOR.yellowDeep : UI.ink,
          align: 'center',
          wordWrap: { width: width - 10 },
        })
        .setOrigin(0.5, 0);
      const zone = this.add
        .zone(x + width / 2, y + height / 2, width, height)
        .setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => {
        if (avatar) {
          this.applyGalleryAvatar(avatar);
        } else {
          this.resetToOfficialFor(this.galleryTab);
          this.closeGallery(true);
        }
      });
      container.add([tile, portrait, name, zone]);
    });

    if (pageCount > 1) {
      const prev = uiButton(this, 350, 422, {
        width: 46,
        height: 38,
        label: '',
        iconTexture: 'icon-back',
        iconSize: 16,
        fill: COLOR_HEX.blue,
        textColor: UI.cream,
        fontSize: 14,
        onClick: () => {
          if (this.galleryPage > 0) this.rebuildGallery(this.galleryTab, this.galleryPage - 1);
        },
      });
      prev.setEnabled(page > 0);
      const next = uiButton(this, 610, 422, {
        width: 46,
        height: 38,
        label: '',
        iconTexture: 'icon-forward',
        iconSize: 16,
        fill: COLOR_HEX.blue,
        textColor: UI.cream,
        fontSize: 14,
        onClick: () => {
          if (this.galleryPage < pageCount - 1) {
            this.rebuildGallery(this.galleryTab, this.galleryPage + 1);
          }
        },
      });
      next.setEnabled(page < pageCount - 1);
      const counter = addText(this, 480, 422, `Página ${page + 1} de ${pageCount}`, 14, COLOR.muted);
      container.add([prev.container, next.container, counter]);
    } else {
      container.add(
        addText(this, 480, 422, 'Toca un diseño para aplicarlo a tu personaje.', 13, COLOR.muted),
      );
    }

    this.galleryContainer = container;
  }

  private closeGallery(silent = false): void {
    if (!this.galleryContainer) return;
    if (this.galleryEscHandler) {
      this.input.keyboard?.off('keydown-ESC', this.galleryEscHandler);
      this.galleryEscHandler = null;
    }
    this.galleryContainer.destroy();
    this.galleryContainer = null;
    this.nameInput?.setVisible(true);
    if (!silent) audio.playSfx('click');
  }

  private applyGalleryAvatar(avatar: GalleryAvatar): void {
    audio.playSfx('click');
    const changedCharacter = avatar.characterId !== this.characterId;
    this.characterId = avatar.characterId;
    this.customization = { ...avatar.customization };
    if (changedCharacter) {
      this.syncNameForCharacter();
      this.refreshCharacterCards();
    }
    this.invalidateMascot();
    this.refreshPreview();
    this.buildOptionRows();
    this.closeGallery(true);
  }

  private resetToOfficialFor(characterId: CharacterId): void {
    audio.playSfx('click');
    const changedCharacter = characterId !== this.characterId;
    this.characterId = characterId;
    this.customization = { ...characterById(characterId).defaultCustomization };
    if (changedCharacter) {
      this.syncNameForCharacter();
      this.refreshCharacterCards();
    }
    this.invalidateMascot();
    this.refreshPreview();
    this.buildOptionRows();
  }

  private resetToOfficial(): void {
    if (this.isOfficialLook()) return;
    this.resetToOfficialFor(this.characterId);
  }

  private buildOptionRows(): void {
    this.rowsContainer.removeAll(true);

    const hairStyleIds = hairStylesFor(this.characterId);
    const hairColorIds = Object.keys(HAIR_COLORS) as HairColorId[];
    const topStyleIds = topStylesFor(this.characterId);
    const shirtColorIds = shirtColorsFor(this.characterId, this.customization.bottomStyle);
    const bottomStyleIds = bottomStylesFor(this.characterId);
    const skinToneIds = Object.keys(SKIN_TONES) as SkinTone[];
    const accessoryIds = ACCESSORIES.map((accessory) => accessory.id);
    const accessoryNames = new Map(ACCESSORIES.map((accessory) => [accessory.id, accessory.name]));

    const specs: OptionRowSpec[] = [
      {
        label: 'Peinado',
        value: () => HAIR_STYLES.find((style) => style.id === this.customization.hairStyle)?.name ?? '',
        swatch: () => HAIR_COLORS[this.customization.hairColor].hex,
        prev: () => this.cycleHairStyle(hairStyleIds, -1),
        next: () => this.cycleHairStyle(hairStyleIds, 1),
      },
      {
        label: 'Color de cabello',
        value: () => HAIR_COLORS[this.customization.hairColor].name,
        swatch: () => HAIR_COLORS[this.customization.hairColor].hex,
        prev: () => this.cycleHairColor(hairColorIds, -1),
        next: () => this.cycleHairColor(hairColorIds, 1),
      },
      {
        label: 'Prenda',
        value: () => TOP_STYLES.find((style) => style.id === this.customization.topStyle)?.name ?? '',
        swatch: () => undefined,
        prev: () => this.cycleTopStyle(topStyleIds, -1),
        next: () => this.cycleTopStyle(topStyleIds, 1),
      },
      {
        label: 'Color de ropa',
        value: () => SHIRT_COLORS[this.customization.shirtColor].name,
        swatch: () => SHIRT_COLORS[this.customization.shirtColor].hex,
        prev: () => this.cycleShirt(shirtColorIds, -1),
        next: () => this.cycleShirt(shirtColorIds, 1),
      },
      {
        label: 'Parte de abajo',
        value: () => BOTTOM_STYLES.find((style) => style.id === this.customization.bottomStyle)?.name ?? '',
        swatch: () => SHIRT_COLORS.azul.dark,
        prev: () => this.cycleBottomStyle(bottomStyleIds, -1),
        next: () => this.cycleBottomStyle(bottomStyleIds, 1),
      },
      {
        label: 'Tono de piel',
        value: () => SKIN_TONES[this.customization.skinTone].name,
        swatch: () => SKIN_TONES[this.customization.skinTone].hex,
        prev: () => this.cycleSkin(skinToneIds, -1),
        next: () => this.cycleSkin(skinToneIds, 1),
      },
      {
        label: 'Accesorio',
        value: () => accessoryNames.get(this.customization.accessory) ?? 'Ninguno',
        swatch: () => undefined,
        prev: () => this.cycleAccessory(accessoryIds, -1),
        next: () => this.cycleAccessory(accessoryIds, 1),
      },
    ];

    const startY = 108;
    specs.forEach((spec, index) => {
      const y = startY + index * 54;
      this.rowsContainer.add(this.buildOptionRow(spec, y));
    });
  }

  private buildOptionRow(spec: OptionRowSpec, top: number): Phaser.GameObjects.GameObject[] {
    const left = 696;
    const width = 250;
    const height = 44;
    const panel = addPanel(this, left, top, width, height, {
      fill: UI_HEX.cream,
      radius: 14,
      shadow: true,
    });

    const label = this.add
      .text(left + 14, top + 8, spec.label, {
        fontFamily: FONT,
        fontSize: '12px',
        color: COLOR.muted,
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5);

    const swatch = this.add.graphics();
    const swatchHex = spec.swatch();
    if (swatchHex) {
      swatch.fillStyle(parseInt(swatchHex.replace('#', ''), 16), 1);
      swatch.fillCircle(left + 21, top + 29, 6);
      swatch.lineStyle(2, 0xffffff, 0.9);
      swatch.strokeCircle(left + 21, top + 29, 6);
    }

    const value = this.add
      .text(left + 32, top + 29, spec.value(), {
        fontFamily: FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        color: UI.ink,
      })
      .setOrigin(0, 0.5);

    const prev = uiButton(this, left + 202, top + 23, {
      width: 28,
      height: 28,
      label: '‹',
      fill: COLOR_HEX.blue,
      fontSize: 20,
      onClick: spec.prev,
    });
    const next = uiButton(this, left + 234, top + 23, {
      width: 28,
      height: 28,
      label: '›',
      fill: COLOR_HEX.blue,
      fontSize: 20,
      onClick: spec.next,
    });

    return [panel, label, swatch, value, prev.container, next.container];
  }

  private cycleHairStyle(ids: HairStyle[], delta: number): void {
    const index = ids.indexOf(this.customization.hairStyle);
    this.customization.hairStyle = ids[(index + delta + ids.length) % ids.length];
    this.afterOptionChange();
  }

  private cycleHairColor(ids: HairColorId[], delta: number): void {
    const index = ids.indexOf(this.customization.hairColor);
    this.customization.hairColor = ids[(index + delta + ids.length) % ids.length];
    this.afterOptionChange();
  }

  private cycleTopStyle(ids: TopStyle[], delta: number): void {
    const index = ids.indexOf(this.customization.topStyle);
    this.customization.topStyle = ids[(index + delta + ids.length) % ids.length];
    this.afterOptionChange();
  }

  private cycleShirt(ids: ShirtColorId[], delta: number): void {
    const index = ids.indexOf(this.customization.shirtColor);
    this.customization.shirtColor = ids[(index + delta + ids.length) % ids.length];
    this.afterOptionChange();
  }

  private cycleBottomStyle(ids: BottomStyle[], delta: number): void {
    const index = ids.indexOf(this.customization.bottomStyle);
    this.customization.bottomStyle = ids[(index + delta + ids.length) % ids.length];
    this.afterOptionChange();
  }

  private cycleSkin(ids: SkinTone[], delta: number): void {
    const index = ids.indexOf(this.customization.skinTone);
    this.customization.skinTone = ids[(index + delta + ids.length) % ids.length];
    this.afterOptionChange();
  }

  private cycleAccessory(ids: Accessory[], delta: number): void {
    const index = ids.indexOf(this.customization.accessory);
    this.customization.accessory = ids[(index + delta + ids.length) % ids.length];
    this.afterOptionChange();
  }

  private afterOptionChange(): void {
    this.customization = normalizeUniformCustomization(this.characterId, this.customization);
    this.invalidateMascot();
    this.refreshPreview();
    this.buildOptionRows();
  }

  private async confirm(): Promise<void> {
    if (this.saving) return;
    this.customization = normalizeUniformCustomization(this.characterId, this.customization);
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
