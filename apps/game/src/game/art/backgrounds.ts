import type { ZoneId } from '@aventura/game-data';

export interface ZoneBackground {
  key: string;
  file: string;
  /** Filas pintadas como muro que la física debe bloquear. */
  topBarrierTiles: number;
}

export const ZONE_BACKGROUNDS: Record<ZoneId, ZoneBackground> = {
  exterior: { key: 'bg-exterior', file: 'exterior.webp', topBarrierTiles: 6.31 },
  patio: { key: 'bg-patio', file: 'patio.webp', topBarrierTiles: 7.81 },
  piso1: { key: 'bg-piso1', file: 'piso1.webp', topBarrierTiles: 5.6 },
  salon1: { key: 'bg-salon1', file: 'salon1.webp', topBarrierTiles: 4.33 },
  salon2: { key: 'bg-salon2', file: 'salon2.webp', topBarrierTiles: 5.69 },
  salon3: { key: 'bg-salon3', file: 'salon3.webp', topBarrierTiles: 5.75 },
  'salon-primero': {
    key: 'bg-salon-primero',
    file: 'salon-primero.webp',
    topBarrierTiles: 5.85,
  },
  artes: { key: 'bg-artes', file: 'artes.webp', topBarrierTiles: 3.79 },
  'salon-ingles': { key: 'bg-salon-ingles', file: 'salon-ingles.webp', topBarrierTiles: 3.85 },
  huerto: { key: 'bg-huerto', file: 'huerto.webp', topBarrierTiles: 2.92 },
  cancha: { key: 'bg-cancha', file: 'cancha.webp', topBarrierTiles: 6.17 },
};
