const VERSION = 'v40';
const CORE_CACHE = `aventura-core-${VERSION}`;
const RUNTIME_CACHE = `aventura-runtime-${VERSION}`;
// El paquete de assets se pide con `?v=<n>`; se guarda bajo su ruta canónica para
// que la copia precargada sirva sin conexión aunque el sufijo cambie.
const PACK_PATH = './assets/manifest.json';
const PACK_URL = new URL(PACK_PATH, self.location.href).href;
const CORE_ASSETS = [
  './index.html',
  './parent.html',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './fonts/fredoka-latin.woff2',
  './fonts/nunito-latin.woff2',
  PACK_PATH,
];

async function precache() {
  const cache = await caches.open(CORE_CACHE);
  await Promise.all(
    CORE_ASSETS.map(async (path) => {
      try {
        // `cache: 'reload'` evita que el HTML y el shell vengan del caché HTTP del navegador.
        await cache.add(new Request(path, { cache: 'reload' }));
      } catch {
        // The manifest and icons may not exist in a partial preview build.
      }
    }),
  );

  try {
    const response = await fetch('./offline-manifest.json', { cache: 'no-store' });
    if (response.ok) {
      const files = await response.json();
      if (Array.isArray(files)) {
        await Promise.all(
          files.map(async (path) => {
            try {
              await cache.add(new Request(path, { cache: 'reload' }));
            } catch {
              // A single failed asset must not block the rest of the offline shell.
            }
          }),
        );
      }
    }
  } catch {
    // Offline manifest is optional; runtime caching still covers visited assets.
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    precache()
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith('aventura-') && key !== CORE_CACHE && key !== RUNTIME_CACHE)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

async function navigationResponse(request) {
  try {
    // Sin caché HTTP: el HTML siempre trae los nombres de archivo de la versión desplegada.
    const response = await fetch(request, { cache: 'no-store' });
    if (response.ok) {
      const cache = await caches.open(RUNTIME_CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request, { ignoreVary: true });
    if (cached) return cached;
    const url = new URL(request.url);
    const fallback = url.pathname.endsWith('parent.html') ? './parent.html' : './index.html';
    const shell = await caches.match(fallback);
    if (shell) return shell;
    return new Response('Sin conexión. Abre Aventura Modelo una vez con internet para guardarla.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}

async function assetResponse(request) {
  const cached = await caches.match(request, { ignoreVary: true });
  if (cached) return cached;
  try {
    const response = await fetch(request);
    // Solo se cachean respuestas completas: un 206 (rango) dejaría el audio a medias.
    if (response.ok && response.status === 200 && response.type === 'basic') {
      const cache = await caches.open(RUNTIME_CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response('', { status: 504 });
  }
}

async function freshAssetResponse(request) {
  try {
    const response = await fetch(request, { cache: 'no-store' });
    if (response.ok) {
      const cache = await caches.open(CORE_CACHE);
      await cache.put(PACK_URL, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(PACK_URL, { ignoreSearch: true });
    return cached ?? new Response('', { status: 504 });
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(navigationResponse(request));
    return;
  }

  if (url.pathname.endsWith('/assets/manifest.json')) {
    event.respondWith(freshAssetResponse(request));
    return;
  }

  event.respondWith(assetResponse(request));
});
