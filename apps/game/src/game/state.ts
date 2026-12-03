import type { PlayerProfile } from '@aventura/shared-types';
import { MAPS } from '@aventura/game-data';
import type { ZoneId } from '@aventura/game-data';

export interface WorldPosition {
  zone: ZoneId;
  spawn: { x: number; y: number };
}

interface AppState {
  profile: PlayerProfile | null;
  position: WorldPosition;
}

export const appState: AppState = {
  profile: null,
  position: { zone: 'exterior', spawn: { ...MAPS.exterior.spawn } },
};

export function setCurrentProfile(profile: PlayerProfile | null): void {
  appState.profile = profile;
}

export function requireProfile(): PlayerProfile {
  if (!appState.profile) throw new Error('No hay un perfil activo.');
  return appState.profile;
}

function storageKey(profileId: string): string {
  return `aventura-modelo-pos-${profileId}`;
}

export function savePosition(profileId: string, position: WorldPosition): void {
  appState.position = position;
  try {
    localStorage.setItem(storageKey(profileId), JSON.stringify(position));
  } catch {
    // Sin almacenamiento auxiliar: la partida sigue funcionando.
  }
}

export function loadPosition(profileId: string): WorldPosition {
  try {
    const raw = localStorage.getItem(storageKey(profileId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WorldPosition>;
      if (parsed.zone && MAPS[parsed.zone]) {
        return {
          zone: parsed.zone,
          spawn: parsed.spawn ?? { ...MAPS[parsed.zone].spawn },
        };
      }
    }
  } catch {
    // Posición inválida: usamos la entrada principal.
  }
  return { zone: 'exterior', spawn: { ...MAPS.exterior.spawn } };
}
