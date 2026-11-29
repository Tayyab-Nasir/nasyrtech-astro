import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { fileURLToPath } from 'node:url';
import { writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { contextAsset } from './scripts/astro/context-asset.mjs';
import { addImageHints } from './scripts/astro/image-hints.mjs';
import { publishAssets } from './scripts/astro/public-assets.mjs';

const publicSource = fileURLToPath(new URL('./public/', import.meta.url));
const nativePricing = {name:'native-pricing-before-hydration', hooks:{
  'astro:config:setup':({addClientDirective})=>addClientDirective({name:'pricing',entrypoint:fileURLToPath(new URL('./src/astro/pricing-native.ts',import.meta.url))}),
}};
const sourceAssets = {
  name: 'published-source-assets',
  hooks: { 'astro:build:done': async ({ dir }) => {
    await addImageHints(fileURLToPath(dir));
    await publishAssets(publicSource, fileURLToPath(dir));
    const asset=await contextAsset();
    await writeFile(join(fileURLToPath(dir),'assets',asset.name),asset.bytes);
  } },
};

// The former Vite entry and lazy page imports determined CSS order. The native
// layout now links two explicit sheets in that order. Do not also collect the
// same bare imports from the old SSR modules (or hoist them ahead of the base).
const layoutCSS = new Set(['common','inner'].flatMap(sheet => {
  const css = readFileSync(new URL(`./src/astro/${sheet}.css`, import.meta.url), 'utf8');
  return [...css.matchAll(/@import\s+["']([^"']+)["']/g)].map(([,id])=>id.startsWith('../')?'./'+id.slice(3):id);
}));
const explicitCascade = {
  name: 'source-css-cascade', enforce: 'pre',
  resolveId(id, importer) {
    if (importer && /\/src\/[^/]+\.tsx$/.test(importer.replaceAll('\\','/')) && layoutCSS.has(id)) return '\0source-css-owned-by-layout';
  },
  load(id) { if (id === '\0source-css-owned-by-layout') return 'export {}'; },
};

// Astro also collects CSS through dynamic SSR and page-script edges. Own this
// specific sheet as a ?url in Site.astro and let the lazy launcher attach it once.
// The original component and standalone Vite bundling keep their normal import.
const lazyPanelStyles = {name:'on-intent-assistant-artwork', hooks:{
  'astro:config:setup':({updateConfig})=>updateConfig({vite:{plugins:[{
    name:'astro-panel-styles-via-url', enforce:'pre',
    resolveId(id, importer) {
      if (id==='./assistant-panel.css' && importer?.replaceAll('\\','/').endsWith('/src/AssistantPanel.tsx')) return '\0panel-style-owned-by-intent';
    },
    load(id) { if (id==='\0panel-style-owned-by-intent') return 'export {}'; },
  }]}}),
}};

export default defineConfig({
  site: 'https://www.nasyrtech.com',
  publicDir: './.astro/no-public-placeholder',
  output: 'static', outDir: './dist/client', trailingSlash: 'always',
  server: { host: '127.0.0.1', port: 4871 }, devToolbar: { enabled: false },
  build: { format: 'directory', assets: 'assets', inlineStylesheets: 'never' },
  integrations: [react(), nativePricing, lazyPanelStyles, sourceAssets],
  vite: {
    plugins: [explicitCascade], ssr: { noExternal: ['gsap'] },
    // Astro targets esnext for scripts; the approved Vite 7 CSS used its baseline
    // browsers. Keep their actual declarations (including Safari prefixes).
    build: { cssTarget: ['chrome107','edge107','firefox104','safari16'],
      rollupOptions: { output: {
        assetFileNames: 'assets/[name]-[hash][extname]',
        onlyExplicitManualChunks: true,
        manualChunks(id) {
          const path = id.replaceAll('\\', '/');
          if (/\/node_modules\/(?:react|react-dom|scheduler)\//.test(path)) return 'react-runtime';
          if (/\/node_modules\/(?:framer-motion|motion-dom|motion-utils)\//.test(path)) return 'motion';
          if (path.includes('/node_modules/gsap/')) return 'timeline';
        },
      } } },
  },
});
