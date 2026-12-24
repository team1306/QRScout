import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// https://vitejs.dev/config/
export default defineConfig({
  base: process.env.BASE_PATH || '/QRScout/',
  plugins: [
    react(),
    VitePWA({
      // Never swap versions under a scout mid-match: the new version waits
      // until they accept it (see src/pwa/PwaStatus.tsx) or close the app.
      registerType: 'prompt',
      injectRegister: false,
      manifest: false,
      workbox: {
        // Everything the app needs must be listed here to work offline.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json,ttf,woff,woff2}'],
        // The config editor chunk is larger than the 2 MiB default.
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        clientsClaim: true,
        runtimeCaching: [
          {
            // Images that a config links to from other sites.
            urlPattern: ({ request, sameOrigin }) =>
              !sameOrigin && request.destination === 'image',
            handler: 'CacheFirst',
            options: {
              cacheName: 'config-images',
              expiration: { maxEntries: 30, purgeOnQuotaError: true },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        // Configs can name any Lucide icon. One chunk instead of 1,500 files
        // keeps the first offline install fast and unlikely to fail.
        manualChunks(id) {
          if (id.includes('node_modules/lucide-react/')) return 'icons';
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  assetsInclude: ['assets/**/*'],
});
