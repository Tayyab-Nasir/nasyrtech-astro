// Read the two pre-fix production modules from Git objects instead of checking
// anything out or rewriting the working tree. Node's TS strip is in memory.
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { execFileSync } from 'node:child_process';
const base='3c86c359a943b0aaedd5ce59b186818ca914fb12';
const files=['src/astro/runtime/inner.ts','src/astro/runtime/inner-art.ts'];
registerHooks({load(url,ctx,next) {
  const file=files.find(p=>url.startsWith('file:')&&new URL(url).pathname.endsWith('/'+p));
  if(!file)return next(url,ctx);
  const source=execFileSync('git',['show',`${base}:${file}`],{encoding:'utf8'});
  return {format:'module',source:stripTypeScriptTypes(source),shortCircuit:true};
}});
