import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { fileURLToPath } from 'node:url';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { contextAsset } from './scripts/astro/context-asset.mjs';
import { publishAssets } from './scripts/astro/public-assets.mjs';

const publicSource = fileURLToPath(new URL('./public/', import.meta.url));
const nativePricing = {name:'native-pricing-before-hydration', hooks:{
  'astro:config:setup':({addClientDirective})=>addClientDirective({name:'pricing',entrypoint:fileURLToPath(new URL('./src/astro/pricing-native.ts',import.meta.url))}),
}};
const sourceAssets = {
  name: 'published-source-assets',
  hooks: { 'astro:build:done': async ({ dir }) => {
    await publishAssets(publicSource, fileURLToPath(dir));
    const asset=await contextAsset();
    await writeFile(join(fileURLToPath(dir),'assets',asset.name),asset.bytes);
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
  integrations: [react(), nativePricing, sourceAssets],
  vite: {
    plugins: [explicitCascade], ssr: { noExternal: ['gsap'] },
    // Astro targets esnext for scripts; the approved Vite 7 CSS used its baseline
    // browsers. Keep their actual declarations (including Safari prefixes).
    build: { cssTarget: ['chrome107','edge107','firefox104','safari16'],
      rollupOptions: { output: { assetFileNames: 'assets/[name]-[hash][extname]' } } },
  },
});
