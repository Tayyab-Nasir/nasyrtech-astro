// Render the original component with its real provider, not a hand-built intro.
// --print-source emits the deterministic still snapshot for a deliberate refresh.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../../', import.meta.url));
async function source() {
  const { outputFiles } = await build({ absWorkingDir:root, write:false, bundle:true, treeShaking:true,
    platform:'node', format:'cjs', mainFields:['module','main'], jsx:'automatic',
    external:['react','react/*','react-dom/*','framer-motion','lenis','gsap','gsap/*','three','three/*','@react-three/fiber'],
    plugins:[{name:'no-client-css-on-server',setup(b){b.onResolve({filter:/\.css$/},()=>({path:'css',namespace:'empty-style'}));b.onLoad({filter:/.*/,namespace:'empty-style'},()=>({contents:'',loader:'js'}));}}],
    stdin:{resolveDir:root,sourcefile:'still.tsx',loader:'tsx',contents:`import {renderToStaticMarkup} from 'react-dom/server';
      import BrandIntro from './src/BrandIntro'; import { MotionEnabled } from './src/astro/MotionPreference';
      export const html=renderToStaticMarkup(<MotionEnabled.Provider value={false}><BrandIntro onComplete={()=>{}} /></MotionEnabled.Provider>,{identifierPrefix:'nt-shell-still-'});`}});
  const mod={exports:{}};
  Function('require','module','exports',outputFiles[0].text)(createRequire(new URL('../../package.json',import.meta.url)),mod,mod.exports);
  assert.match(mod.exports.html,/data-intro-motion="false"/);
  assert.match(mod.exports.html,/class="intro-skip"/);
  return '// Generated from BrandIntro (motion off). See tests/astro/motion_shell_still.test.mjs.\nexport default '+JSON.stringify(mod.exports.html)+';\n';
}
if (process.argv.includes('--print-source')) process.stdout.write(await source());
else test('the no-motion opening is the exact original rendered tree with unique IDs',async()=>{
  const actual=await readFile(new URL('../../src/astro/runtime/shell-still-markup.ts',import.meta.url),'utf8');
  assert.equal(actual.replaceAll('\r\n','\n'),await source());
});
