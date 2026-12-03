const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const sharp=require('C:/Users/Asus/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
const records=JSON.parse(fs.readFileSync(process.argv[2]||'assets/generation-manifest.json','utf8'));
const imprint='C:/Users/Asus/.codex/skills/impeccable/scripts/impeccable.cmd';
const families=['branding-design','websites-ecommerce','apps-products','marketing-growth','animation-video','games-experiences','ai-automation'];
const familyArt=['brandkit','orbit','pulse','signal','animation','play'];
(async()=>{
fs.mkdirSync('assets/generated',{recursive:true});fs.mkdirSync('public/images/generated',{recursive:true});
const manifest=[];
for(const item of records){
 const original=`assets/generated/${item.name}.png`;if(item.path)fs.copyFileSync(item.path,original);
 const meta=await sharp(original).metadata();const promptFile=`assets/generated/${item.name}.txt`;fs.writeFileSync(promptFile,item.prompt);
 const outputs=[];
 for(const width of [720,1440,2560,3840]){
  const output=`public/images/generated/${item.name}-${width}.webp`;
  await sharp(original).resize(width,Math.round(width*9/16),{fit:'cover',kernel:'lanczos3'}).webp({quality:width>2000?88:84,effort:5}).toFile(output);
  const r=spawnSync(imprint,['embed-prompt',output,'--prompt-file',promptFile],{shell:true,encoding:'utf8'});if(r.status!==0)throw Error(r.stderr||r.stdout);
  outputs.push(output);
 }
 const family=familyArt.indexOf(item.name);if(family>=0){for(const w of [720,1440,2560,3840]){
  const src=`public/images/generated/${item.name}-${w}.webp`,dest=`public/images/services/${families[family]}-${w}.webp`;
  fs.copyFileSync(src,dest);fs.copyFileSync(src+'.json',dest+'.json');
 }}
 manifest.push({name:item.name,prompt:item.prompt,source:original,sourceWidth:meta.width,sourceHeight:meta.height,generator:'ChatGPT built-in image generator; model selector unavailable',delivery:'Responsive WebP; 2560 and 3840 widths are upscaled from the retained original, not native generated 4K',outputs});
 console.log(`Prepared ${item.name}: ${meta.width}x${meta.height} original; 4 responsive sizes`);
}
// The automation service uses the retained workflow example at every responsive size.
for(const width of [720,1440,2560,3840]){
 await sharp('public/images/projects/whatsapp-workflow-1672.webp')
  .resize(width,Math.round(width*9/16),{fit:'cover'}).webp({quality:85})
  .toFile(`public/images/services/ai-automation-${width}.webp`);
}
const old=fs.existsSync('assets/generation-manifest.json')?JSON.parse(fs.readFileSync('assets/generation-manifest.json','utf8')):[];
fs.writeFileSync('assets/generation-manifest.json',JSON.stringify([...old.filter(x=>!manifest.some(y=>y.name===x.name)),...manifest],null,2));
})();
