import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { relative, resolve, join, extname } from 'node:path';
import { pathToFileURL } from 'node:url';

// Sites archives the entire dist tree. Local dotenv files are for development,
// so never allow them into a release archive, even if a plugin emits a sidecar.
export function verifyReleaseSecrets(root) {
  const output=resolve(root);
  if(!lstatSync(output).isDirectory())throw new Error('Build output must be a real directory.');
  const forbidden=[];
  const embedded=[];
  const credentials=[/\bsk-or-v1-[0-9a-f]{64}\b/i,/\bsk-proj-[A-Za-z0-9_-]{24,}\b/,/\bsk-[A-Za-z0-9]{32,}\b/,/\bgsk_[A-Za-z0-9]{40,}\b/];
  function visit(directory) {
    for(const entry of readdirSync(directory,{withFileTypes:true})) {
      const path=join(directory,entry.name);
      if(entry.isSymbolicLink())throw new Error('Build output contains a symbolic link.');
      if(entry.isDirectory())visit(path);
      else if(/^\.(?:env|dev\.vars)(?:\..*)?$/i.test(entry.name))forbidden.push(relative(output,path));
      else if(/^(?:\.js|\.mjs|\.json|\.html|\.css|\.map|\.txt|\.svg)$/i.test(extname(entry.name))) {
        const contents=readFileSync(path,'utf8');
        if(credentials.some(pattern=>pattern.test(contents)))embedded.push(relative(output,path));
      }
    }
  }
  visit(output);
  if(forbidden.length)throw new Error(`Build output contains local environment files: ${forbidden.join(', ')}`);
  if(embedded.length)throw new Error(`Build output may contain embedded credentials: ${embedded.join(', ')}`);
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  try{verifyReleaseSecrets(resolve('dist'));console.log('Build output contains no local environment files or detected API keys.');}
  catch(error){console.error(error instanceof Error?error.message:'Unable to verify build output.');process.exitCode=1;}
}
