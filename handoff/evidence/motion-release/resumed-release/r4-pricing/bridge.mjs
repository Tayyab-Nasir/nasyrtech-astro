import {createRequire} from 'node:module';const es=createRequire(process.env.R4_MODULES+'/../package.json')('esbuild');export const build=(options)=>es.build({nodePaths:[process.env.R4_MODULES],...options});export const transform=es.transform;
export const buildSync=(options)=>es.buildSync({nodePaths:[process.env.R4_MODULES],...options});
