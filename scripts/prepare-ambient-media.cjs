// Keep the supplied scenes; prepare small, independently playable delivery copies.
const fs = require('node:fs/promises');
const { spawnSync } = require('node:child_process');
const sharp = require(process.env.NASYR_SHARP_MODULE || 'C:/Users/Asus/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
const ffmpeg = process.env.NASYR_FFMPEG || 'C:/Users/Asus/AppData/Local/npm-cache/_npx/e29bafa5b3e842bc/node_modules/ffmpeg-static/ffmpeg.exe';
const { createHash } = require('node:crypto');
const urls = {
  hero: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260428_193507_4286c423-2fd9-4efd-92bd-91a939453fc1.mp4',
  footer: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260503_104800_bc43ae09-f494-43e3-97d7-2f8c1692cfd7.mp4',
};
function encode(args) {
  const result = spawnSync(ffmpeg, ['-hide_banner','-loglevel','error','-y',...args], { windowsHide:true,stdio:'inherit' });
  if (result.status !== 0) throw new Error('Ambient media encoding failed.');
}
async function main() {
  await fs.mkdir('.sites-runtime/performance',{recursive:true});
  await fs.mkdir('public/videos/ambient',{recursive:true}); await fs.mkdir('public/images/ambient',{recursive:true});
  const manifest = { prepared:'2026-10-13',note:'Same supplied footage, resized and compressed for delivery. Original source URLs retained.',sources:[],delivery:[] };
  for (const [name,url] of Object.entries(urls)) {
    const source = `.sites-runtime/performance/${name}-source.mp4`;
    try { await fs.access(source); } catch { const response=await fetch(url);if(!response.ok)throw new Error(`Cannot read ${name} source`);await fs.writeFile(source,Buffer.from(await response.arrayBuffer())); }
    const bytes=await fs.readFile(source);
    manifest.sources.push({name,url,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
    const outputs = name==='hero' ? [['mobile',1280,27],['desktop',1920,26]] : [['mobile',640,27],['desktop',960,26]];
    for (const [variant,width,crf] of outputs) {
      const file=`public/videos/ambient/${name}-${variant}.mp4`;
      encode(['-i',source,'-an','-vf',`scale=${width}:-2,fps=24`,'-c:v','libx264','-preset','medium','-crf',String(crf),'-pix_fmt','yuv420p','-movflags','+faststart','-threads','2',file]);
      manifest.delivery.push({file,bytes:(await fs.stat(file)).size,width,fps:24,codec:'H.264',crf});
    }
    const poster=`public/images/ambient/${name}-poster.webp`;
    encode(['-i',source,'-frames:v','1','-vf',`scale=${name==='hero'?1280:960}:-2`,'-c:v','libwebp','-quality','82',poster]);
    manifest.delivery.push({file:poster,bytes:(await fs.stat(poster)).size,note:'Actual first frame of supplied footage'});
  }
  await sharp('public/images/nasyrtech-logo.png').resize({width:1024}).webp({lossless:true,effort:6}).toFile('public/images/nasyrtech-logo-ui.webp');
  manifest.delivery.push({file:'public/images/nasyrtech-logo-ui.webp',bytes:(await fs.stat('public/images/nasyrtech-logo-ui.webp')).size,note:'Original alpha-preserving logo resized for UI, lossless WebP encoding'});
  await fs.writeFile('assets/ambient-media.json',JSON.stringify(manifest,null,2)+'\n');
  console.log(JSON.stringify(manifest.delivery));
}
main().catch(error=>{console.error(error);process.exit(1);});
