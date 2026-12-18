import type { UiIconId } from '@aventura/shared-types';
import type { ZoneId } from './maps';

/**
 * Objetos ocultos de PT-06 «El escondite». Se reparten por varias zonas de la
 * escuela para invitar a explorar el mundo; cada uno se descubre al acercarse
 * mientras la búsqueda está activa.
 */
export interface HiddenObject {
  id: string;
  /** Nombre con artículo para los avisos («la pelota»). */
  name: string;
  /** Texto del aviso de interacción. */
  label: string;
  icon: UiIconId;
  zone: ZoneId;
  x: number;
  y: number;
}

export const HIDDEN_OBJECTS: HiddenObject[] = [
  {
    id: 'escondite-pelota',
    name: 'la pelota',
    label: 'Encontrar la pelota',
    icon: 'ball',
    zone: 'patio',
    x: 16.4,
    y: 9.4,
  },
  {
    id: 'escondite-osito',
    name: 'el osito',
    label: 'Encontrar el osito',
    icon: 'toy',
    zone: 'exterior',
    x: 9.4,
    y: 9.2,
  },
  {
    id: 'escondite-brotes',
    name: 'los brotes',
    label: 'Encontrar los brotes',
    icon: 'sprout',
    zone: 'huerto',
    x: 15.5,
    y: 5.5,
  },
  {
    id: 'escondite-pincel',
    name: 'el pincel',
    label: 'Encontrar el pincel',
    icon: 'palette',
    zone: 'artes',
    x: 16.0,
    y: 9.6,
  },
  {
    id: 'escondite-libro',
    name: 'el libro',
    label: 'Encontrar el libro',
    icon: 'book',
    zone: 'salon1',
    x: 7.6,
    y: 10.2,
  },
  {
    id: 'escondite-estrella',
    name: 'la estrella',
    label: 'Encontrar la estrella',
    icon: 'star',
    zone: 'salon-ingles',
    x: 6.6,
    y: 9.4,
  },
];

export const HIDDEN_OBJECT_BY_ID: Record<string, HiddenObject> = Object.fromEntries(
  HIDDEN_OBJECTS.map((object) => [object.id, object]),
);
