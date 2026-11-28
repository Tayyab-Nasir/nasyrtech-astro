// Run the actual server render of just these components, not a whole Astro build.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createRequire} from 'node:module';
import {compileFunction} from 'node:vm';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const root=fileURLToPath(new URL('../../',import.meta.url));
const require=createRequire(new URL('../../package.json',import.meta.url));
for(const [name,src] of [['candidate','./src'],['original','../reference/92e3337/src']]) {
  test(`${name}: SSR emits no launcher or panel for either ready value; privacy remains a genuine disabled fallback`,async()=>{
    const entry=`import {createElement as h} from 'react';import {renderToString} from 'react-dom/server';
      import Launcher from '${src}/AssistantLauncher';import {SiteAnalytics, AnalyticsChoices} from '${src}/SiteAnalytics';
      export const launcher=ready=>renderToString(h(SiteAnalytics,{page:'/'},h(Launcher,{ready})));
      export const privacy=()=>renderToString(h(SiteAnalytics,{page:'/privacy-policy/'},h(AnalyticsChoices)));`;
    const {outputFiles:[bundle]}=await build({stdin:{contents:entry,resolveDir:root},platform:'node',format:'cjs',bundle:true,write:false,loader:{'.css':'empty'},external:['react','react-dom/server','./AssistantPanel'],logLevel:'silent'});
    // Evaluate only this local in-memory build, with normal installed React server semantics.
    const module={exports:{}};
    compileFunction(bundle.text,['module','exports','require'])(module,module.exports,require);
    for(const ready of [false,true])assert.equal(module.exports.launcher(ready),'');
    const html=module.exports.privacy();
    assert.match(html,/Checking your preference\./);assert.equal((html.match(/<button[^>]*disabled=/g)||[]).length,2);
    assert.match(html,/Optional analytics stay off while JavaScript is unavailable\./);
  });
}
