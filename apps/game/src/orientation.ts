// Orientación preferida en teléfonos: el juego se disfruta en horizontal y el
// panel de adultos se lee mejor en vertical. El manifiesto queda en `any` para
// que la PWA instalada pueda girar; `screen.orientation.lock` solo funciona en
// PWA instalada o pantalla completa, así que cualquier rechazo se ignora.

function isPhone(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const shortSide = Math.min(window.screen.width, window.screen.height);
  return touch && shortSide > 0 && shortSide <= 560;
}

interface LockableScreenOrientation extends ScreenOrientation {
  lock?: (orientation: 'landscape' | 'portrait') => Promise<void>;
}

function tryLock(target: 'landscape' | 'portrait'): void {
  if (typeof screen === 'undefined') return;
  const orientation = screen.orientation as LockableScreenOrientation | undefined;
  if (!orientation || typeof orientation.lock !== 'function') return;
  try {
    void orientation.lock(target).catch(() => undefined);
  } catch {
    // Algunos navegadores lanzan de forma síncrona fuera de pantalla completa.
  }
}

function preferOrientation(target: 'landscape' | 'portrait'): void {
  if (!isPhone()) return;
  tryLock(target);
  const retry = () => tryLock(target);
  window.addEventListener('pointerdown', retry, { once: true, passive: true });
}

export function preferGameLandscape(): void {
  preferOrientation('landscape');
}

export function preferParentPortrait(): void {
  preferOrientation('portrait');
}
