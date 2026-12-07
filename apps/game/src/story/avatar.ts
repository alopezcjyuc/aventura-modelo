import type Phaser from 'phaser';
import type { CharacterId, Customization } from '@aventura/shared-types';
import type { CharacterLook } from '@aventura/game-data';
import { ensureCharacterTextures } from '../game/art/characters';

const cache = new Map<string, string>();

export function lookFor(characterId: CharacterId, customization: Customization): CharacterLook {
  return { customization, outfit: 'uniform', adult: false };
}

/**
 * Convierte el sprite determinista del personaje en una imagen para el lector
 * de cuentos, que vive en HTML fuera del canvas.
 */
export function characterDataUrl(
  scene: Phaser.Scene,
  look: CharacterLook,
  width = 288,
): string {
  const key = `${JSON.stringify(look)}@${width}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const set = ensureCharacterTextures(scene, look);
  const source = scene.textures.get(set.down[0]).getSourceImage();
  if (typeof document === 'undefined') return '';
  const height = Math.round((width * 176) / 128);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source as CanvasImageSource, 0, 0, width, height);
  const url = canvas.toDataURL('image/png');
  cache.set(key, url);
  return url;
}
