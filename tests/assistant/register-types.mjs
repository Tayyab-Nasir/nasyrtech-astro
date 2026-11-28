import { registerHooks } from 'node:module';
// Vite resolves the site's extensionless TypeScript imports. Match only that
// resolution rule in Node's test process so V8 can measure the real source files.
registerHooks({resolve(specifier,context,nextResolve){
  try{return nextResolve(specifier,context);}catch(error){
    if((specifier.startsWith('.')||specifier.startsWith('/'))&&!/\.[a-z]+$/i.test(specifier)){
      for(const extension of ['.ts','.tsx','.js'])try{return nextResolve(specifier+extension,context);}catch{/* try the next supported source extension */}
    }
    throw error;
  }
}});
