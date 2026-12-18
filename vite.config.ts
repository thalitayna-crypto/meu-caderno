/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

const versao = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')).version;
/** No GitHub Pages o app fica em /<repositório>/; o workflow define BASE_PATH. */
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  define: { __VERSAO__: JSON.stringify(versao) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icones/coracao-tl.svg', 'icones/apple-touch-icon.png'],
      manifest: {
        name: "Thali's Life",
        short_name: "Thali's Life",
        description: 'Organizador pessoal: finanças, faculdade, trabalho, estudos, saúde e agenda.',
        lang: 'pt-BR',
        theme_color: '#5E1428',
        background_color: '#FAF6F7',
        display: 'standalone',
        start_url: base,
        scope: base,
        icons: [
          { src: 'icones/icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icones/icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icones/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['tests/setup.ts'],
  },
});
