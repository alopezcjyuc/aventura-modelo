import Phaser from 'phaser';
import { COLOR, COLOR_HEX, MOTION } from '@aventura/design-tokens';
import { getSettings, updateSettings } from '@aventura/data-store';
import type { Settings } from '@aventura/shared-types';
import { addPackTexture, findPackEntry } from '../assetPack';
import { audio } from '../audio';
import { configureMotion, FADE, motionDuration, shouldAnimate } from '../motion';
import { addPanel, addText, FONT, uiButton, uiIconButton, UI, UI_HEX } from '../ui';

export class TitleScene extends Phaser.Scene {
  private settings: Settings | null = null;
  private soundButton!: ReturnType<typeof uiIconButton>;

  constructor() {
    super('Title');
  }

  create(): void {
    this.cameras.main.fadeIn(motionDuration(MOTION.duration.enter), FADE.r, FADE.g, FADE.b);
    this.drawSchool();
    this.buildTitle();
    this.buildButtons();
    this.buildSoundToggle();
    void this.buildPackMascot();

    this.input.once('pointerdown', () => {
      audio.unlock();
      audio.startMusic();
    });

    void getSettings().then((settings) => {
      this.settings = settings;
      this.refreshSoundButton();
    });
  }

  private drawSchool(): void {
    const sky = this.add.graphics();
    const bands = [0x8ed0ff, 0x9fd8ff, 0xb2e1ff, 0xc8ebff, 0xdff3ff];
    bands.forEach((color, index) => {
      sky.fillStyle(color, 1);
      sky.fillRect(0, index * 62, 960, 64);
    });

    const sun = this.add.graphics();
    sun.fillStyle(0xffe08a, 0.28);
    sun.fillCircle(820, 86, 62);
    sun.fillStyle(COLOR_HEX.yellow, 1);
    sun.fillCircle(820, 86, 36);

    const cloudA = this.add.graphics();
    cloudA.fillStyle(COLOR_HEX.white, 0.92);
    cloudA.fillCircle(140, 92, 26);
    cloudA.fillCircle(176, 82, 34);
    cloudA.fillCircle(214, 94, 24);
    cloudA.fillRoundedRect(116, 90, 120, 26, 13);

    const cloudB = this.add.graphics();
    cloudB.fillStyle(COLOR_HEX.white, 0.8);
    cloudB.fillCircle(640, 62, 18);
    cloudB.fillCircle(668, 54, 26);
    cloudB.fillCircle(700, 64, 18);
    cloudB.fillRoundedRect(622, 60, 96, 22, 11);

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
        x: -22,
        duration: MOTION.duration.ambient * 1.2,
        yoyo: true,
        repeat: -1,
        ease: MOTION.ease.standard,
      });
    }

    const ground = this.add.graphics();
    ground.fillStyle(0x8fc97a, 1);
    ground.fillRect(0, 452, 960, 88);
    ground.fillStyle(0x7bb767, 1);
    ground.fillRect(0, 500, 960, 40);

    const building = this.add.graphics();
    building.fillStyle(COLOR_HEX.white, 1);
    building.fillRoundedRect(28, 288, 904, 190, 26);
    building.fillStyle(0xeef2f6, 1);
    building.fillRoundedRect(52, 306, 856, 160, 20);

    building.fillStyle(0xd8dee6, 1);
    building.fillRect(28, 366, 904, 10);
    building.fillRect(28, 436, 904, 8);

    building.fillStyle(0xf7f9fb, 1);
    building.fillRoundedRect(320, 216, 320, 90, 22);
    building.fillStyle(0xdc143c, 1);
    for (let i = 0; i < 7; i += 1) {
      building.fillRect(340 + i * 40, 236, 10, 62);
      building.fillStyle(0xdc143c, 0.2);
      building.fillRect(343 + i * 40, 236, 4, 62);
      building.fillStyle(0xdc143c, 1);
    }

    building.fillStyle(COLOR_HEX.yellow, 1);
    for (let i = 0; i < 5; i += 1) {
      building.fillRoundedRect(76 + i * 44, 390, 30, 34, 4);
      building.fillRoundedRect(748 + i * 44, 390, 30, 34, 4);
    }

    building.fillStyle(COLOR_HEX.blue, 1);
    building.fillRoundedRect(446, 336, 68, 142, 12);
    building.fillStyle(COLOR_HEX.blueDark, 1);
    building.fillRoundedRect(456, 348, 48, 118, 8);
    building.fillStyle(COLOR_HEX.yellow, 1);
    building.fillCircle(494, 406, 4);
    building.fillStyle(0x9fd8ff, 0.9);
    building.fillRoundedRect(320, 236, 120, 26, 8);
    building.fillRoundedRect(520, 236, 120, 26, 8);

    const bushes = this.add.graphics();
    const bushPositions = [46, 124, 214, 714, 814, 910];
    for (const x of bushPositions) {
      bushes.fillStyle(0x3d995c, 1);
      bushes.fillCircle(x, 484, 26);
      bushes.fillStyle(0x54b274, 1);
      bushes.fillCircle(x + 12, 476, 18);
    }
  }

  private async buildPackMascot(): Promise<void> {
    const entry = await findPackEntry('personaje-nina');
    if (!entry) return;
    let key: string | null = null;
    try {
      key = await addPackTexture(this, entry);
    } catch {
      key = null;
    }
    if (!key || !this.scene.isActive()) return;
    this.add.ellipse(168, 452, 68, 14, 0x1f3d2a, 0.14);
    // Halo cálido detrás de la mascota para separarla del edificio.
    const halo = this.add.graphics().setDepth(4);
    halo.fillStyle(COLOR_HEX.yellow, 0.16);
    halo.fillCircle(168, 402, 74);
    halo.fillStyle(COLOR_HEX.yellow, 0.1);
    halo.fillCircle(168, 402, 92);
    if (shouldAnimate()) {
      this.tweens.add({
        targets: halo,
        alpha: 0.55,
        duration: MOTION.duration.bob * 1.4,
        yoyo: true,
        repeat: -1,
        ease: MOTION.ease.standard,
      });
    }
    const mascot = this.add
      .image(168, 452, key)
      .setOrigin(0.5, 1)
      .setDepth(5);
    mascot.setScale(116 / Math.max(1, mascot.height));
    if (shouldAnimate()) {
      this.tweens.add({
        targets: mascot,
        y: 449,
        duration: MOTION.duration.bob,
        yoyo: true,
        repeat: -1,
        ease: MOTION.ease.standard,
      });
    }
  }

  private buildTitle(): void {
    addText(this, 480, 132, 'Aventura Modelo', 64, COLOR.blueDark, { stroke: COLOR.page, strokeThickness: 8 });
    addText(this, 480, 192, 'Explora, juega y aprende', 24, COLOR.blueDeep);
  }

  private buildButtons(): void {
    const play = uiButton(this, 480, 380, {
      width: 330,
      height: 84,
      label: 'Jugar',
      iconTexture: 'icon-play',
      fill: COLOR_HEX.yellow,
      textColor: UI.ink,
      fontSize: 34,
      stroke: COLOR_HEX.yellowSoft,
      onClick: () => this.startGame(),
    });
    if (shouldAnimate()) {
      this.tweens.add({
        targets: play.container,
        y: 374,
        duration: MOTION.duration.pulse,
        yoyo: true,
        repeat: -1,
        ease: MOTION.ease.standard,
      });
      // Brillo que recorre el botón Jugar para invitar a tocarlo.
      const shine = this.add.graphics().setDepth(6);
      const sweep = () => {
        shine.clear();
        shine.fillStyle(COLOR_HEX.white, 0.35);
        shine.fillRoundedRect(-24, -42, 26, 84, 13);
        shine.setPosition(play.container.x - 150, play.container.y);
        this.tweens.add({
          targets: shine,
          x: play.container.x + 150,
          duration: MOTION.duration.ambient * 0.5,
          ease: MOTION.ease.soft,
          onComplete: () => {
            shine.setVisible(false);
            this.time.delayedCall(MOTION.duration.splash, () => {
              shine.setVisible(true);
              sweep();
            });
          },
        });
      };
      sweep();
    }

    uiButton(this, 480, 466, {
      width: 290,
      height: 50,
      label: 'Panel de adultos',
      iconTexture: 'icon-family',
      fill: COLOR_HEX.white,
      textColor: UI.ink,
      fontSize: 18,
      onClick: () => {
        audio.playSfx('door');
        window.open(new URL('parent.html', document.baseURI).toString(), '_blank', 'noopener');
      },
    });

    addText(this, 480, 518, 'Escuela Modelo · Mérida, Yucatán', 14, COLOR.inkDeep);
  }

  private buildSoundToggle(): void {
    this.soundButton = uiIconButton(this, 900, 50, {
      size: 60,
      iconTexture: 'icon-sound',
      iconSize: 30,
      silent: true,
      onClick: () => {
        void this.toggleMute();
      },
    });
    this.refreshSoundButton();
  }

  private refreshSoundButton(): void {
    const muted = this.settings?.muted ?? false;
    this.soundButton.setIconTexture(muted ? 'icon-muted' : 'icon-sound');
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
    this.refreshSoundButton();
  }

  private startGame(): void {
    audio.unlock();
    audio.startMusic();
    this.cameras.main.fadeOut(motionDuration(MOTION.duration.exit), FADE.r, FADE.g, FADE.b);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Profiles'));
  }
}
