import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const publicSource = fileURLToPath(new URL('./public/', import.meta.url));
const sourceAssets = {
  name: 'published-source-assets',
  hooks: { 'astro:build:done': async ({ dir }) => {
    // The tracked single-URL legacy sitemap is only a placeholder. The real
    // Astro endpoint owns this name. Every other public file is copied as-is.
    await cp(publicSource, fileURLToPath(dir), { recursive: true, filter: path => path !== join(publicSource, 'sitemap.xml') });
  } },
};

// The former Vite entry and lazy page imports determined CSS order. The native
// layout now links two explicit sheets in that order. Do not also collect the
// same bare imports from the old SSR modules (or hoist them ahead of the base).
const explicitCascade = {
  name: 'source-css-cascade', enforce: 'pre',
  resolveId(id, importer) {
    if (importer && /\/src\/[^/]+\.tsx$/.test(importer.replaceAll('\\','/')) && id.endsWith('.css')) return '\0source-css-owned-by-layout';
  },
  load(id) { if (id === '\0source-css-owned-by-layout') return 'export {}'; },
};

export default defineConfig({
  site: 'https://www.nasyrtech.com',
  publicDir: './.astro/no-public-placeholder',
  output: 'static', outDir: './dist/client', trailingSlash: 'always',
  server: { host: '127.0.0.1', port: 4871 }, devToolbar: { enabled: false },
  build: { format: 'directory', assets: 'assets', inlineStylesheets: 'never' },
  integrations: [react(), sourceAssets],
  vite: {
    plugins: [explicitCascade], ssr: { noExternal: ['gsap'] },
    // Astro targets esnext for scripts; the approved Vite 7 CSS used its baseline
    // browsers. Keep their actual declarations (including Safari prefixes).
    build: { cssTarget: ['chrome107','edge107','firefox104','safari16'],
      rollupOptions: { output: { assetFileNames: 'assets/[name]-[hash][extname]' } } },
  },
});
