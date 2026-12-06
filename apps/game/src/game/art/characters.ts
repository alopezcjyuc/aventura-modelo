import Phaser from 'phaser';
import { COLOR_HEX } from '@aventura/design-tokens';
import { HAIR_COLORS, SHIRT_COLORS, SKIN_TONES } from '@aventura/game-data';
import type { CharacterLook } from '@aventura/game-data';

export interface CharacterTextureSet {
  key: string;
  down: [string, string];
  up: [string, string];
  side: [string, string];
}

type Direction = 'down' | 'up' | 'side';

const textureCache = new Map<string, CharacterTextureSet>();

function hex(value: string): number {
  return parseInt(value.replace('#', ''), 16);
}

/** Oscurece un color para usarlo como contorno del mismo tono (nunca negro puro). */
function darken(color: number, factor = 0.72): number {
  const r = Math.round(((color >> 16) & 0xff) * factor);
  const g = Math.round(((color >> 8) & 0xff) * factor);
  const b = Math.round((color & 0xff) * factor);
  return (r << 16) | (g << 8) | b;
}

function hashLook(look: CharacterLook): string {
  const raw = JSON.stringify(look);
  let hash = 0;
  for (let i = 0; i < raw.length; i += 1) {
    hash = (hash * 31 + raw.charCodeAt(i)) | 0;
  }
  return Math.abs(hash).toString(36);
}

