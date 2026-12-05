import type { UiIconId } from '@aventura/shared-types';

/** Nombre de textura Phaser para un icono de interfaz. */
export function iconTextureKey(id: UiIconId): string {
  return `icon-${id}`;
}

/** URL del SVG para el panel de adultos (HTML). */
export function iconUrl(id: UiIconId): string {
  const base = typeof document === 'undefined' ? 'http://localhost/' : document.baseURI;
  return new URL(`icons/ui/${id}.svg`, base).toString();
}
