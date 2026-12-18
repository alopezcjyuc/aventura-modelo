import { HIDDEN_OBJECTS } from '@aventura/game-data';

/**
 * Estado en memoria de la búsqueda de PT-06 «El escondite». Vive fuera de la
 * escena del mundo para sobrevivir a los cambios de zona (la escena se
 * reinicia al cruzar puertas) mientras el niño sigue buscando.
 */
export interface HideSeekSession {
  profileId: string;
  active: boolean;
  collected: string[];
  startedAt: number;
}

let session: HideSeekSession | null = null;

export function getHideSeekSession(profileId: string): HideSeekSession | null {
  if (!session || session.profileId !== profileId) return null;
  return session;
}

export function startHideSeek(profileId: string): HideSeekSession {
  session = {
    profileId,
    active: true,
    collected: [],
    startedAt: Date.now(),
  };
  return session;
}

export function collectHideSeekObject(
  profileId: string,
  objectId: string,
): { session: HideSeekSession; completed: boolean } | null {
  const current = getHideSeekSession(profileId);
  if (!current || !current.active) return null;
  if (!current.collected.includes(objectId)) {
    current.collected.push(objectId);
  }
  return {
    session: current,
    completed: current.collected.length >= HIDDEN_OBJECTS.length,
  };
}

/** Cierra la búsqueda activa y devuelve la sesión para guardar su resultado. */
export function endHideSeek(profileId: string): HideSeekSession | null {
  const current = getHideSeekSession(profileId);
  if (!current) return null;
  current.active = false;
  session = null;
  return current;
}
