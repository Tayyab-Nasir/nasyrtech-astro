// Delivery assets are retained in public; a normal site build never fetches source websites.
const fs=require('node:fs/promises'),path=require('node:path'),{spawnSync}=require('node:child_process');
const sharp=require(process.env.NASYR_SHARP_MODULE || 'C:/Users/Asus/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
const ffmpeg=process.env.NASYR_FFMPEG || 'C:/Users/Asus/AppData/Local/npm-cache/_npx/e29bafa5b3e842bc/node_modules/ffmpeg-static/ffmpeg.exe';
const root=path.resolve(__dirname,'..'), assets=path.join(root,'assets','portfolio-expansion'), delivery=path.join(root,'public','images','projects');
const metadata={}, ledger=[];
const walkthroughOnly=process.argv.find(arg=>arg.startsWith('--walkthrough='))?.split('=')[1];
async function image(name,input,source){
 const retained=path.join(assets,name+path.extname(input));await fs.copyFile(input,retained);
 const meta=await sharp(retained).metadata(),widths=[640,960,1440,meta.width].filter((w,i,a)=>w<=meta.width && a.indexOf(w)===i).sort((a,b)=>a-b);
 for(const w of widths)await sharp(retained).resize({width:w,withoutEnlargement:true}).webp({quality:79}).toFile(path.join(delivery,`${name}-${w}.webp`));
 metadata[name]={width:meta.width,height:meta.height,widths}; ledger.push({name,source,original:path.relative(root,retained).replaceAll('\\','/'),...metadata[name]});
}
(async()=>{
 await fs.mkdir(assets,{recursive:true});await fs.mkdir(delivery,{recursive:true});await fs.mkdir(path.join(root,'public','videos'),{recursive:true});
 const retainedManifest=JSON.parse(await fs.readFile(path.join(assets,'manifest.json'),'utf8'));
 for(const name of ['cybertruck','cdrc','fastestvpn','zoox']){
  const folder=path.join(root,'assets','project-captures',name),capture=JSON.parse(await fs.readFile(path.join(folder,'capture.json'),'utf8'));
  await image(name+'-web',path.join(folder,'opening.jpg'),capture.source);
  await sharp(path.join(folder,'full-homepage.jpg')).webp({quality:82}).toFile(path.join(delivery,`${name}-full-homepage.webp`));
  const output=path.join(root,'public','videos',`${name}-homepage-walkthrough.mp4`);
  if(!process.argv.includes('--images-only')&&(!walkthroughOnly||walkthroughOnly===name)){const result=spawnSync(ffmpeg,['-y','-loglevel','error','-framerate','8','-i',path.join(folder,'frames','%04d.jpg'),'-vf','scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,fps=24,setsar=1','-c:v','libx264','-preset','fast','-crf','26','-maxrate','1600k','-bufsize','3200k','-pix_fmt','yuv420p','-an','-movflags','+faststart',output],{encoding:'utf8'});if(result.status)throw Error(result.stderr);}const bytes=(await fs.stat(output)).size;if(bytes>8*1024*1024)throw Error(`${name} exceeds video budget`);
  ledger.push({name:name+'-walkthrough',source:capture.source,method:capture.method,frameCount:capture.frames.length,sampledPlaybackFps:8,encodedFps:24,duration:capture.frames.length/8,width:1280,height:720,bytes});
 }
 // Regeneration is entirely local: source URL provenance is retained, not re-fetched.
 const filmKeys={'vimeo-845411766':'film-cashopera','vimeo-845411750':'film-petlea','vimeo-845411719':'film-philips','vimeo-845411591':'film-quality-homes','vimeo-845368713':'film-mediaone','vimeo-845367345':'film-straightsource'};
 for(const entry of retainedManifest.ledger.filter(item=>item.original&&!item.name.endsWith('-web')))
  await image(filmKeys[entry.name]||entry.name,path.join(root,entry.original),entry.source);
 await fs.writeFile(path.join(assets,'manifest.json'),JSON.stringify({...retainedManifest,captureDate:'2026-10-10',authorship:'NasyrTech client projects, as confirmed by the owner; original source provenance retained internally',ledger},null,2));
 await fs.writeFile(path.join(root,'src','expansion-media.ts'),`// Generated from retained source assets; no artificial 4K upscaling.\nexport const expansionMedia:Record<string,{width:number;height:number;widths:number[]}> = ${JSON.stringify(metadata,null,2)};\n`);
 console.log(`Prepared ${Object.keys(metadata).length} image sets, four captured walkthroughs and six client animation posters.`);
})();