function drawCharacter(
  scene: Phaser.Scene,
  textureKey: string,
  look: CharacterLook,
  direction: Direction,
  frame: 0 | 1,
): void {
  if (scene.textures.exists(textureKey)) return;
  const skin = hex(SKIN_TONES[look.customization.skinTone].hex);
  const skinDark = hex(SKIN_TONES[look.customization.skinTone].dark);
  const hair = hex(HAIR_COLORS[look.customization.hairColor].hex);
  const hairDark = hex(HAIR_COLORS[look.customization.hairColor].dark);
  const shirt = hex(SHIRT_COLORS[look.customization.shirtColor].hex);
  const uniform = hex(SHIRT_COLORS.azul.dark);
  const uniformLight = hex(SHIRT_COLORS.azul.hex);
  const trim = look.customization.shirtColor === 'blanco' ? uniformLight : COLOR_HEX.white;
  const shirtOutline = darken(shirt);
  const uniformDark = darken(uniform);
  // Moños y ligas solo en azul o blanco, igual que el uniforme.
  const bow = trim;
  const bowKnot = bow === COLOR_HEX.white ? uniformLight : uniformDark;
  const shoes = 0x28323d;
  const eye = 0x24303c;
  const bob = frame === 1 ? -1 : 0;
  const swing = frame === 1 ? 2 : -2;
  const dress = look.outfit === 'dress';
  const adultTrousers = look.outfit === 'uniform' && look.adult;
  const skirt = !dress && !adultTrousers && look.customization.bottomStyle === 'falda';

  const g = scene.add.graphics();

  // Sombra suave proyectada (luz desde arriba-izquierda).
  g.fillStyle(COLOR_HEX.inkDeep, 0.1);
  g.fillEllipse(34, 84, 36, 9);
  g.fillStyle(COLOR_HEX.inkDeep, 0.14);
  g.fillEllipse(32, 84, 26, 6);

  if (direction === 'side') {
    g.fillStyle(skin, 1);
    g.fillRoundedRect(27 + swing, 64, 8, 16, 3);
    g.fillRoundedRect(33 - swing, 63, 8, 17, 3);
    if (adultTrousers) {
      g.fillStyle(uniform, 1);
      g.fillRoundedRect(26 + swing, 58, 10, 22, 3);
      g.fillRoundedRect(32 - swing, 58, 10, 22, 3);
      g.lineStyle(2, uniformDark, 0.9);
      g.strokeRoundedRect(26 + swing, 58, 10, 22, 3);
      g.strokeRoundedRect(32 - swing, 58, 10, 22, 3);
    } else if (!skirt && !dress) {
      g.fillStyle(uniform, 1);
      g.fillRoundedRect(26 + swing, 58, 10, 10, 3);
      g.fillRoundedRect(32 - swing, 58, 10, 10, 3);
      g.lineStyle(2, uniformDark, 0.9);
      g.strokeRoundedRect(26 + swing, 58, 10, 10, 3);
      g.strokeRoundedRect(32 - swing, 58, 10, 10, 3);
    }
    g.fillStyle(shoes, 1);
    g.fillEllipse(30 + swing, 80, 13, 6);
    g.fillEllipse(38 - swing, 79, 13, 6);
  } else {
    g.fillStyle(skin, 1);
    g.fillRoundedRect(21, 64 + (frame === 1 ? -1 : 1), 9, 16, 3);
    g.fillRoundedRect(34, 64 + (frame === 1 ? 1 : -1), 9, 16, 3);
    if (adultTrousers) {
      g.fillStyle(uniform, 1);
      g.fillRoundedRect(20, 58, 11, 22, 3);
      g.fillRoundedRect(33, 58, 11, 22, 3);
      g.lineStyle(2, uniformDark, 0.9);
      g.strokeRoundedRect(20, 58, 11, 22, 3);
      g.strokeRoundedRect(33, 58, 11, 22, 3);
    } else if (!skirt && !dress) {
      g.fillStyle(uniform, 1);
      g.fillRoundedRect(20, 58, 11, 10, 3);
      g.fillRoundedRect(33, 58, 11, 10, 3);
      g.lineStyle(2, uniformDark, 0.9);
      g.strokeRoundedRect(20, 58, 11, 10, 3);
      g.strokeRoundedRect(33, 58, 11, 10, 3);
    }
    g.fillStyle(shoes, 1);
    g.fillEllipse(25.5, 80 + (frame === 1 ? -1 : 1), 13, 6);
    g.fillEllipse(38.5, 80 + (frame === 1 ? 1 : -1), 13, 6);
  }

  if (direction === 'side') {
    g.fillStyle(shirt, 1);
    g.fillRoundedRect(20, 35 + bob, 24, 26, 8);
    g.lineStyle(2.2, shirtOutline, 0.95);
    g.strokeRoundedRect(20, 35 + bob, 24, 26, 8);
    if (look.customization.topStyle === 'blusa') {
      g.fillStyle(trim, 1);
      g.fillRoundedRect(20, 36 + bob, 5, 10, 2);
      g.fillStyle(trim, 0.9);
      g.fillRoundedRect(39, 35 + bob, 5, 4, 2);
    } else {
      g.fillStyle(COLOR_HEX.white, 0.22);
      g.fillRoundedRect(23, 39 + bob, 13, 4, 2);
    }
  } else {
    g.fillStyle(shirt, 1);
    g.fillRoundedRect(19, 35 + bob, 26, 26, 8);
    g.lineStyle(2.2, shirtOutline, 0.95);
    g.strokeRoundedRect(19, 35 + bob, 26, 26, 8);
    if (look.customization.topStyle === 'blusa') {
      g.fillStyle(trim, 1);
      g.fillRoundedRect(26, 35 + bob, 12, 4, 2);
      g.fillStyle(trim, 0.9);
      g.fillCircle(20.5, 40 + bob, 3);
      g.fillCircle(43.5, 40 + bob, 3);
    } else {
      g.fillStyle(COLOR_HEX.white, 0.22);
      g.fillRoundedRect(24, 39 + bob, 16, 4, 2);
    }
  }

  if (direction === 'side') {
    g.fillStyle(skin, 1);
    g.fillRoundedRect(41, 37 + bob, 6, 17, 3);
    g.lineStyle(1.8, skinDark, 0.85);
    g.strokeRoundedRect(41, 37 + bob, 6, 17, 3);
  } else {
    g.fillStyle(skin, 1);
    g.fillRoundedRect(12, 37 + bob, 6, 16, 3);
    g.fillRoundedRect(46, 37 + bob, 6, 16, 3);
    g.lineStyle(1.8, skinDark, 0.85);
    g.strokeRoundedRect(12, 37 + bob, 6, 16, 3);
    g.strokeRoundedRect(46, 37 + bob, 6, 16, 3);
  }

  g.fillStyle(skin, 1);
  g.fillRect(29, 32 + bob, 6, 7);

  if (skirt || dress) {
    const outline = dress ? shirtOutline : uniformDark;
    if (direction === 'side') {
      const hem = [
        new Phaser.Math.Vector2(21, 50 + bob),
        new Phaser.Math.Vector2(43, 50 + bob),
        new Phaser.Math.Vector2(49, 68 + bob),
        new Phaser.Math.Vector2(15, 68 + bob),
      ];
      g.fillStyle(dress ? shirt : uniform, 1);
      g.fillPoints(hem, true);
      g.lineStyle(2.2, outline, 0.9);
      g.strokePoints(hem, true);
      g.fillStyle(uniform, 1);
      g.fillRect(15, 65 + bob, 34, 4);
    } else {
      const hem = [
        new Phaser.Math.Vector2(20, 50 + bob),
        new Phaser.Math.Vector2(44, 50 + bob),
        new Phaser.Math.Vector2(49, 68 + bob),
        new Phaser.Math.Vector2(15, 68 + bob),
      ];
      g.fillStyle(dress ? shirt : uniform, 1);
      g.fillPoints(hem, true);
      g.lineStyle(2.2, outline, 0.9);
      g.strokePoints(hem, true);
      g.fillStyle(uniform, 1);
      g.fillRect(15, 65 + bob, 34, 4);
      g.fillStyle(COLOR_HEX.white, dress ? 0.25 : 0.18);
      g.fillRect(25, 54 + bob, 2, 10);
      g.fillRect(38, 54 + bob, 2, 10);
    }
  }

  if (look.customization.hairStyle === 'coleta' && direction !== 'up') {
    g.fillStyle(hairDark, 1);
    g.fillCircle(49, 25 + bob, 8);
    g.fillStyle(hair, 1);
    g.fillCircle(48, 24 + bob, 6.5);
    g.fillStyle(bow, 1);
    g.fillCircle(43, 22 + bob, 2.5);
  }

  if (look.customization.hairStyle === 'trenzas') {
    g.fillStyle(hair, 1);
    g.fillRoundedRect(12, 28 + bob, 8, 28, 4);
    g.fillRoundedRect(44, 28 + bob, 8, 28, 4);
    g.fillStyle(hairDark, 1);
    g.fillRect(13, 34 + bob, 6, 2);
    g.fillRect(13, 42 + bob, 6, 2);
    g.fillRect(45, 34 + bob, 6, 2);
    g.fillRect(45, 42 + bob, 6, 2);
    g.fillStyle(bow, 1);
    g.fillCircle(16, 57 + bob, 3);
    g.fillCircle(48, 57 + bob, 3);
  }

  g.fillStyle(skinDark, 1);
  g.fillCircle(18, 29 + bob, 3);
  g.fillCircle(46, 29 + bob, 3);
  g.fillStyle(skin, 1);
  g.fillCircle(32, 27 + bob, 14.5);
  g.lineStyle(2.2, skinDark, 0.9);
  g.strokeCircle(32, 27 + bob, 14.5);

  if (direction === 'up') {
    g.fillStyle(hair, 1);
    g.fillCircle(32, 26 + bob, 15.5);
    g.lineStyle(2, hairDark, 0.9);
    g.strokeCircle(32, 26 + bob, 15.5);
    g.fillStyle(hairDark, 1);
    g.fillCircle(27, 21 + bob, 5);
    g.fillCircle(37, 30 + bob, 4);
  } else {
    g.fillStyle(hair, 1);
    g.fillEllipse(32, 17 + bob, 31, 17);
    g.lineStyle(2, hairDark, 0.9);
    g.strokeEllipse(32, 17 + bob, 31, 17);
    if (look.customization.hairStyle === 'corto') {
      g.fillStyle(hair, 1);
      g.fillRoundedRect(17, 20 + bob, 5, 12, 2);
      g.fillRoundedRect(42, 20 + bob, 5, 12, 2);
      g.lineStyle(2, hairDark, 0.85);
      g.strokeRoundedRect(17, 20 + bob, 5, 12, 2);
      g.strokeRoundedRect(42, 20 + bob, 5, 12, 2);
    } else if (look.customization.hairStyle === 'fleco') {
      g.fillStyle(hair, 1);
      g.fillRoundedRect(19, 15 + bob, 26, 11, 4);
      g.lineStyle(2, hairDark, 0.85);
      g.strokeRoundedRect(19, 15 + bob, 26, 11, 4);
      g.fillStyle(hairDark, 0.5);
      g.fillRect(24, 20 + bob, 16, 2);
    } else if (look.customization.hairStyle === 'coleta') {
      g.fillStyle(hair, 1);
      g.fillRoundedRect(19, 17 + bob, 26, 8, 4);
    } else {
      g.fillStyle(hairDark, 0.45);
      g.fillRect(31, 12 + bob, 2, 8);
    }
  }

  if (direction === 'down') {
    g.fillStyle(eye, 1);
    g.fillCircle(27, 29 + bob, 2);
    g.fillCircle(37, 29 + bob, 2);
    g.fillStyle(COLOR_HEX.white, 0.7);
    g.fillCircle(27.7, 28.3 + bob, 0.7);
    g.fillCircle(37.7, 28.3 + bob, 0.7);
    g.lineStyle(2, 0x6b4432, 1);
    g.beginPath();
    g.arc(32, 33 + bob, 5, 0.18 * Math.PI, 0.82 * Math.PI);
    g.strokePath();
    g.fillStyle(0xf2a0a0, 0.4);
    g.fillCircle(23, 34 + bob, 2.5);
    g.fillCircle(41, 34 + bob, 2.5);
  } else if (direction === 'side') {
    g.fillStyle(eye, 1);
    g.fillCircle(38, 29 + bob, 2);
    g.fillStyle(COLOR_HEX.white, 0.7);
    g.fillCircle(38.7, 28.3 + bob, 0.7);
    g.fillStyle(skinDark, 1);
    g.fillCircle(45, 30 + bob, 2);
    g.lineStyle(2, 0x6b4432, 1);
    g.beginPath();
    g.arc(39, 33 + bob, 4, 0.2 * Math.PI, 0.8 * Math.PI);
    g.strokePath();
    g.fillStyle(0xf2a0a0, 0.4);
    g.fillCircle(33, 34 + bob, 2.3);
  }

  const accessory = look.customization.accessory;
  if (accessory === 'gorra') {
    g.fillStyle(COLOR_HEX.gold, 1);
    g.fillEllipse(32, 13 + bob, 31, 15);
    g.fillStyle(0xd9a52f, 1);
    g.fillEllipse(32, 20 + bob, 31, 7);
    g.fillStyle(0xfff2c8, 1);
    g.fillCircle(32, 10 + bob, 2.5);
  } else if (accessory === 'lentes') {
    g.lineStyle(2, 0x2b3a4a, 1);
    if (direction === 'up') {
      g.strokeCircle(27, 29 + bob, 5);
      g.strokeCircle(37, 29 + bob, 5);
      g.lineBetween(32, 29 + bob, 32, 29 + bob);
    } else if (direction === 'side') {
      g.strokeCircle(38, 29 + bob, 5);
      g.lineBetween(33, 29 + bob, 30, 29 + bob);
    } else {
      g.strokeCircle(27, 29 + bob, 5);
      g.strokeCircle(37, 29 + bob, 5);
      g.lineBetween(32, 29 + bob, 32, 29 + bob);
    }
    g.fillStyle(COLOR_HEX.white, 0.25);
    g.fillCircle(26, 28 + bob, 1.5);
  } else if (accessory === 'mono') {
    g.fillStyle(bow, 1);
    g.fillTriangle(40, 15 + bob, 47, 11 + bob, 47, 19 + bob);
    g.fillTriangle(40, 15 + bob, 33, 11 + bob, 33, 19 + bob);
    g.fillStyle(bowKnot, 1);
    g.fillCircle(40, 15 + bob, 2.5);
  } else if (accessory === 'corona') {
    g.fillStyle(COLOR_HEX.yellow, 1);
    g.fillTriangle(23, 12, 27, 3, 31, 12);
    g.fillTriangle(30, 12, 34, 2, 38, 12);
    g.fillTriangle(37, 12, 41, 3, 45, 12);
    g.fillStyle(COLOR_HEX.yellowSoft, 1);
    g.fillCircle(27, 11, 1.5);
    g.fillCircle(34, 10, 1.5);
    g.fillCircle(41, 11, 1.5);
  }

  g.generateTexture(textureKey, 64, 88);
  g.destroy();
}

