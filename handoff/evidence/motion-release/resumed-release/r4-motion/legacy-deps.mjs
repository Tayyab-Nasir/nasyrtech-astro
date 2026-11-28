// Resolve the unchanged ESM test's two bare imports with the read-only NODE_PATH.
import {createRequire,registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);
const deps=Object.fromEntries(['esbuild','jsdom'].map(k=>[k,pathToFileURL(require.resolve(k)).href]));
registerHooks({resolve(s,c,next){return deps[s]?{url:deps[s],shortCircuit:true}:next(s,c);}});
