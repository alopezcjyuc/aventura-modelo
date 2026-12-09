import { readdirSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';

const r = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// El paquete de assets se pide con `?v=<n>` y lo cachea el service worker en
// tiempo de ejecución; precargarlo aquí duplicaría 6 MB y la consulta no coincidiría.
const RUNTIME_ONLY = new Set(['assets/manifest.json']);

function publicFiles(dir: string, prefix = ''): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    // Los packs se descargan bajo demanda; precargarlos rompería el arranque ligero.
    if (relative === 'packs' || relative.startsWith('packs/')) return [];
    if (entry.isDirectory()) return publicFiles(r(`./public/${relative}`), relative);
    return RUNTIME_ONLY.has(relative) ? [] : [relative];
  });
}

function offlinePrecacheManifest(): Plugin {
  return {
    name: 'aventura-offline-precache',
    apply: 'build',
    generateBundle(_options, bundle) {
      const files = new Set([
        'index.html',
        'parent.html',
        'manifest.webmanifest',
        'icons/icon.svg',
        'icons/icon-192.png',
        'icons/icon-512.png',
        ...publicFiles(r('./public')),
      ]);
      for (const fileName of Object.keys(bundle)) {
        if (!fileName.endsWith('.map')) files.add(fileName);
      }
      this.emitFile({
        type: 'asset',
        fileName: 'offline-manifest.json',
        source: JSON.stringify([...files], null, 2),
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [offlinePrecacheManifest()],
  server: {
    port: 5173,
    host: true,
  },
  preview: {
    port: 4173,
    host: true,
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    rollupOptions: {
      input: {
        game: r('./index.html'),
        parent: r('./parent.html'),
      },
      output: {
        // El motor y el código del juego se cargan una sola vez al inicio; no se
        // usan en el panel de adultos, así que van a un chunk aparte y se
        // descargan solo cuando el niño entra al juego.
        manualChunks(id) {
          if (id.includes('node_modules/phaser')) return 'phaser';
          if (id.includes('node_modules/zod') || id.includes('node_modules/@aventura')) return 'vendor';
          return undefined;
        },
      },
    },
  },
});
