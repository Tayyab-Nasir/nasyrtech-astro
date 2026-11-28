const fs=require('node:fs/promises'),path=require('node:path');
const sharp=require(process.env.NASYR_SHARP_MODULE||'C:/Users/Asus/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
(async()=>{
 const names=['vora','forme','orbit'],layers=[];
 for(let i=0;i<names.length;i++)for(const [column,tone] of ['black','white','blue'].entries()){
  const input=await fs.readFile(path.resolve(`public/images/identities/${names[i]}-${tone}.svg`));
  const raster=await sharp(input).resize({width:360,height:110,fit:'contain',background:column===1?'#0b1026':'#fcfcfa'}).flatten({background:column===1?'#0b1026':'#fcfcfa'}).png().toBuffer();
  layers.push({input:raster,left:40+column*410,top:40+i*155});
 }
 const output=process.argv[2]||'assets/concept-identity-review.png';
 await sharp({create:{width:1280,height:515,channels:4,background:'#edeef0'}}).composite(layers).png().toFile(output);
 console.log(output);
})();
