import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages: https://<felhasználó>.github.io/<repó>/ – más repónévnél ezt kell átírni.
const base = '/jogsigyakorlo/';

const CSP = [
  "script-src 'self'", "connect-src 'self' https://api.github.com", "img-src 'self' data: blob:",
  // A blob: címen megnyitott PDF örökli ezt a szabályt, ezért kell az object-src-be is.
  "object-src 'self' blob:", "base-uri 'none'", "form-action 'none'",
].join('; ');

export default defineConfig({
  base,
  plugins: [
    react(),
    {
      // Csak a GitHub API-val beszélhet az oldal, így a beírt token máshová nem kerülhet.
      name: 'csp',
      apply: 'build',
      transformIndexHtml: () => [{ tag: 'meta', injectTo: 'head-prepend', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP } }],
    },
    VitePWA({
      // "prompt": az új verzió nem tölti újra magától az oldalt kvíz közben.
      registerType: 'prompt',
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'], cleanupOutdatedCaches: true },
      manifest: {
        name: 'Jogsigyakorló – KRESZ B kategória',
        short_name: 'Jogsigyakorló',
        description: 'Saját KRESZ-gyakorló, internet nélkül is.',
        lang: 'hu',
        display: 'standalone',
        start_url: base,
        scope: base,
        background_color: '#f4f6f8',
        theme_color: '#1f5fa8',
        icons: [
          { src: 'ikon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'ikon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'ikon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['tests/**/*.test.ts'] },
});
