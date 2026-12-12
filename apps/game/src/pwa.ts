/**
 * Registra el service worker y se asegura de que una versión nueva del juego
 * reemplace a la que ya estaba abierta. El PWA instalado solo comprobaba
 * actualizaciones al arrancar desde cero, por eso podía quedarse en una versión vieja.
 */
export function registerServiceWorker(): void {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;

  window.addEventListener('load', () => {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloading = false;

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloading) return;
      reloading = true;
      window.location.reload();
    });

    navigator.serviceWorker
      .register(new URL('sw.js', document.baseURI).toString(), { updateViaCache: 'none' })
      .then((registration) => {
        const check = () => {
          registration.update().catch(() => undefined);
        };
        check();
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') check();
        });
        window.setInterval(check, 30 * 60 * 1000);
      })
      .catch((error) => console.warn('No se pudo activar el modo offline.', error));
  });
}
