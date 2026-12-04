import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

const alias = {
  '@core': fileURLToPath(new URL('./packages/core/src/index.ts', import.meta.url)),
  '@web': fileURLToPath(new URL('./apps/web/src', import.meta.url)),
};

export default defineConfig({
  test: {
    projects: [
      {
        resolve: { alias },
        test: { name: 'core', environment: 'node', include: ['packages/core/src/**/*.test.ts'] },
      },
      {
        resolve: { alias },
        // Node environment on purpose: platform tests mock exactly the browser APIs they use.
        test: { name: 'web', environment: 'node', include: ['apps/web/src/**/*.test.ts'] },
      },
    ],
  },
});
