import Phaser from 'phaser';
import { COLOR, COLOR_HEX, MOTION } from '@aventura/design-tokens';
import { getSettings, updateSettings } from '@aventura/data-store';
import type { Settings } from '@aventura/shared-types';
import { audio } from '../audio';
import { playLimit } from '../playLimit';
import { configureMotion, FADE, motionDuration, shouldAnimate } from '../motion';
import { addPanel, addText, FONT, uiButton, uiIconButton, UI, UI_HEX } from '../ui';

export class TitleScene extends Phaser.Scene {
  private settings: Settings | null = null;
  private soundButton!: ReturnType<typeof uiIconButton>;
  private starting = false;

  constructor() {
    super('Title');
  }

  create(): void {
    this.starting = false;
    this.cameras.main.fadeIn(motionDuration(MOTION.duration.enter), FADE.r, FADE.g, FADE.b);
    this.drawSchool();
    this.buildTitle();
    this.buildButtons();
    this.buildSoundToggle();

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
    if (this.textures.exists('title-escuela')) {
      const background = this.add.image(480, 270, 'title-escuela');
      background.setDisplaySize(960, 540);
      background.setDepth(-10);
      return;
    }
    this.add.rectangle(480, 270, 960, 540, COLOR_HEX.page).setDepth(-10);
  }

  private buildTitle(): void {
    addText(this, 480, 132, 'Aventura Modelo', 64, COLOR.blueDark, { stroke: COLOR.page, strokeThickness: 8 });
    addText(this, 480, 192, 'Explora, juega y aprende', 24, COLOR.blueDeep, {
      stroke: COLOR.page,
      strokeThickness: 4,
    });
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
      onClick: () => void this.startGame(),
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

  private async startGame(): Promise<void> {
    if (this.starting) return;
    this.starting = true;
    try {
      const allowed = await playLimit.beginSession();
      if (!allowed) {
        this.starting = false;
        return;
      }
      audio.unlock();
      audio.startMusic();
      this.cameras.main.fadeOut(motionDuration(MOTION.duration.exit), FADE.r, FADE.g, FADE.b);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Profiles'));
    } catch {
      this.starting = false;
    }
  }
}
