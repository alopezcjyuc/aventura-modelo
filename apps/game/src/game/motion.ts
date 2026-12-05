import { COLOR_HEX, MOTION } from '@aventura/design-tokens';
import type { Settings } from '@aventura/shared-types';

let appReducedMotion = false;

/** Color marino de las transiciones, derivado del token `navy`. */
export const FADE = {
  r: (COLOR_HEX.navy >> 16) & 0xff,
  g: (COLOR_HEX.navy >> 8) & 0xff,
  b: COLOR_HEX.navy & 0xff,
};

/** Lee el ajuste del panel de adultos al iniciar el juego. */
export function configureMotion(settings: Settings): void {
  appReducedMotion = settings.reducedMotion;
}

/** Movimiento reducido por ajuste de la app o por preferencia del sistema. */
export function prefersReducedMotion(): boolean {
  if (appReducedMotion) return true;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  }
  return false;
}

export function shouldAnimate(): boolean {
  return !prefersReducedMotion();
}

/** Duración de una animación: cero cuando el usuario pidió menos movimiento. */
export function motionDuration(milliseconds: number): number {
  return shouldAnimate() ? milliseconds : MOTION.duration.instant;
}
