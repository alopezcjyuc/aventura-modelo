import Phaser from 'phaser';
import { COLOR_HEX } from '@aventura/design-tokens';
import {
  characterById,
  GALLERY_AVATAR_IDS,
  GALLERY_AVATARS,
  galleryLook,
  HAIR_COLORS,
  NPCS,
  sameLook,
  SHIRT_COLORS,
  SKIN_TONES,
} from '@aventura/game-data';
import type { CharacterLook, GalleryAvatarId } from '@aventura/game-data';
import type { CharacterId } from '@aventura/shared-types';

export interface CharacterTextureSet {
  key: string;
  down: string[];
  up: string[];
  side: string[];
}

export const PIXELAB_SHEETS = [
  'mia',
  'gael',
  'ceci',
  'carlitos',
  'vale',
  'miss-nat',
  'cristy',
  'fer',
  'yuyi',
  'wendy',
  'karlita',
  'jesi',
  'diane',
  'aranza',
  'julia',
  'alumno-1',
  'alumno-2',
  'alumno-3',
  'alumno-4',
  'alumno-5',
  'alumno-6',
  'alumno-7',
  'rigo',
  'betty',
  ...GALLERY_AVATAR_IDS,
] as const;
type PixelabSheet = (typeof PIXELAB_SHEETS)[number];
const PIXELAB_FRAMES = 6;
const PIXELAB_CELL_W = 128;
const PIXELAB_CELL_H = 176;

type BasePixelabSheet = Exclude<PixelabSheet, GalleryAvatarId>;

const BASE_LOOKS: Record<BasePixelabSheet, CharacterLook> = {
  mia: { customization: characterById('nina').defaultCustomization, outfit: 'uniform', adult: false },
  gael: { customization: characterById('nino').defaultCustomization, outfit: 'uniform', adult: false },
  ceci: NPCS.ceci.look,
  carlitos: NPCS.carlitos.look,
  vale: NPCS.vale.look,
  'miss-nat': NPCS['miss-nat'].look,
  cristy: NPCS.cristy.look,
  fer: NPCS.fer.look,
  yuyi: NPCS.yuyi.look,
  wendy: NPCS.wendy.look,
  karlita: NPCS.karlita.look,
  jesi: NPCS.jesi.look,
  diane: NPCS.diane.look,
  aranza: NPCS.aranza.look,
  julia: NPCS.julia.look,
  'alumno-1': NPCS['alumno-1'].look,
  'alumno-2': NPCS['alumno-2'].look,
  'alumno-3': NPCS['alumno-3'].look,
  'alumno-4': NPCS['alumno-4'].look,
  'alumno-5': NPCS['alumno-5'].look,
  'alumno-6': NPCS['alumno-6'].look,
  'alumno-7': NPCS['alumno-7'].look,
  rigo: NPCS.rigo.look,
  betty: NPCS.betty.look,
};

const PIXELAB_LOOKS: Record<PixelabSheet, CharacterLook> = {
  ...BASE_LOOKS,
  ...(Object.fromEntries(
    GALLERY_AVATARS.map((avatar) => [avatar.id, galleryLook(avatar)]),
  ) as Record<GalleryAvatarId, CharacterLook>),
};

// Mía y Gael son el diseño oficial: su hoja solo se usa cuando el look del
// perfil sigue intacto. Un look personalizado se dibuja por procedimiento.
const PIXELAB_PLAYER: Record<CharacterId, PixelabSheet> = { nina: 'mia', nino: 'gael' };

export function preloadPixelabSheets(scene: Phaser.Scene): void {
  for (const id of PIXELAB_SHEETS) {
    const url = new URL(`assets/characters/${id}.png`, document.baseURI).toString();
    scene.load.image(`pixelab-${id}-sheet`, url);
  }
}

export function registerPixelabSheets(scene: Phaser.Scene): void {
  const directions = ['down', 'up', 'side'] as const;
  for (const id of PIXELAB_SHEETS) {
    const sheetKey = `pixelab-${id}-sheet`;
    if (!scene.textures.exists(sheetKey)) continue;
    const source = scene.textures.get(sheetKey).getSourceImage();
    if (!(source instanceof HTMLImageElement) && !(source instanceof HTMLCanvasElement)) continue;
    directions.forEach((direction, row) => {
      for (let frame = 0; frame < PIXELAB_FRAMES; frame += 1) {
        const key = `pixelab-${id}-${direction}-${frame}`;
        if (scene.textures.exists(key)) continue;
        const texture = scene.textures.createCanvas(key, PIXELAB_CELL_W, PIXELAB_CELL_H);
        const ctx = texture?.getContext();
        if (!texture || !ctx) continue;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          source,
          frame * PIXELAB_CELL_W,
          row * PIXELAB_CELL_H,
          PIXELAB_CELL_W,
          PIXELAB_CELL_H,
          0,
          0,
          PIXELAB_CELL_W,
          PIXELAB_CELL_H,
        );
        texture.refresh();
      }
    });
  }
}

function sheetSet(scene: Phaser.Scene, id: PixelabSheet): CharacterTextureSet | null {
  if (!scene.textures.exists(`pixelab-${id}-down-0`)) return null;
  const frames = (direction: 'down' | 'up' | 'side') =>
    Array.from({ length: PIXELAB_FRAMES }, (_, frame) => `pixelab-${id}-${direction}-${frame}`);
  return { key: `pixelab-${id}`, down: frames('down'), up: frames('up'), side: frames('side') };
}

