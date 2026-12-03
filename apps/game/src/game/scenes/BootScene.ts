import Phaser from 'phaser';
import { initStorage } from '@aventura/data-store';
import { buildWorldTextures } from '../art/textures';
import { audio } from '../audio';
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
    };
    Object.entries(icons).forEach(([key, file]) => {
      const url = new URL(`icons/ui/${file}.svg`, document.baseURI).toString();
      this.load.svg(key, url, { width: 32, height: 32 });
    });
  }

  create(): void {
    this.cameras.main.setBackgroundColor(0xfff8ec);
    buildWorldTextures(this);

    const glow = this.add.graphics();
    glow.fillStyle(0xffd15c, 0.12);
    glow.fillCircle(480, 220, 130);
    glow.fillStyle(0xffd15c, 0.08);
    glow.fillCircle(480, 220, 190);

    this.add
      .text(480, 190, 'AVENTURA', {
        fontFamily: FONT,
        fontSize: '58px',
        fontStyle: 'bold',
        color: '#16334f',
      })
      .setOrigin(0.5);
    this.add
      .text(480, 252, 'MODELO', {
        fontFamily: FONT,
        fontSize: '46px',
        fontStyle: 'bold',
        color: '#1d6fd1',
      })
      .setOrigin(0.5);

    const status = addText(this, 480, 340, 'Preparando la aventura…', 20, '#5a7590');

    const barBg = this.add.graphics();
    barBg.fillStyle(0x1d6fd1, 0.15);
    barBg.fillRoundedRect(330, 380, 300, 16, 8);
    const bar = this.add.graphics();
    bar.fillStyle(0xffd15c, 1);
    bar.fillRoundedRect(330, 380, 140, 16, 8);

    this.tweens.add({
      targets: bar,
      alpha: 0.4,
      duration: 500,
      yoyo: true,
      repeat: -1,
    });

    void initStorage()
      .then((settings) => {
        audio.configure(settings);
        this.time.delayedCall(350, () => {
          this.tweens.add({
            targets: [status, barBg, bar, glow],
            alpha: 0,
            duration: 200,
          });
          this.cameras.main.fadeOut(260, 13, 36, 64);
          this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Title'));
        });
      })
      .catch((error: unknown) => {
        console.error(error);
        status.setText('No se pudo abrir el almacenamiento local del dispositivo.');
        status.setColor('#b93e36');
        this.add
          .text(480, 430, 'Cierra otras pestañas del juego y vuelve a intentar.', {
            fontFamily: FONT,
            fontSize: '16px',
            color: '#16334f',
          })
          .setOrigin(0.5);
      });
  }
}
