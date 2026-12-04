import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

// HTTPS in dev only when asked (ASTROLABE_HTTPS=1): phones on the LAN need a
// secure context for geolocation, but the e2e tests run on plain localhost.
const useHttps = process.env['ASTROLABE_HTTPS'] === '1';

export default defineConfig({
  plugins: [svelte(), tailwindcss(), ...(useHttps ? [basicSsl()] : [])],
  resolve: {
    alias: {
      '@core': fileURLToPath(new URL('../../packages/core/src/index.ts', import.meta.url)),
      '@web': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    // CLAUDE.md: never publish source maps.
    sourcemap: false,
    target: 'es2022',
    // Our budget is gzipped (≤ 300 KB, CLAUDE.md); Three.js alone is ~600 KB raw.
    chunkSizeWarningLimit: 800,
  },
});