function pixelabSet(scene: Phaser.Scene, look: CharacterLook): CharacterTextureSet | null {
  const entry = (Object.entries(PIXELAB_LOOKS) as Array<[PixelabSheet, CharacterLook]>).find(([, preset]) =>
    sameLook(look, preset),
  );
  return entry ? sheetSet(scene, entry[0]) : null;
}

type Direction = 'down' | 'up' | 'side';
type Frame = 0 | 1 | 2 | 3;

const textureCache = new Map<string, CharacterTextureSet>();

function hex(value: string): number {
  return parseInt(value.replace('#', ''), 16);
}

function channel(color: number, shift: number): number {
  return (color >> shift) & 0xff;
}

/** Oscurece un color para usarlo como contorno del mismo tono (nunca negro puro). */
function darken(color: number, factor = 0.72): number {
  const r = Math.round(channel(color, 16) * factor);
  const g = Math.round(channel(color, 8) * factor);
  const b = Math.round(channel(color, 0) * factor);
  return (r << 16) | (g << 8) | b;
}

function lighten(color: number, factor = 1.22): number {
  const r = Math.min(255, Math.round(channel(color, 16) * factor));
  const g = Math.min(255, Math.round(channel(color, 8) * factor));
  const b = Math.min(255, Math.round(channel(color, 0) * factor));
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

/**
 * Postura de cada fotograma del ciclo de caminata: balanceo del cuerpo, piernas
 * y brazos. Cuatro poses (contacto, paso, contacto inverso, paso) para que el
 * caminar se lea mejor que con dos fotogramas alternados.
 */
const WALK: Record<Direction, Array<{ bob: number; front: number; back: number; arm: number }>> = {
  down: [
    { bob: 0, front: 3, back: -2.4, arm: 2.4 },
    { bob: -1.5, front: 0.6, back: 0, arm: 0.5 },
    { bob: 0, front: -2.4, back: 3, arm: -2.4 },
    { bob: -1.5, front: 0, back: 0.6, arm: -0.5 },
  ],
  up: [
    { bob: 0, front: 3, back: -2.4, arm: 2.4 },
    { bob: -1.5, front: 0.6, back: 0, arm: 0.5 },
    { bob: 0, front: -2.4, back: 3, arm: -2.4 },
    { bob: -1.5, front: 0, back: 0.6, arm: -0.5 },
  ],
  side: [
    { bob: 0, front: 4.2, back: -3.4, arm: 3.4 },
    { bob: -1.6, front: 1.2, back: -0.6, arm: 1 },
    { bob: 0, front: -3.4, back: 4.2, arm: -3.4 },
    { bob: -1.6, front: -0.6, back: 1.2, arm: -1 },
  ],
};

function drawCharacter(
  scene: Phaser.Scene,
  textureKey: string,
  look: CharacterLook,
  direction: Direction,
  frame: Frame,
): void {
  if (scene.textures.exists(textureKey)) return;
  const skin = hex(SKIN_TONES[look.customization.skinTone].hex);
  const skinDark = hex(SKIN_TONES[look.customization.skinTone].dark);
  const skinLight = lighten(skin, 1.1);
  const hair = hex(HAIR_COLORS[look.customization.hairColor].hex);
  const hairDark = hex(HAIR_COLORS[look.customization.hairColor].dark);
  const hairLight = lighten(hair, 1.24);
  const shirt = hex(SHIRT_COLORS[look.customization.shirtColor].hex);
  const shirtLight = lighten(shirt, 1.2);
  const shirtOutline = darken(shirt, 0.7);
  const uniform = hex(SHIRT_COLORS.azul.dark);
  const uniformLight = hex(SHIRT_COLORS.azul.hex);
  const uniformOutline = darken(uniform, 0.75);
  const trim = look.customization.shirtColor === 'blanco' ? uniformLight : COLOR_HEX.white;
  const trimOutline = darken(trim, 0.82);
  const bow = trim;
  const bowKnot = bow === COLOR_HEX.white ? uniformLight : uniformOutline;
  const shoe = 0x26313c;
  const shoeDark = 0x1a232c;
  const sock = 0xf6f1e5;
  const eye = 0x27313d;
  const blush = 0xf2a0a0;

  const pose = WALK[direction][frame];
  const bob = pose.bob;
  const swing = pose.arm;
  const dress = look.outfit === 'dress';
  const adult = look.adult;
  const adultTrousers = look.outfit === 'uniform' && adult;
  const skirt = !dress && !adultTrousers && look.customization.bottomStyle === 'falda';
  const shorts = !dress && !adultTrousers && look.customization.bottomStyle === 'short';
  const trousers = !dress && !adultTrousers && look.customization.bottomStyle === 'pantalon';

  const headY = (adult ? 25 : 27) + bob;
  const headR = adult ? 13.4 : 14.2;
  const shoulderY = (adult ? 39 : 41) + bob;
  const waistY = (adult ? 62 : 60) + bob;
  const legTop = waistY - 2;
  const footY = 84;

  const g = scene.add.graphics();

  // Sombra suave proyectada (luz desde arriba-izquierda).
  g.fillStyle(COLOR_HEX.inkDeep, 0.09);
  g.fillEllipse(33, 84.5, 38, 10);
  g.fillStyle(COLOR_HEX.inkDeep, 0.13);
  g.fillEllipse(32, 84.5, 27, 7);

  const leftArmX = direction === 'side' ? 39.5 : 13.5;
  const rightArmX = direction === 'side' ? 0 : 45.5;

  // --- Piernas, calcetines y zapatos -------------------------------------
  if (direction === 'side') {
    const frontX = 31 + pose.front;
    const backX = 34 + pose.back;
    g.fillStyle(skinDark, 1);
    g.fillRoundedRect(backX - 3.6, legTop, 7.2, footY - 6 - legTop, 3.2);
    g.fillStyle(skin, 1);
    g.fillRoundedRect(frontX - 3.8, legTop, 7.6, footY - 6 - legTop, 3.2);
    if (!adultTrousers && !trousers) {
      g.fillStyle(sock, 1);
      g.fillRoundedRect(backX - 3.6, footY - 9, 7.2, 5, 2);
      g.fillRoundedRect(frontX - 3.8, footY - 9, 7.6, 5, 2);
    }
    g.fillStyle(shoeDark, 1);
    g.fillEllipse(backX + 1, footY - 0.6, 12.5, 6);
    g.fillStyle(shoe, 1);
    g.fillEllipse(frontX + 1.4, footY, 13.5, 6.4);
    g.fillStyle(0x3a4753, 1);
    g.fillEllipse(frontX + 2.2, footY - 1.4, 6, 2.2);
  } else {
    const legL = 22 + (pose.front < 0 ? pose.front : 0);
    const legR = 34 + (pose.back < 0 ? pose.back : 0);
    const liftL = pose.front > 0 ? -2.8 : 0;
    const liftR = pose.back > 0 ? -2.8 : 0;
    g.fillStyle(skinDark, 1);
    g.fillRoundedRect(legR, legTop, 7.6, footY - 6 + liftR - legTop, 3.4);
    g.fillStyle(skin, 1);
    g.fillRoundedRect(legL, legTop, 7.6, footY - 6 + liftL - legTop, 3.4);
    if (!adultTrousers && !trousers) {
      g.fillStyle(sock, 1);
      g.fillRoundedRect(legL, footY - 9 + liftL, 7.6, 5, 2);
      g.fillRoundedRect(legR, footY - 9 + liftR, 7.6, 5, 2);
    }
    g.fillStyle(shoeDark, 1);
    g.fillEllipse(legR + 3.6, footY + liftR + 0.8, 13.5, 6.2);
    g.fillStyle(shoe, 1);
    g.fillEllipse(legL + 3.6, footY + liftL, 13.8, 6.6);
    g.fillStyle(0x3a4753, 1);
    g.fillEllipse(legL + 4.4, footY + liftL - 1.5, 5.6, 2.1);
  }

  if (adultTrousers) {
    const legL = direction === 'side' ? 26 + pose.front : 20;
    const legR = direction === 'side' ? 32 + pose.back : 33;
    const width = direction === 'side' ? 9 : 11;
    for (const [x, lift] of [
      [legL, direction === 'side' ? 0 : pose.front > 0 ? -2.4 : 0],
      [legR, direction === 'side' ? 0 : pose.back > 0 ? -2.4 : 0],
    ] as const) {
      g.fillStyle(uniform, 1);
      g.fillRoundedRect(x, 57 + bob, width, footY - 7 + lift - (57 + bob), 3);
      g.fillStyle(uniformLight, 0.28);
      g.fillRect(x + 1.8, 59 + bob, 1.4, footY - 12 - (57 + bob));
      g.lineStyle(1.6, uniformOutline, 0.85);
      g.strokeRoundedRect(x, 57 + bob, width, footY - 7 + lift - (57 + bob), 3);
    }
  }

  if (shorts) {
    g.fillStyle(uniform, 1);
    g.fillRoundedRect(19.5, 56 + bob, 25, 11, 4);
    g.fillStyle(uniformLight, 0.25);
    g.fillRect(22, 58 + bob, 20, 1.6);
    g.lineStyle(1.6, uniformOutline, 0.8);
    g.strokeRoundedRect(19.5, 56 + bob, 25, 11, 4);
  }

  if (trousers) {
    const top = 56 + bob;
    const legs: Array<[number, number, number]> =
      direction === 'side'
        ? [
            [34 + pose.back - 3.6, 7.2, 0],
            [31 + pose.front - 3.8, 7.6, 0],
          ]
        : [
            [34 + (pose.back < 0 ? pose.back : 0), 7.6, pose.back > 0 ? -2.8 : 0],
            [22 + (pose.front < 0 ? pose.front : 0), 7.6, pose.front > 0 ? -2.8 : 0],
          ];
    for (const [x, width, lift] of legs) {
      const height = footY - 7 + lift - top;
      g.fillStyle(uniform, 1);
      g.fillRoundedRect(x - 0.4, top, width + 0.8, height, 3);
      g.fillStyle(uniformLight, 0.25);
      g.fillRect(x + 1.3, top + 2, 1.4, Math.max(2, height - 9));
      g.lineStyle(1.6, uniformOutline, 0.85);
      g.strokeRoundedRect(x - 0.4, top, width + 0.8, height, 3);
    }
  }

  // --- Torso -------------------------------------------------------------
  const torsoX = direction === 'side' ? 20 : 18.5;
  const torsoW = direction === 'side' ? 24 : 27;
  g.fillStyle(shirt, 1);
  g.fillRoundedRect(torsoX, shoulderY - 4, torsoW, waistY - shoulderY + 5, 8);
  // Volumen: luz a la izquierda, sombra en el borde derecho.
  g.fillStyle(shirtLight, 0.3);
  g.fillRoundedRect(torsoX + 2, shoulderY - 2.4, torsoW * 0.38, waistY - shoulderY, 6);
  g.fillStyle(shirtOutline, 0.16);
  g.fillRoundedRect(torsoX + torsoW - 5.5, shoulderY - 1.5, 4, waistY - shoulderY, 4);
  g.lineStyle(1.8, shirtOutline, 0.9);
  g.strokeRoundedRect(torsoX, shoulderY - 4, torsoW, waistY - shoulderY + 5, 8);

  // Cuello de la camisa y pliegue central.
  if (direction === 'up') {
    g.fillStyle(trim, 1);
    g.fillRoundedRect(26, shoulderY - 5.4, 12, 4.4, 2.2);
    g.lineStyle(1.4, trimOutline, 0.8);
    g.strokeRoundedRect(26, shoulderY - 5.4, 12, 4.4, 2.2);
  } else if (direction === 'side') {
    g.fillStyle(trim, 1);
    g.fillTriangle(32, shoulderY - 5, 40, shoulderY - 5, 37, shoulderY + 2.5);
    g.lineStyle(1.3, trimOutline, 0.75);
    g.strokeTriangle(32, shoulderY - 5, 40, shoulderY - 5, 37, shoulderY + 2.5);
  } else {
    g.fillStyle(trim, 1);
    g.fillTriangle(24.5, shoulderY - 5, 32, shoulderY - 2.2, 28, shoulderY + 3);
    g.fillTriangle(39.5, shoulderY - 5, 32, shoulderY - 2.2, 36, shoulderY + 3);
    g.lineStyle(1.4, trimOutline, 0.7);
    g.strokeTriangle(24.5, shoulderY - 5, 32, shoulderY - 2.2, 28, shoulderY + 3);
    g.strokeTriangle(39.5, shoulderY - 5, 32, shoulderY - 2.2, 36, shoulderY + 3);
  }

  if (!dress && direction !== 'up') {
    const buttonX = direction === 'side' ? 36.5 : 32;
    g.fillStyle(shirtOutline, 0.5);
    g.fillCircle(buttonX, shoulderY + 6, 1.1);
    g.fillCircle(buttonX, shoulderY + 12, 1.1);
    g.fillCircle(buttonX, shoulderY + 18, 1.1);
  }

  // --- Brazos ------------------------------------------------------------
  const armY = shoulderY - 2.5;
  const armLen = adult ? 21 : 19;
  if (direction === 'side') {
    g.fillStyle(shirt, 1);
    g.fillRoundedRect(leftArmX - 3 + swing, armY, 6.4, 9, 3);
    g.lineStyle(1.5, shirtOutline, 0.85);
    g.strokeRoundedRect(leftArmX - 3 + swing, armY, 6.4, 9, 3);
    g.fillStyle(skin, 1);
    g.fillRoundedRect(leftArmX - 2.6 + swing, armY + 8, 5.6, armLen - 8, 2.8);
    g.lineStyle(1.4, skinDark, 0.55);
    g.strokeRoundedRect(leftArmX - 2.6 + swing, armY + 8, 5.6, armLen - 8, 2.8);
    g.fillStyle(skinLight, 0.5);
    g.fillCircle(leftArmX + swing, armY + armLen + 0.5, 3.1);
    g.lineStyle(1.3, skinDark, 0.5);
    g.strokeCircle(leftArmX + swing, armY + armLen + 0.5, 3.1);
  } else {
    const armA = -2 + swing;
    const armB = 2 - swing;
    for (const [x, offset] of [
      [leftArmX, armA],
      [rightArmX, armB],
    ] as const) {
      g.fillStyle(shirt, 1);
      g.fillRoundedRect(x, armY, 6.4, 9.4, 3.1);
      g.lineStyle(1.5, shirtOutline, 0.85);
      g.strokeRoundedRect(x, armY, 6.4, 9.4, 3.1);
      g.fillStyle(skin, 1);
      g.fillRoundedRect(x + 0.3 + offset * 0.25, armY + 8.4, 5.8, armLen - 8, 2.9);
      g.lineStyle(1.4, skinDark, 0.55);
      g.strokeRoundedRect(x + 0.3 + offset * 0.25, armY + 8.4, 5.8, armLen - 8, 2.9);
      g.fillStyle(skinLight, 0.55);
      g.fillCircle(x + 3.2 + offset * 0.4, armY + armLen + 0.8, 3.2);
      g.lineStyle(1.3, skinDark, 0.5);
      g.strokeCircle(x + 3.2 + offset * 0.4, armY + armLen + 0.8, 3.2);
    }
  }

  // --- Falda o vestido ---------------------------------------------------
  if (skirt || dress) {
    const skirtTop = waistY - 4;
    const hemY = 70 + bob;
    const sway = direction === 'side' ? swing * 0.7 : (frame % 2 === 0 ? 0.8 : -0.8);
    const leftX = direction === 'side' ? 18 : 15.5;
    const rightX = direction === 'side' ? 46 : 48.5;
    const hem = [
      new Phaser.Math.Vector2(direction === 'side' ? 22 : 19, skirtTop),
      new Phaser.Math.Vector2(direction === 'side' ? 42 : 45, skirtTop),
      new Phaser.Math.Vector2(rightX + sway, hemY),
      new Phaser.Math.Vector2(leftX + sway, hemY),
    ];
    const skirtFill = dress ? shirt : uniform;
    const skirtOutline = dress ? shirtOutline : uniformOutline;
    g.fillStyle(skirtFill, 1);
    g.fillPoints(hem, true);
    g.fillStyle(lighten(skirtFill, 1.18), 0.3);
    g.fillTriangle(
      direction === 'side' ? 24 : 21,
      skirtTop + 1,
      direction === 'side' ? 30 : 26,
      skirtTop + 1,
      direction === 'side' ? 27 : 23,
      hemY - 1,
    );
    g.lineStyle(1.9, skirtOutline, 0.9);
    g.strokePoints(hem, true);

    // Dobladillo del uniforme y pliegues.
    if (!dress) {
      g.fillStyle(uniformDarkBand(uniform), 0.9);
      g.fillRect(leftX + sway + 1, hemY - 4, rightX - leftX - 2, 3.2);
    }
    if (direction !== 'side') {
      g.fillStyle(COLOR_HEX.white, dress ? 0.22 : 0.16);
      g.fillRect(25 + sway * 0.5, skirtTop + 4, 1.6, hemY - skirtTop - 7);
      g.fillRect(37 + sway * 0.5, skirtTop + 4, 1.6, hemY - skirtTop - 7);
    } else {
      g.fillStyle(COLOR_HEX.white, dress ? 0.2 : 0.14);
      g.fillRect(28 + sway * 0.5, skirtTop + 4, 1.6, hemY - skirtTop - 7);
    }
  }

  // --- Cabeza ------------------------------------------------------------
  const earY = headY + 1;
  g.fillStyle(skinDark, 0.9);
  g.fillCircle(17.6, earY, 3.2);
  g.fillCircle(46.4, earY, 3.2);
  g.fillStyle(skin, 1);
  g.fillCircle(17.6, earY, 2.6);
  g.fillCircle(46.4, earY, 2.6);

  g.fillStyle(skin, 1);
  g.fillCircle(32, headY, headR);
  // Sombra suave en el borde inferior derecho y brillo arriba.
  g.fillStyle(skinDark, 0.14);
  g.beginPath();
  g.arc(32, headY, headR, -0.1 * Math.PI, 0.62 * Math.PI);
  g.lineTo(32, headY);
  g.closePath();
  g.fillPath();
  g.fillStyle(skinLight, 0.35);
  g.fillEllipse(27.5, headY - 6.5, 10, 5);
  g.lineStyle(1.8, skinDark, 0.85);
  g.strokeCircle(32, headY, headR);

  // Cuello.
  g.fillStyle(skin, 1);
  g.fillRoundedRect(28.6, headY + headR - 3.8, 6.8, 7.4, 3);
  g.fillStyle(skinDark, 0.18);
  g.fillRect(28.6, headY + headR - 0.6, 6.8, 2.4);

  // --- Pelo --------------------------------------------------------------
  if (direction === 'up') {
    g.fillStyle(hair, 1);
    g.fillCircle(32, headY - 1, headR + 1.2);
    g.fillStyle(hairLight, 0.28);
    g.beginPath();
    g.arc(32, headY - 1, headR + 0.2, -0.8 * Math.PI, -0.2 * Math.PI);
    g.strokePath();
    g.lineStyle(1.4, hairDark, 0.5);
    g.beginPath();
    g.arc(32, headY - 1, headR - 1, 0.1 * Math.PI, 0.9 * Math.PI);
    g.strokePath();
    g.lineStyle(1.8, hairDark, 0.9);
    g.strokeCircle(32, headY - 1, headR + 1.2);
    if (look.customization.hairStyle === 'dos-coletas') {
      g.fillStyle(hairDark, 1);
      g.fillCircle(13, headY + 6.4, 7);
      g.fillCircle(51, headY + 6.4, 7);
      g.fillStyle(hair, 1);
      g.fillCircle(13, headY + 6, 6);
      g.fillCircle(51, headY + 6, 6);
    } else if (look.customization.hairStyle === 'rizos') {
      g.fillStyle(hair, 1);
      for (const [cx, cy, radius] of [
        [13, headY - 3, 6.4],
        [51, headY - 3, 6.4],
        [20, headY - 12, 6.2],
        [44, headY - 12, 6.2],
        [32, headY - 16, 6.6],
      ]) {
        g.fillCircle(cx, cy, radius);
      }
    }
  } else {
    // Melena base.
    g.fillStyle(hair, 1);
    g.fillEllipse(32, headY - 8.4, headR * 2.18, headR * 1.2);
    g.lineStyle(1.8, hairDark, 0.9);
    g.strokeEllipse(32, headY - 8.4, headR * 2.18, headR * 1.2);
    g.fillStyle(hairLight, 0.3);
    g.fillEllipse(26.5, headY - 12.4, 11, 3.6);

    if (look.customization.hairStyle === 'corto') {
      g.fillStyle(hair, 1);
      g.fillRoundedRect(17.4, headY - 7, 5, 13.5, 2.4);
      g.fillRoundedRect(41.6, headY - 7, 5, 13.5, 2.4);
      g.lineStyle(1.7, hairDark, 0.85);
      g.strokeRoundedRect(17.4, headY - 7, 5, 13.5, 2.4);
      g.strokeRoundedRect(41.6, headY - 7, 5, 13.5, 2.4);
      g.fillStyle(hairDark, 0.35);
      g.fillRect(19.2, headY - 5, 1.8, 9);
      g.fillRect(43.4, headY - 5, 1.8, 9);
    } else if (look.customization.hairStyle === 'fleco') {
      // Flequillo ondulado que baja hasta las cejas.
      g.fillStyle(hair, 1);
      g.fillRoundedRect(18.4, headY - 13, 27.2, 12, 5);
      g.fillCircle(21, headY - 2.6, 3.4);
      g.fillCircle(28, headY - 1.6, 3.8);
      g.fillCircle(35.6, headY - 1.8, 3.8);
      g.fillCircle(42.6, headY - 3, 3.2);
      g.lineStyle(1.7, hairDark, 0.85);
      g.strokeRoundedRect(18.4, headY - 13, 27.2, 12, 5);
      g.fillStyle(hairDark, 0.28);
      g.fillRect(25, headY - 6.5, 14, 1.8);
    } else if (look.customization.hairStyle === 'coleta') {
      // Coleta alta detrás con liga y moño.
      g.fillStyle(hairDark, 1);
      g.fillCircle(48.4, headY - 3.6, 7.4);
      g.fillStyle(hair, 1);
      g.fillCircle(48, headY - 4.2, 6.2);
      g.fillStyle(hairLight, 0.3);
      g.fillCircle(46.6, headY - 6, 2.4);
      g.fillStyle(hair, 1);
      g.fillEllipse(32, headY - 7.2, headR * 2.06, headR * 1.02);
      g.lineStyle(1.6, hairDark, 0.8);
      g.strokeEllipse(32, headY - 7.2, headR * 2.06, headR * 1.02);
      if (look.customization.accessory !== 'mono') {
        g.fillStyle(bow, 1);
        g.fillCircle(43.4, headY - 9, 2.6);
        g.fillStyle(bowKnot, 1);
        g.fillCircle(43.4, headY - 9, 1.1);
      }
    } else if (look.customization.hairStyle === 'dos-coletas') {
      // Dos coletas bajas con moños a los lados.
      g.fillStyle(hairDark, 1);
      g.fillCircle(13, headY + 6.4, 7);
      g.fillCircle(51, headY + 6.4, 7);
      g.fillStyle(hair, 1);
      g.fillCircle(13, headY + 6, 6);
      g.fillCircle(51, headY + 6, 6);
      g.fillStyle(hairLight, 0.3);
      g.fillCircle(11.6, headY + 4, 2.2);
      g.fillCircle(49.6, headY + 4, 2.2);
      g.fillStyle(hair, 1);
      g.fillEllipse(32, headY - 7.6, headR * 2.1, headR * 1.08);
      g.lineStyle(1.6, hairDark, 0.8);
      g.strokeEllipse(32, headY - 7.6, headR * 2.1, headR * 1.08);
      if (look.customization.accessory !== 'mono') {
        g.fillStyle(bow, 1);
        g.fillCircle(15.4, headY + 4.6, 2.4);
        g.fillCircle(48.6, headY + 4.6, 2.4);
        g.fillStyle(bowKnot, 1);
        g.fillCircle(15.4, headY + 4.6, 1);
        g.fillCircle(48.6, headY + 4.6, 1);
      }
    } else if (look.customization.hairStyle === 'rizos') {
      // Rizos: nube de círculos alrededor de la cabeza.
      g.fillStyle(hair, 1);
      const curls: Array<[number, number, number]> = [
        [11.5, headY - 9, 6.4],
        [18, headY - 16.5, 6.2],
        [27, headY - 19.5, 6.4],
        [37, headY - 19.5, 6.4],
        [46, headY - 16.5, 6.2],
        [52.5, headY - 9, 6.4],
        [11, headY, 5.4],
        [53, headY, 5.4],
      ];
      for (const [cx, cy, radius] of curls) g.fillCircle(cx, cy, radius);
      g.lineStyle(1.7, hairDark, 0.85);
      for (const [cx, cy, radius] of curls) g.strokeCircle(cx, cy, radius);
      g.fillStyle(hairDark, 0.32);
      for (const [cx, cy] of [[20, headY - 12.5], [32, headY - 15.5], [44, headY - 12.5]]) {
        g.fillCircle(cx, cy, 2);
      }
      g.fillStyle(hairLight, 0.28);
      g.fillCircle(24.5, headY - 17, 2.4);
      g.fillCircle(40, headY - 17.2, 2.2);
    } else {
      // Trenzas a los lados con ligas.
      g.fillStyle(hair, 1);
      g.fillRoundedRect(11.6, headY - 5, 8.2, 30, 4);
      g.fillRoundedRect(44.2, headY - 5, 8.2, 30, 4);
      g.fillStyle(hairDark, 0.4);
      for (const braidX of [12.6, 45.2]) {
        g.fillRect(braidX, headY + 3, 6.2, 1.9);
        g.fillRect(braidX, headY + 10, 6.2, 1.9);
        g.fillRect(braidX, headY + 17, 6.2, 1.9);
      }
      g.lineStyle(1.7, hairDark, 0.85);
      g.strokeRoundedRect(11.6, headY - 5, 8.2, 30, 4);
      g.strokeRoundedRect(44.2, headY - 5, 8.2, 30, 4);
      g.fillStyle(bow, 1);
      g.fillCircle(15.7, headY + 24.5, 3.1);
      g.fillCircle(48.3, headY + 24.5, 3.1);
      g.fillStyle(bowKnot, 1);
      g.fillCircle(15.7, headY + 24.5, 1.2);
      g.fillCircle(48.3, headY + 24.5, 1.2);
    }

    // Rayita y mechón suelto al frente.
    g.fillStyle(hairDark, 0.4);
    g.fillRect(31, headY - 15, 2.2, 7);
    g.fillStyle(hair, 1);
    g.fillCircle(23.4, headY - 7.4, 2.6);
  }

  // --- Cara --------------------------------------------------------------
  if (direction === 'down') {
    // Cejas.
    g.lineStyle(1.5, hairDark, 0.85);
    g.beginPath();
    g.arc(26.4, headY - 1.6, 4, 1.15 * Math.PI, 1.85 * Math.PI);
    g.strokePath();
    g.beginPath();
    g.arc(37.6, headY - 1.6, 4, 1.15 * Math.PI, 1.85 * Math.PI);
    g.strokePath();

    for (const eyeX of [26.4, 37.6]) {
      g.fillStyle(0xfffdf8, 1);
      g.fillEllipse(eyeX, headY + 1.8, 5.6, 6.2);
      g.fillStyle(eye, 1);
      g.fillCircle(eyeX + 0.35, headY + 1.9, 2.35);
      g.fillStyle(0x0f141a, 1);
      g.fillCircle(eyeX + 0.35, headY + 1.9, 1.05);
      g.fillStyle(COLOR_HEX.white, 0.95);
      g.fillCircle(eyeX + 1.2, headY + 0.9, 0.85);
      g.lineStyle(1.1, 0x3d2b22, 0.35);
      g.beginPath();
      g.arc(eyeX, headY + 1.8, 2.8, 1.15 * Math.PI, 1.85 * Math.PI);
      g.strokePath();
    }

    g.fillStyle(skinDark, 0.4);
    g.fillEllipse(32, headY + 5.4, 1.8, 1.2);
    g.lineStyle(1.7, 0x7a4636, 1);
    g.beginPath();
    g.arc(32, headY + 7.4, 4.2, 0.2 * Math.PI, 0.8 * Math.PI);
    g.strokePath();
    g.fillStyle(blush, 0.32);
    g.fillCircle(22.2, headY + 5.6, 2.6);
    g.fillCircle(41.8, headY + 5.6, 2.6);
  } else if (direction === 'side') {
    g.lineStyle(1.5, hairDark, 0.85);
    g.beginPath();
    g.arc(38.4, headY - 1.6, 4, 1.2 * Math.PI, 1.8 * Math.PI);
    g.strokePath();
    g.fillStyle(0xfffdf8, 1);
    g.fillEllipse(38.2, headY + 1.8, 5.4, 6.2);
    g.fillStyle(eye, 1);
    g.fillCircle(38.8, headY + 1.9, 2.3);
    g.fillStyle(0x0f141a, 1);
    g.fillCircle(38.8, headY + 1.9, 1);
    g.fillStyle(COLOR_HEX.white, 0.95);
    g.fillCircle(39.5, headY + 0.9, 0.8);
    g.fillStyle(skin, 1);
    g.fillCircle(46.2, headY + 4.2, 2.4);
    g.fillStyle(skinDark, 0.35);
    g.fillCircle(46.6, headY + 4.4, 1.1);
    g.lineStyle(1.5, 0x7a4636, 1);
    g.beginPath();
    g.arc(39.4, headY + 7.2, 3.4, 0.2 * Math.PI, 0.72 * Math.PI);
    g.strokePath();
    g.fillStyle(blush, 0.3);
    g.fillCircle(33.2, headY + 6.2, 2.4);
  }

  // --- Accesorios --------------------------------------------------------
  const accessory = look.customization.accessory;
  if (accessory === 'gorra') {
    g.fillStyle(COLOR_HEX.gold, 1);
    g.fillEllipse(32, headY - 11.4, headR * 2.16, 14);
    g.fillStyle(lighten(COLOR_HEX.gold, 1.15), 0.55);
    g.fillEllipse(27.5, headY - 14, 9, 3.4);
    g.fillStyle(0xd9a52f, 1);
    g.fillEllipse(32, headY - 7.6, headR * 2.12, 6.4);
    g.lineStyle(1.6, 0xa87a1f, 0.8);
    g.strokeEllipse(32, headY - 11.4, headR * 2.16, 14);
    if (direction !== 'up') {
      g.fillStyle(0xc18f22, 1);
      g.fillEllipse(37.5, headY - 6.2, 18, 4.6);
      g.lineStyle(1.4, 0xa87a1f, 0.8);
      g.strokeEllipse(37.5, headY - 6.2, 18, 4.6);
    }
    g.fillStyle(0xfff2c8, 1);
    g.fillCircle(32, headY - 15.6, 2.4);
  } else if (accessory === 'lentes') {
    g.lineStyle(1.5, 0x2b3a4a, 1);
    if (direction === 'up') {
      g.beginPath();
      g.arc(27, headY - 3, 4.2, 0.1 * Math.PI, 0.9 * Math.PI);
      g.strokePath();
      g.beginPath();
      g.arc(37, headY - 3, 4.2, 0.1 * Math.PI, 0.9 * Math.PI);
      g.strokePath();
    } else if (direction === 'side') {
      g.fillStyle(0xffffff, 0.16);
      g.fillCircle(38.2, headY + 1.8, 4.5);
      g.strokeCircle(38.2, headY + 1.8, 4.5);
      g.lineBetween(33.7, headY + 1.4, 18.4, headY + 1);
    } else {
      g.fillStyle(0xffffff, 0.16);
      g.fillCircle(26.4, headY + 1.8, 4.5);
      g.fillCircle(37.6, headY + 1.8, 4.5);
      g.strokeCircle(26.4, headY + 1.8, 4.5);
      g.strokeCircle(37.6, headY + 1.8, 4.5);
      g.lineBetween(31.6, headY + 1.6, 32.4, headY + 1.6);
      g.lineBetween(21.9, headY + 1.4, 17.8, headY + 0.8);
      g.lineBetween(42.1, headY + 1.4, 46.2, headY + 0.8);
    }
    g.fillStyle(COLOR_HEX.white, 0.55);
    g.fillCircle(direction === 'side' ? 36.6 : 24.9, headY + 0.5, 1.1);
  } else if (accessory === 'mono') {
    const bowX = direction === 'side' ? 44 : 42.4;
    const bowY = headY - 11.4;
    g.fillStyle(bow, 1);
    g.fillTriangle(bowX, bowY, bowX + 7.4, bowY - 4.4, bowX + 7.4, bowY + 4.4);
    g.fillTriangle(bowX, bowY, bowX - 6.8, bowY - 4.4, bowX - 6.8, bowY + 4.4);
    g.fillStyle(bowKnot, 1);
    g.fillCircle(bowX, bowY, 2.6);
    g.fillStyle(COLOR_HEX.white, 0.35);
    g.fillCircle(bowX + 3.2, bowY - 1.4, 1.1);
  } else if (accessory === 'corona') {
    g.fillStyle(COLOR_HEX.yellow, 1);
    g.fillTriangle(23, headY - 13, 27, headY - 23, 31, headY - 13);
    g.fillTriangle(30, headY - 13, 34, headY - 24, 38, headY - 13);
    g.fillTriangle(37, headY - 13, 41, headY - 23, 45, headY - 13);
    g.fillRect(23, headY - 13, 22, 4);
    g.fillStyle(COLOR_HEX.yellowSoft, 1);
    g.fillCircle(27, headY - 12, 1.6);
    g.fillCircle(34, headY - 12.4, 1.6);
    g.fillCircle(41, headY - 12, 1.6);
    g.lineStyle(1.4, 0xb88a1e, 0.8);
    g.strokeRect(23, headY - 13, 22, 4);
  }

  // Se rasteriza al doble de resolución para que los bordes y las curvas se
  // vean suaves al ampliar el personaje; en el mundo se muestra a escala 0.5.
  g.setScale(2);
  g.generateTexture(textureKey, 128, 176);
  g.destroy();
}

/** Banda más oscura para el dobladillo del uniforme. */
function uniformDarkBand(color: number): number {
  return darken(color, 0.72);
}

export function ensureCharacterTextures(
  scene: Phaser.Scene,
  look: CharacterLook,
  characterId?: CharacterId,
): CharacterTextureSet {
  const officialId = characterId ? PIXELAB_PLAYER[characterId] : null;
  const official = officialId && sameLook(look, PIXELAB_LOOKS[officialId]) ? sheetSet(scene, officialId) : null;
  const preset = official ?? pixelabSet(scene, look);
  if (preset) {
    ensureAnimations(scene, preset);
    return preset;
  }

  const key = `char-${hashLook(look)}`;
  const cached = textureCache.get(key);
  if (cached && scene.textures.exists(cached.down[0])) {
    ensureAnimations(scene, cached);
    return cached;
  }

  const directions: Direction[] = ['down', 'up', 'side'];
  const frames: Frame[] = [0, 1, 2, 3];
  for (const direction of directions) {
    for (const frame of frames) {
      drawCharacter(scene, `${key}-${direction}-${frame}`, look, direction, frame);
    }
  }

  const set: CharacterTextureSet = {
    key,
    down: [`${key}-down-0`, `${key}-down-1`, `${key}-down-2`, `${key}-down-3`],
    up: [`${key}-up-0`, `${key}-up-1`, `${key}-up-2`, `${key}-up-3`],
    side: [`${key}-side-0`, `${key}-side-1`, `${key}-side-2`, `${key}-side-3`],
  };
  textureCache.set(key, set);
  ensureAnimations(scene, set);
  return set;
}

function ensureAnimations(scene: Phaser.Scene, set: CharacterTextureSet): void {
  const definitions: Array<{ name: string; frames: string[] }> = [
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
        frameRate: 9,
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
 * sprite frontal (128x176) y los amplía a un lienzo redondeado de 192 px.
 */
export function portraitTexture(scene: Phaser.Scene, set: CharacterTextureSet): string {
  const key = `${set.key}-portrait`;
  if (scene.textures.exists(key)) return key;
  const source = scene.textures.get(set.down[0]).getSourceImage();
  if (!(source instanceof HTMLCanvasElement) && !(source instanceof HTMLImageElement)) {
    return set.down[0];
  }
  const canvasTexture = scene.textures.createCanvas(key, 192, 192);
  const ctx = canvasTexture?.getContext();
  if (!canvasTexture || !ctx) return set.down[0];
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, 192, 192, 40);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 8, 0, 112, 112, 0, 0, 192, 192);
  ctx.restore();
  canvasTexture.refresh();
  return key;
}
