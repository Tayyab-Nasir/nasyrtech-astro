const fs = require('node:fs/promises');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const sharp = require(process.env.NASYR_SHARP_MODULE || 'C:/Users/Asus/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
const ffmpeg = process.env.NASYR_FFMPEG || 'C:/Users/Asus/AppData/Local/npm-cache/_npx/e29bafa5b3e842bc/node_modules/ffmpeg-static/ffmpeg.exe';
const refs = '.impeccable/review/completed-work-2026-10-06/references';
const originals = 'assets/completed-projects';
const output = 'public/images/projects';
const pages = { tesla: 'https://tesla-3d.framer.website/', cdrc: 'https://cdrc-design-studio.netlify.app/' };

async function main() {
  await fs.mkdir(originals, { recursive: true });
  await fs.mkdir(output, { recursive: true });
  const previous = await fs.readFile(`${originals}/manifest.json`, 'utf8').then(JSON.parse).catch(error=>{if(error.code==='ENOENT')return [];throw error;});
  const cdrcBundle = await fs.readFile(`${refs}/cdrc-media-manifest.json`, 'utf8').then(JSON.parse).catch(error=>{if(error.code==='ENOENT')return null;throw error;});
  const storedNames = {'logo.png':'cdrc-identity','pic7.jpg':'cdrc-interior','cdrc-interior-stock-poster.jpg':'cdrc-film'};
  const asset = name => {
    const stored=previous.find(image=>image.name===storedNames[name]);
    return stored?{path:stored.original,url:stored.url}:cdrcBundle?.assets.find(a=>a.name===name);
  };
  const images = [
    { name: 'cybertruck', file: `${refs}/tesla-home.jpg`, source: pages.tesla, origin: 'Actual live website screenshot, including the rendered 3D vehicle and interface.' },
    { name: 'cybertruck-scroll', file: `${refs}/tesla-3d-scroll.jpg`, source: pages.tesla, origin: 'Actual live website screenshot of the scroll-driven 3D vehicle scene.' },
    { name: 'cybertruck-detail', url: 'https://framerusercontent.com/images/zjzoZr2B5RUxl2GgShgazzRvyT8.webp?width=2752&height=1536', source: pages.tesla, origin: 'Vehicle imagery used in the completed independent Cybertruck showcase. Tesla imagery does not imply a Tesla commission.' },
    { name: 'cdrc', file: `${refs}/cdrc-home.jpg`, source: pages.cdrc, origin: 'Actual CDRC homepage screenshot with the live identity and editorial hero.' },
    { name: 'cdrc-work', file: `${refs}/cdrc-work.jpg`, source: pages.cdrc, origin: 'Actual CDRC selected-projects website screenshot. Architectural work belongs to the CDRC portfolio.' },
    { name: 'cdrc-identity', file: asset('logo.png').path, url: asset('logo.png').url, source: pages.cdrc, origin: 'Existing CDRC identity artwork used in the completed branding and website presentation.' },
    { name: 'cdrc-interior', file: asset('pic7.jpg').path, url: asset('pic7.jpg').url, source: pages.cdrc, origin: 'Architecture/interior photograph presented on the CDRC website; not a NasyrTech architectural project.' },
    { name: 'cdrc-film', file: asset('cdrc-interior-stock-poster.jpg').path, url: asset('cdrc-interior-stock-poster.jpg').url, source: pages.cdrc, origin: 'Poster from the actual CDRC website film, combining supplied architecture footage and CDRC logo animation.' },
  ];
  const teslaPoster = previous.find(image=>image.name==='cybertruck-film')?.original || `${refs}/tesla-film.jpg`;
  if(!previous.some(image=>image.name==='cybertruck-film')) {
    const posterResult = spawnSync(ffmpeg, ['-y', '-ss', '3', '-i', `${refs}/tesla-source.mp4`, '-frames:v', '1', '-q:v', '2', teslaPoster], { encoding: 'utf8' });
    if (posterResult.status !== 0) throw new Error(posterResult.stderr);
  }
  images.push({ name: 'cybertruck-film', file: teslaPoster, source: 'https://framerusercontent.com/assets/UnwwwuGXuGo2LLjTkNNwyzkRT0.mp4', origin: 'Frame from the native 1080p vehicle footage used on the completed Cybertruck website.' });
  const manifest = [];
  for (const image of images) {
    const retained = previous.find(record=>record.name===image.name);
    const bytes = retained ? await fs.readFile(retained.original) : image.file ? await fs.readFile(image.file) : Buffer.from(await (await fetch(image.url)).arrayBuffer());
    const meta = await sharp(bytes).metadata();
    const original = `${originals}/${image.name}.${meta.format === 'jpeg' ? 'jpg' : meta.format}`;
    await fs.writeFile(original, bytes);
    const widths = [...new Set([640, 1440, 2560, meta.width].filter(w => w <= meta.width))].sort((a, b) => a - b);
    const record = { ...image, file: undefined, original, sourceWidth: meta.width, sourceHeight: meta.height, captured: '2026-10-06', delivery: 'Responsive WebP resized only at or below the actual source width; no upscale or generated replacement.', widths, outputs: [] };
    for (const width of widths) {
      const file = `${output}/${image.name}-${width}.webp`;
      await sharp(bytes).resize({ width, withoutEnlargement: true }).webp({ quality: 88, effort: 5 }).toFile(file);
      record.outputs.push(file);
      await fs.writeFile(file + '.json', JSON.stringify({ origin: image.origin, source: image.url || image.source, sourcePage: image.source, width, sourceDimensions: `${meta.width}x${meta.height}`, captured: '2026-10-06', transformation: 'WebP compression and downsize only' }, null, 2));
    }
    manifest.push(record);
  }
  for(const [source,destination] of [[`${refs}/tesla-source.mp4`,'public/videos/project-cybertruck-hd.mp4'],[`${refs}/cdrc-source.mp4`,'public/videos/project-cdrc-4k.mp4']]) {
    if(await fs.access(source).then(()=>true).catch(()=>false))await fs.copyFile(source,destination);else await fs.access(destination);
  }
  if(!await fs.access('public/videos/project-cdrc-hd.mp4').then(()=>true).catch(()=>false)) {
    const encode = spawnSync(ffmpeg, ['-y', '-i', 'public/videos/project-cdrc-4k.mp4', '-vf', 'scale=1920:1080', '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', 'public/videos/project-cdrc-hd.mp4'], { encoding: 'utf8' });
    if (encode.status !== 0) throw new Error(encode.stderr);
  }
  for (const film of [
    { name: 'cybertruck', source: 'https://framerusercontent.com/assets/UnwwwuGXuGo2LLjTkNNwyzkRT0.mp4', sourcePage: pages.tesla, seconds: 10.03, sourceDimensions: '1920x1080', fps: 24, origin: 'Actual vehicle footage used on the user-confirmed completed independent Cybertruck website. No official Tesla engagement is implied.', delivery: ['hd'] },
    { name: 'cdrc', source: `${pages.cdrc}videos/cdrc-interior-stock-4k.mp4`, sourcePage: pages.cdrc, seconds: 24.36, sourceDimensions: '3840x2160', fps: 25, origin: 'Actual CDRC website hero film: user-supplied architecture clips with CDRC logo animation. The website/branding scope does not claim original photography of the architecture.', delivery: ['hd', '4k'] },
  ]) await fs.writeFile(`public/videos/project-${film.name}.json`, JSON.stringify({ ...film, captured: '2026-10-06', audioOnSite: false }, null, 2));
  await fs.writeFile(`${originals}/manifest.json`, JSON.stringify(manifest, null, 2));
  await fs.writeFile('src/completed-media.ts', 'export const completedMedia: Record<string,{widths:number[];width:number;height:number}> = ' + JSON.stringify(Object.fromEntries(manifest.map(item => [item.name, { widths: item.widths, width: item.sourceWidth, height: item.sourceHeight }])), null, 2) + ';\n');
  console.log(JSON.stringify(manifest.map(({ name, sourceWidth, sourceHeight, widths }) => ({ name, sourceWidth, sourceHeight, widths })), null, 2));
}
main().catch(error => { console.error(error); process.exit(1); });