export function ensureCharacterTextures(
  scene: Phaser.Scene,
  look: CharacterLook,
): CharacterTextureSet {
  const key = `char-${hashLook(look)}`;
  const cached = textureCache.get(key);
  if (cached && scene.textures.exists(cached.down[0])) {
    ensureAnimations(scene, cached);
    return cached;
  }

  const directions: Direction[] = ['down', 'up', 'side'];
  for (const direction of directions) {
    for (const frame of [0, 1] as const) {
      drawCharacter(scene, `${key}-${direction}-${frame}`, look, direction, frame);
    }
  }

  const set: CharacterTextureSet = {
    key,
    down: [`${key}-down-0`, `${key}-down-1`],
    up: [`${key}-up-0`, `${key}-up-1`],
    side: [`${key}-side-0`, `${key}-side-1`],
  };
  textureCache.set(key, set);
  ensureAnimations(scene, set);
  return set;
}

function ensureAnimations(scene: Phaser.Scene, set: CharacterTextureSet): void {
  const definitions: Array<{ name: string; frames: [string, string] }> = [
    { name: 'walk-down', frames: set.down },
    { name: 'walk-up', frames: set.up },
    { name: 'walk-side', frames: set.side },
  ];
  for (const definition of definitions) {
    const animKey = `${set.key}-${definition.name}`;
    if (!scene.anims.exists(animKey)) {
      scene.anims.create({
        key: animKey,
        frames: definition.frames.map((texture) => ({ key: texture })),
        frameRate: 8,
        repeat: -1,
      });
    }
  }
}

export function idleTexture(
  set: CharacterTextureSet,
  direction: 'down' | 'up' | 'left' | 'right',
): string {
  if (direction === 'up') return set.up[0];
  if (direction === 'left' || direction === 'right') return set.side[0];
  return set.down[0];
}

/**
 * Retrato de busto para el cuadro de diálogo: recorta cabeza y hombros del
 * sprite frontal (64x88) y los amplía a un lienzo redondeado de 96 px.
 */
export function portraitTexture(scene: Phaser.Scene, set: CharacterTextureSet): string {
  const key = `${set.key}-portrait`;
  if (scene.textures.exists(key)) return key;
  const source = scene.textures.get(set.down[0]).getSourceImage();
  if (!(source instanceof HTMLCanvasElement) && !(source instanceof HTMLImageElement)) {
    return set.down[0];
  }
  const canvasTexture = scene.textures.createCanvas(key, 96, 96);
  const ctx = canvasTexture?.getContext();
  if (!canvasTexture || !ctx) return set.down[0];
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, 96, 96, 20);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 4, 0, 56, 56, 0, 0, 96, 96);
  ctx.restore();
  canvasTexture.refresh();
  return key;
}
