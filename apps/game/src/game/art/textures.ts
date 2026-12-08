import Phaser from 'phaser';
import { COLOR_HEX } from '@aventura/design-tokens';

type DrawFn = (g: Phaser.GameObjects.Graphics) => void;

function generate(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: DrawFn,
): void {
  if (scene.textures.exists(key)) return;
  const g = scene.add.graphics();
  draw(g);
  g.generateTexture(key, width, height);
  g.destroy();
}

function starPoints(cx: number, cy: number, outer: number, inner: number, points = 5): Phaser.Math.Vector2[] {
  const result: Phaser.Math.Vector2[] = [];
  const step = Math.PI / points;
  let angle = -Math.PI / 2;
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    result.push(new Phaser.Math.Vector2(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius));
    angle += step;
  }
  return result;
}

export function buildWorldTextures(scene: Phaser.Scene): void {
  generate(scene, 'tile-grass', 48, 48, (g) => {
    g.fillStyle(0x7cc46b, 1);
    g.fillRect(0, 0, 48, 48);
    g.fillStyle(0x6cb35b, 0.9);
    for (let i = 0; i < 6; i += 1) {
      const x = (i * 13 + 7) % 44;
      const y = (i * 19 + 9) % 40;
      g.fillRect(x, y, 2, 6);
    }
    g.fillStyle(0x9ad987, 0.8);
    g.fillCircle(11, 14, 2);
    g.fillCircle(35, 31, 2);
    g.fillCircle(26, 8, 1.5);
    g.fillCircle(40, 43, 1.5);
  });

  generate(scene, 'tile-pavement', 48, 48, (g) => {
    g.fillStyle(0xd8dee6, 1);
    g.fillRect(0, 0, 48, 48);
    g.lineStyle(1, 0xc2ccd8, 1);
    g.lineBetween(0, 24, 48, 24);
    g.lineBetween(24, 0, 24, 48);
    g.fillStyle(0xc8d2de, 0.7);
    g.fillRect(6, 9, 3, 3);
    g.fillRect(33, 36, 3, 3);
    g.fillStyle(0xeaf0f6, 0.8);
    g.fillRect(35, 12, 5, 2);
  });

  generate(scene, 'tile-patio', 48, 48, (g) => {
    g.fillStyle(0x244a75, 1);
    g.fillRect(0, 0, 48, 48);
    g.fillStyle(0x2b5583, 1);
    g.fillRect(2, 2, 20, 20);
    g.fillRect(26, 26, 20, 20);
    g.fillStyle(0x1d3f64, 1);
    g.fillRect(26, 2, 20, 20);
    g.fillRect(2, 26, 20, 20);
    g.lineStyle(1, 0x7fa4c8, 0.35);
    g.lineBetween(0, 0, 48, 0);
    g.lineBetween(0, 24, 48, 24);
    g.lineBetween(0, 0, 0, 48);
    g.lineBetween(24, 0, 24, 48);
    g.fillStyle(0x9fbcd8, 0.25);
    g.fillRect(7, 40, 10, 2);
  });

  generate(scene, 'tile-floor', 48, 48, (g) => {
    g.fillStyle(0xf4eddf, 1);
    g.fillRect(0, 0, 48, 48);
    g.lineStyle(1, 0xe5dac6, 1);
    g.lineBetween(0, 24, 48, 24);
    g.lineBetween(24, 0, 24, 48);
    g.fillStyle(0xe9dfcd, 0.8);
    g.fillRect(8, 8, 6, 2);
    g.fillRect(33, 34, 7, 2);
    g.fillStyle(0xd9cbb3, 0.5);
    g.fillCircle(38, 14, 1.6);
  });

  generate(scene, 'tile-wall', 48, 48, (g) => {
    g.fillStyle(0xf7f9fc, 1);
    g.fillRect(0, 0, 48, 48);
    g.fillStyle(0xe7edf4, 1);
    g.fillRect(0, 0, 48, 4);
    g.fillStyle(0xdfe7f0, 1);
    g.fillRect(0, 40, 48, 8);
    g.lineStyle(1, 0xdfe7f0, 0.9);
    g.lineBetween(24, 4, 24, 40);
    g.lineBetween(0, 22, 48, 22);
    g.fillStyle(COLOR_HEX.white, 0.8);
    g.fillRect(4, 7, 12, 2);
  });

  generate(scene, 'tile-threshold', 48, 48, (g) => {
    g.fillStyle(0xb8c6d4, 1);
    g.fillRect(0, 0, 48, 48);
    g.fillStyle(0xa6b6c6, 1);
    g.fillRect(0, 16, 48, 6);
    g.fillRect(0, 32, 48, 4);
    g.fillStyle(0xd4dee8, 1);
    g.fillRect(0, 8, 48, 3);
  });

  generate(scene, 'prop-door', 56, 80, (g) => {
    g.fillStyle(COLOR_HEX.cream, 1);
    g.fillRoundedRect(0, 0, 56, 80, 6);
    g.fillStyle(0x1f6fd1, 1);
    g.fillRoundedRect(4, 4, 48, 74, 4);
    g.fillStyle(0xcfe6ff, 1);
    g.fillRoundedRect(9, 9, 38, 22, 3);
    g.fillStyle(0xffffff, 0.75);
    g.fillRect(12, 12, 10, 4);
    g.fillStyle(COLOR_HEX.blue, 1);
    g.fillRect(27, 9, 2, 22);
    g.fillStyle(0x15579f, 1);
    g.fillRoundedRect(9, 40, 38, 30, 3);
    g.lineStyle(2, 0x2f80e6, 1);
    g.strokeRoundedRect(13, 44, 30, 22, 2);
    g.fillStyle(COLOR_HEX.yellow, 1);
    g.fillCircle(46, 55, 3.5);
    g.fillStyle(COLOR_HEX.navy, 0.28);
    g.fillRect(4, 75, 48, 3);
  });

  generate(scene, 'prop-stairs', 88, 72, (g) => {
    g.fillStyle(COLOR_HEX.navy, 0.14);
    g.fillEllipse(44, 67, 74, 8);
    // Hueco de la planta baja: por aquí se baja al patio.
    g.fillStyle(0x244a75, 1);
    g.fillRoundedRect(8, 46, 72, 20, 5);
    g.fillStyle(0x1d3f64, 1);
    g.fillRoundedRect(12, 51, 64, 13, 4);
    const steps = [
      { x: 27, y: 6, w: 34 },
      { x: 20, y: 19, w: 48 },
      { x: 13, y: 32, w: 62 },
    ];
    steps.forEach(({ x, y, w }) => {
      g.fillStyle(0xd9e2ec, 1);
      g.fillRoundedRect(x, y, w, 13, 2);
      g.fillStyle(0xeef3f8, 1);
      g.fillRect(x + 1, y + 1, w - 2, 4);
      g.lineStyle(1.5, 0x8fa0b3, 0.9);
      g.strokeRoundedRect(x, y, w, 13, 2);
      g.fillStyle(0xa7b6c6, 1);
      g.fillRect(x + 1, y + 10, w - 2, 3);
    });
    g.fillStyle(0xf2c14e, 1);
    g.fillCircle(44, 58, 9);
    g.lineStyle(2, COLOR_HEX.navy, 0.85);
    g.strokeCircle(44, 58, 9);
    g.fillStyle(COLOR_HEX.navy, 1);
    g.fillRect(42.6, 52, 2.8, 7);
    g.fillTriangle(44, 66, 38.6, 58, 49.4, 58);
  });

  generate(scene, 'prop-tree', 96, 120, (g) => {
    g.fillStyle(0x7a5634, 1);
    g.fillRoundedRect(42, 70, 14, 44, 5);
    g.fillStyle(0x8d6741, 1);
    g.fillRect(48, 74, 5, 38);
    g.fillStyle(0x2f7f4b, 1);
    g.fillCircle(48, 46, 34);
    g.fillStyle(0x3d995c, 1);
    g.fillCircle(30, 52, 22);
    g.fillCircle(66, 52, 22);
    g.fillStyle(0x54b274, 1);
    g.fillCircle(48, 34, 20);
    g.fillCircle(62, 40, 13);
    g.fillStyle(0x76c98f, 0.9);
    g.fillCircle(40, 30, 8);
    g.fillCircle(58, 26, 5);
    g.fillStyle(0x22643b, 1);
    g.fillCircle(36, 58, 6);
    g.fillCircle(64, 58, 5);
    g.fillEllipse(48, 114, 52, 10);
    g.fillStyle(0x000000, 0.12);
    g.fillEllipse(48, 114, 44, 7);
  });

  generate(scene, 'prop-planter', 48, 56, (g) => {
    g.fillStyle(0xb5653c, 1);
    g.fillPoints(
      [
        new Phaser.Math.Vector2(10, 30),
        new Phaser.Math.Vector2(38, 30),
        new Phaser.Math.Vector2(34, 54),
        new Phaser.Math.Vector2(14, 54),
      ],
      true,
    );
    g.fillStyle(0xcc7a4f, 1);
    g.fillRoundedRect(7, 26, 34, 8, 3);
    g.fillStyle(0x3d995c, 1);
    g.fillCircle(18, 22, 8);
    g.fillCircle(31, 20, 8);
    g.fillStyle(0x54b274, 1);
    g.fillCircle(24, 15, 7);
    g.fillStyle(0xf26a8d, 1);
    g.fillCircle(16, 14, 4);
    g.fillStyle(COLOR_HEX.yellow, 1);
    g.fillCircle(31, 12, 4);
    g.fillStyle(COLOR_HEX.white, 0.8);
    g.fillCircle(16, 12, 1.5);
    g.fillCircle(31, 10, 1.5);
  });

  generate(scene, 'prop-bench', 80, 46, (g) => {
    g.fillStyle(0x8a5a35, 1);
    g.fillRoundedRect(4, 4, 72, 8, 4);
    g.fillRoundedRect(4, 18, 72, 9, 4);
    g.fillStyle(0xa06c42, 1);
    g.fillRoundedRect(4, 4, 72, 4, 2);
    g.fillRoundedRect(4, 18, 72, 4, 2);
    g.fillStyle(0x5f6b78, 1);
    g.fillRect(10, 26, 5, 18);
    g.fillRect(65, 26, 5, 18);
    g.fillEllipse(40, 45, 66, 6);
  });

  generate(scene, 'prop-slide', 100, 112, (g) => {
    g.fillStyle(0x7c8a99, 1);
    g.fillRect(14, 34, 7, 74);
    g.fillRect(46, 30, 7, 78);
    g.fillStyle(0xd7dee7, 1);
    g.fillRect(12, 30, 44, 6);
    g.fillStyle(COLOR_HEX.red, 1);
    g.fillRoundedRect(12, 22, 46, 10, 4);
    g.lineStyle(5, 0x7c8a99, 1);
    g.lineBetween(22, 40, 22, 100);
    g.lineBetween(40, 40, 40, 100);
    g.fillStyle(0x38b2ac, 1);
    g.fillRoundedRect(46, 34, 46, 16, 8);
    g.lineStyle(12, 0x38b2ac, 1);
    g.lineBetween(56, 50, 88, 94);
    g.lineStyle(12, 0x2c948f, 1);
    g.lineBetween(88, 94, 96, 104);
    g.fillStyle(COLOR_HEX.yellow, 1);
    g.fillCircle(18, 26, 4);
    g.fillEllipse(50, 108, 70, 7);
  });

  generate(scene, 'prop-swings', 120, 112, (g) => {
    g.lineStyle(6, 0x7c8a99, 1);
    g.lineBetween(18, 104, 34, 16);
    g.lineBetween(34, 16, 50, 104);
    g.lineBetween(102, 104, 86, 16);
    g.lineBetween(86, 16, 70, 104);
    g.lineStyle(6, 0x9aa8b6, 1);
    g.lineBetween(30, 18, 90, 18);
    g.lineStyle(2, 0x5f6b78, 1);
    g.lineBetween(48, 20, 48, 62);
    g.lineBetween(62, 20, 62, 62);
    g.lineBetween(80, 20, 80, 56);
    g.lineBetween(92, 20, 92, 56);
    g.fillStyle(0xe9933b, 1);
    g.fillRoundedRect(42, 62, 26, 9, 4);
    g.fillStyle(COLOR_HEX.purple, 1);
    g.fillRoundedRect(74, 56, 26, 9, 4);
    g.fillStyle(0x000000, 0.12);
    g.fillEllipse(60, 108, 100, 8);
  });

  generate(scene, 'prop-playhouse', 116, 112, (g) => {
    g.fillStyle(0x000000, 0.12);
    g.fillEllipse(58, 104, 104, 10);
    // Cuerpo de plástico con textura de piedra, como la casita del patio.
    g.fillStyle(0xcfae86, 1);
    g.fillRoundedRect(18, 50, 82, 56, 6);
    g.fillStyle(0xbb9569, 1);
    for (let row = 0; row < 4; row += 1) {
      const y = 56 + row * 12;
      for (let col = 0; col < 5; col += 1) {
        const x = 22 + col * 16 + (row % 2) * 7;
        if (x + 13 > 96) continue;
        g.fillRoundedRect(x, y, 13, 9, 2);
      }
    }
    g.fillStyle(0xdcc19a, 1);
    g.fillRoundedRect(18, 44, 82, 12, 4);
    // Techo azul a dos aguas.
    g.fillStyle(0x2f6fd1, 1);
    g.fillPoints(
      [
        new Phaser.Math.Vector2(58, 8),
        new Phaser.Math.Vector2(112, 48),
        new Phaser.Math.Vector2(4, 48),
      ],
      true,
    );
    g.fillStyle(0x4a8ae8, 1);
    g.fillPoints(
      [
        new Phaser.Math.Vector2(58, 15),
        new Phaser.Math.Vector2(103, 45),
        new Phaser.Math.Vector2(13, 45),
      ],
      true,
    );
    g.fillStyle(0x15579f, 1);
    g.fillRect(54, 8, 8, 40);
    // Puerta y ventanas en arco.
    g.fillStyle(0x6a5138, 1);
    g.fillRoundedRect(48, 72, 20, 34, { tl: 10, tr: 10, bl: 2, br: 2 });
    g.fillStyle(0xcfe6ff, 1);
    g.fillRoundedRect(26, 66, 16, 20, { tl: 8, tr: 8, bl: 3, br: 3 });
    g.fillRoundedRect(74, 66, 16, 20, { tl: 8, tr: 8, bl: 3, br: 3 });
    g.fillStyle(COLOR_HEX.white, 0.85);
    g.fillRect(28, 68, 5, 8);
    g.fillRect(76, 68, 5, 8);
    g.fillStyle(0xf2c14e, 1);
    g.fillRoundedRect(52, 82, 12, 3, 1.5);
  });

  generate(scene, 'prop-bookshelf', 84, 88, (g) => {
    g.fillStyle(0x8a5a35, 1);
    g.fillRoundedRect(4, 4, 76, 82, 5);
    g.fillStyle(0xa06c42, 1);
    g.fillRoundedRect(8, 8, 68, 74, 3);
    g.fillStyle(0x6d4728, 1);
    g.fillRect(10, 33, 64, 5);
    g.fillRect(10, 58, 64, 5);
    const bookColors = [COLOR_HEX.red, 0x1d6fd1, 0x3fa66a, COLOR_HEX.yellow, COLOR_HEX.purple, 0xe9933b];
    for (let row = 0; row < 2; row += 1) {
      const baseY = row === 0 ? 14 : 40;
      for (let i = 0; i < 6; i += 1) {
        g.fillStyle(bookColors[(i + row) % bookColors.length], 1);
        g.fillRoundedRect(13 + i * 10.5, baseY + 6 + (i % 2), 8, 15 - (i % 2), 1.5);
      }
    }
    g.fillStyle(0x3fa66a, 0.5);
    g.fillRoundedRect(18, 66, 46, 10, 3);
    g.fillStyle(COLOR_HEX.yellow, 1);
    g.fillCircle(28, 71, 3);
  });

  generate(scene, 'prop-desk', 72, 56, (g) => {
    g.fillStyle(0x8a5a35, 1);
    g.fillRoundedRect(4, 10, 64, 10, 4);
    g.fillStyle(0xa06c42, 1);
    g.fillRoundedRect(4, 10, 64, 5, 2);
    g.fillStyle(0x6d4728, 1);
    g.fillRect(12, 20, 6, 32);
    g.fillRect(54, 20, 6, 32);
    g.fillStyle(COLOR_HEX.white, 1);
    g.fillRect(22, 6, 24, 12);
    g.fillStyle(0x1d6fd1, 0.5);
    g.fillRect(25, 9, 8, 2);
    g.fillRect(25, 12, 12, 2);
    g.fillStyle(COLOR_HEX.red, 1);
    g.fillCircle(55, 8, 3);
  });

  generate(scene, 'prop-rug', 96, 64, (g) => {
    g.fillStyle(COLOR_HEX.purple, 1);
    g.fillRoundedRect(4, 4, 88, 56, 14);
    g.fillStyle(0xb78bea, 1);
    g.fillRoundedRect(10, 10, 76, 44, 10);
    g.lineStyle(3, COLOR_HEX.yellow, 0.9);
    g.strokeRoundedRect(16, 15, 64, 34, 8);
    g.fillStyle(0xfff9ec, 0.8);
    g.fillCircle(30, 32, 3);
    g.fillCircle(48, 32, 3);
    g.fillCircle(66, 32, 3);
  });

  generate(scene, 'prop-sign', 56, 72, (g) => {
    g.fillStyle(0x7a5634, 1);
    g.fillRoundedRect(25, 34, 7, 34, 3);
    g.fillStyle(0xf2c14e, 1);
    g.fillRoundedRect(4, 6, 48, 34, 7);
    g.fillStyle(0xfff2c8, 1);
    g.fillRoundedRect(8, 10, 40, 26, 5);
    g.fillStyle(0x31506d, 1);
    g.fillRect(14, 16, 28, 3);
    g.fillRect(18, 23, 20, 3);
    g.fillStyle(COLOR_HEX.red, 1);
    g.fillCircle(35, 30, 3);
    g.fillEllipse(28, 69, 22, 5);
  });

  generate(scene, 'prop-stairs-sign', 60, 84, (g) => {
    g.fillStyle(COLOR_HEX.navy, 0.12);
    g.fillEllipse(30, 80, 34, 6);
    g.fillStyle(0x7a5634, 1);
    g.fillRoundedRect(27, 42, 7, 38, 3);
    g.fillStyle(0xf2c14e, 1);
    g.fillRoundedRect(3, 4, 54, 46, 9);
    g.fillStyle(0xfff2c8, 1);
    g.fillRoundedRect(8, 9, 44, 36, 6);
    g.fillStyle(0x31506d, 1);
    g.fillRect(27, 22, 6, 18);
    g.fillTriangle(30, 12, 17, 26, 43, 26);
  });

  generate(scene, 'prop-fountain', 100, 84, (g) => {
    g.fillStyle(0x9fb0c2, 1);
    g.fillEllipse(50, 58, 92, 40);
    g.fillStyle(0x7f93a8, 1);
    g.fillEllipse(50, 58, 80, 32);
    g.fillStyle(0x77c8ec, 1);
    g.fillEllipse(50, 58, 68, 24);
    g.fillStyle(0xa8e3f9, 0.9);
    g.fillEllipse(42, 55, 26, 8);
    g.fillStyle(0xc7d3df, 1);
    g.fillRoundedRect(44, 30, 12, 24, 4);
    g.fillEllipse(50, 30, 38, 14);
    g.fillStyle(0x77c8ec, 1);
    g.fillEllipse(50, 28, 30, 9);
    g.fillStyle(COLOR_HEX.red, 1);
    g.fillCircle(50, 18, 4);
    g.fillStyle(0xf5a3a3, 1);
    g.fillCircle(50, 14, 2);
    g.fillStyle(0x000000, 0.12);
    g.fillEllipse(50, 80, 84, 7);
  });

  generate(scene, 'marker-star', 64, 64, (g) => {
    g.fillStyle(0xffe9a8, 0.5);
    g.fillCircle(32, 32, 30);
    g.fillStyle(0xffc93c, 1);
    g.fillPoints(starPoints(32, 32, 24, 11), true);
    g.fillStyle(COLOR_HEX.yellowSoft, 1);
    g.fillPoints(starPoints(32, 31, 17, 8), true);
  });

  generate(scene, 'icon-star', 24, 24, (g) => {
    g.fillStyle(0xffc93c, 1);
    g.fillPoints(starPoints(12, 12, 10, 4.5), true);
    g.fillStyle(COLOR_HEX.yellowSoft, 0.9);
    g.fillPoints(starPoints(12, 11, 6.5, 3), true);
  });

  generate(scene, 'soft-shadow', 64, 24, (g) => {
    g.fillStyle(COLOR_HEX.navy, 0.18);
    g.fillEllipse(32, 12, 60, 20);
  });
}
