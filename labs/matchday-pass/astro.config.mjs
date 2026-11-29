import { defineConfig } from 'astro/config';

export default defineConfig({
  base: '/labs/matchday-pass',
  output: 'static',
  trailingSlash: 'always',
  build: { inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
  vite: { cacheDir: '.astro/vite-cache' },
});
