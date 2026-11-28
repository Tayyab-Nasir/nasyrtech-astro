import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import config from '../../astro.config.mjs';

test('CSS owned by the lazy assistant panel is not discarded with styles already linked by the layout',async()=>{
 const plugin=config.vite.plugins.find(p=>p.name==='source-css-cascade');
 assert.ok(plugin);
 const panel=await readFile(new URL('../../src/assistant-panel.css',import.meta.url),'utf8'); assert.match(panel,/\.nt-panel-header\{/);
 const resolve=(source,owner)=>plugin.resolveId(source,`C:/src/${owner}.tsx`);
 assert.equal(resolve('./assistant-launcher.css','AssistantLauncher'),'\0source-css-owned-by-layout','unchanged common launcher styles');
 assert.notEqual(resolve('./assistant-panel.css','AssistantPanel'),'\0source-css-owned-by-layout','opening chat has a separate, real stylesheet');
});
