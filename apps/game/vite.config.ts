import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';

const r = (path: string) => fileURLToPath(new URL(path, import.meta.url));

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
    },
  },
});
