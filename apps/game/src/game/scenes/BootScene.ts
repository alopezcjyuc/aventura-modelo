import Phaser from 'phaser';
import { COLOR, COLOR_HEX, MOTION } from '@aventura/design-tokens';
import { initStorage } from '@aventura/data-store';
import { preloadPixelabSheets, registerPixelabSheets } from '../art/characters';
import { buildWorldTextures } from '../art/textures';
import { audio } from '../audio';
import { configureMotion, FADE, motionDuration, shouldAnimate } from '../motion';
import { addText, FONT } from '../ui';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    const icons: Record<string, string> = {
      'icon-sound': 'sound',
      'icon-muted': 'muted',
      'icon-map': 'map',
      'icon-journal': 'journal',
      'icon-home': 'home',
      'icon-hand': 'hand',
      'icon-play': 'play',
      'icon-family': 'family',
      'icon-back': 'back',
      'icon-forward': 'forward',
      'icon-close': 'close',
      'icon-edit': 'edit',
      'icon-plus': 'plus',
      'icon-sparkle': 'sparkle',
      'icon-check': 'check',
      'icon-check-white': 'check-white',
      'icon-bulb': 'bulb',
      'icon-repeat': 'repeat',
      'icon-school': 'school',
      'icon-school-white': 'school-white',
      'icon-play-white': 'play-white',
      'icon-star': 'star',
      'icon-letters': 'letters',
      'icon-ear': 'ear',
      'icon-book': 'book',
      'icon-image': 'image',
      'icon-toy': 'toy',
      'icon-math': 'math',
      'icon-scale': 'scale',
      'icon-palette': 'palette',
      'icon-paw': 'paw',
      'icon-chat': 'chat',
      'icon-compass': 'compass',
      'icon-clock': 'clock',
      'icon-sign': 'sign',
      'icon-sprout': 'sprout',
      'icon-globe': 'globe',
      'icon-bubble': 'bubble',
      'icon-run': 'run',
      'icon-ball': 'ball',
      'icon-hopscotch': 'hopscotch',
      'icon-tower': 'tower',
      'icon-search': 'search',
    };
    Object.entries(icons).forEach(([key, file]) => {
      const url = new URL(`icons/ui/${file}.svg`, document.baseURI).toString();
      this.load.svg(key, url, { width: 32, height: 32 });
    });
    preloadPixelabSheets(this);
    this.load.image(
      'title-escuela',
      new URL('assets/backgrounds/titulo-escuela.webp', document.baseURI).toString(),
    );
    for (const id of ['nina', 'nino']) {
      const url = new URL(`assets/avatars/${id}.png`, document.baseURI).toString();
      this.load.image(`avatar-${id}`, url);
    }
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLOR_HEX.page);
    registerPixelabSheets(this);
    buildWorldTextures(this);

    const glow = this.add.graphics();
    glow.fillStyle(COLOR_HEX.yellow, 0.12);
    glow.fillCircle(480, 220, 130);
    glow.fillStyle(COLOR_HEX.yellow, 0.08);
    glow.fillCircle(480, 220, 190);

    this.add
      .text(480, 190, 'AVENTURA', {
        fontFamily: FONT,
        fontSize: '58px',
        fontStyle: 'bold',
        color: COLOR.inkDeep,
      })
      .setOrigin(0.5);
    this.add
      .text(480, 252, 'MODELO', {
        fontFamily: FONT,
        fontSize: '46px',
        fontStyle: 'bold',
        color: COLOR.blue,
      })
      .setOrigin(0.5);

    const status = addText(this, 480, 340, 'Preparando la aventura…', 20, COLOR.mutedSoft);

    const barBg = this.add.graphics();
    barBg.fillStyle(COLOR_HEX.blue, 0.15);
    barBg.fillRoundedRect(330, 380, 300, 16, 8);
    const bar = this.add.graphics();
    bar.fillStyle(COLOR_HEX.yellow, 1);
    bar.fillRoundedRect(330, 380, 140, 16, 8);

    if (shouldAnimate()) {
      this.tweens.add({
        targets: bar,
        alpha: 0.4,
        duration: MOTION.duration.splash,
        yoyo: true,
        repeat: -1,
        ease: MOTION.ease.standard,
      });
    }

    void initStorage()
      .then((settings) => {
        audio.configure(settings);
        configureMotion(settings);
        this.time.delayedCall(motionDuration(350), () => {
          if (shouldAnimate()) {
            this.tweens.add({
              targets: [status, barBg, bar, glow],
              alpha: 0,
              duration: MOTION.duration.toast,
              ease: MOTION.ease.out,
            });
          } else {
            [status, barBg, bar, glow].forEach((object) => object.setVisible(false));
          }
          this.cameras.main.fadeOut(
            motionDuration(MOTION.duration.exit),
            FADE.r,
            FADE.g,
            FADE.b,
          );
          this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Title'));
        });
      })
      .catch((error: unknown) => {
        console.error(error);
        status.setText('No se pudo abrir el almacenamiento local del dispositivo.');
        status.setColor(COLOR.danger);
        this.add
          .text(480, 430, 'Cierra otras pestañas del juego y vuelve a intentar.', {
            fontFamily: FONT,
            fontSize: '16px',
            color: COLOR.inkDeep,
          })
          .setOrigin(0.5);
      });
  }
}
