import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const require = createRequire(import.meta.url);
const sharp = require(process.env.NASYR_SHARP_MODULE || 'sharp');
const output = new URL('../public/images/locations/', import.meta.url);
const maskURL = new URL('world-land.svg', output);
const mapWidth = 2048;
const mapHeight = 1024;
const size = 960;
const radius = 456;
const radians = Math.PI / 180;
const centerLat = 33 * radians;
const centerLon = -55 * radians;
const sinLat = Math.sin(centerLat);
const cosLat = Math.cos(centerLat);
const clamp = v => Math.max(0, Math.min(1, v));
const mix = (a, b, t) => a + (b - a) * t;

function makeLandTexture(geo) {
  const rings = [];
  for (const {geometry} of geo.features) {
    if (geometry.type !== 'Polygon') throw new Error('Expected Natural Earth land polygons.');
    for (const ring of geometry.coordinates) {
      const points = [];
      for (const [lon, lat] of ring.slice(0, -1)) {
        const x = Math.round((lon + 180) * mapWidth / 360 * 10) / 10;
        const y = Math.round((90 - lat) * mapHeight / 180 * 10) / 10;
        const point = x + ' ' + y;
        if (point !== points.at(-1)) points.push(point);
      }
      if (points[0] === points.at(-1)) points.pop();
      rings.push('M' + points.join(' ') + 'Z');
    }
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="1024" viewBox="0 0 2048 1024">\n<path fill="#fff" fill-rule="evenodd" d="' + rings.join('\n') + '"/>\n</svg>\n';
}

function project(lon, lat) {
  const offset = lon - centerLon;
  const y = Math.sin(lat);
  const horizontal = Math.cos(lat);
  const z = horizontal * Math.cos(offset);
  return {
    x: size / 2 + radius * horizontal * Math.sin(offset),
    y: size / 2 - radius * (cosLat * y - sinLat * z),
    depth: sinLat * y + cosLat * z,
  };
}

function interpolateMask(mask, lon, lat) {
  const x = ((lon / (2 * Math.PI) + 0.5) * mapWidth - 0.5 + mapWidth) % mapWidth;
  const y = Math.max(0, Math.min(mapHeight - 1, (0.5 - lat / Math.PI) * mapHeight - 0.5));
  const x0 = Math.floor(x), x1 = (x0 + 1) % mapWidth;
  const y0 = Math.floor(y), y1 = Math.min(y0 + 1, mapHeight - 1);
  const top = mix(mask[y0 * mapWidth + x0], mask[y0 * mapWidth + x1], x - x0);
  const bottom = mix(mask[y1 * mapWidth + x0], mask[y1 * mapWidth + x1], x - x0);
  return mix(top, bottom, y - y0) / 255;
}

function lighting(nx, ny, nz) {
  return clamp((-.63 * nx + .68 * ny + .38 * nz + .37) / 1.28);
}

function renderSurface(mask) {
  const image = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const nx = (x + .5 - size / 2) / radius;
      const ny = (size / 2 - y - .5) / radius;
      const distance = Math.hypot(nx, ny);
      const delta = (distance - 1) * radius;
      if (delta > 21) continue;
      const rimLight = .37 + .63 * clamp(.32 - .45 * nx + .61 * ny);
      if (delta > 0) {
        image[idx] = 70;
        image[idx+1] = 122;
        image[idx+2] = 255;
        image[idx+3] = Math.round(255 * rimLight * (.58 * Math.exp(-delta/2) + .15 * Math.exp(-delta/8)));
        continue;
      }
      const nz = Math.sqrt(Math.max(0, 1 - distance * distance));
      const lat = Math.asin(ny * cosLat + nz * sinLat);
      const lon = centerLon + Math.atan2(nx, nz * cosLat - ny * sinLat);
      const land = interpolateMask(mask, lon, lat);
      const light = lighting(nx, ny, nz);
      const diffuse = light * light * (3 - 2 * light);
      const rim = Math.pow(1 - nz, 3.6) * rimLight;
      const outline = Math.exp(delta/1.12) * (.48 + .52 * rimLight);
      const gleam = Math.pow(Math.max(0, -.40 * nx + .62 * ny + .67 * nz), 24);
      const grain = (((x * 13 + y * 17) % 7) / 6 - .5) * 1.15;
      image[idx] = Math.min(255, 7 + 18 * diffuse + land * (7 + 30 * diffuse) + 35 * rim + 78 * outline + 5 * gleam + grain);
      image[idx+1] = Math.min(255, 14 + 44 * diffuse + land * (17 + 27 * diffuse) + 63 * rim + 81 * outline + 11 * gleam + grain);
      image[idx+2] = Math.min(255, 48 + 116 * diffuse + land * (28 + 10 * diffuse) + 93 * rim + 70 * outline + 20 * gleam + grain);
      image[idx+3] = 255;
    }
  }
  return image;
}

function graticule() {
  const curves = [];
  function curve(sample, numberOfSteps) {
    let line = '', visible = false;
    for (let i = 0; i <= numberOfSteps; i++) {
      const p = project(...sample(i));
      if (p.depth < 0) { visible = false; continue; }
      line += (visible ? 'L' : 'M') + p.x.toFixed(2) + ' ' + p.y.toFixed(2);
      visible = true;
    }
    curves.push(line);
  }
  for (let lon = -180; lon < 180; lon += 15) curve(i=>[lon*radians, (i/2 - 90)*radians], 360);
  for (let lat = -75; lat <= 75; lat += 15) curve(i=>[(i/2-180)*radians, lat*radians], 720);
  return '<path d="' + curves.join('') + '" fill="none" stroke="#a1bcff" stroke-width=".75" opacity=".36"/>';
}

function landDots(mask) {
  const circles = [];
  const step = .77 * radians;
  let band = 0;
  for (let lat = -Math.PI/2 + step/2; lat < Math.PI/2; lat += step, band++) {
    const across = Math.max(1, Math.round(2 * Math.PI * Math.cos(lat) / step));
    for (let i = 0; i < across; i++) {
      const lon = 2 * Math.PI * (i + (band%2)/2) / across - Math.PI;
      const p = project(lon, lat);
      if (p.depth < .025 || interpolateMask(mask, lon, lat) < .6) continue;
      const light = lighting((p.x-size/2)/radius, (size/2-p.y)/radius, p.depth);
      const radiusPx = (.67 + .79 * Math.sqrt(p.depth)) * (.92 + .15 * light);
      circles.push('<circle cx="' + p.x.toFixed(2) + '" cy="' + p.y.toFixed(2) + '" r="' + radiusPx.toFixed(2) + '" opacity="' + (.28 + .69 * light).toFixed(2) + '"/>');
    }
  }
  return '<g fill="#b6cbff">' + circles.join('') + '</g>';
}

await mkdir(output, {recursive:true});
if (process.argv[2]) {
  const geo = JSON.parse(await readFile(process.argv[2], 'utf8'));
  await writeFile(maskURL, makeLandTexture(geo));
}
const mask = await sharp(fileURLToPath(maskURL)).ensureAlpha().extractChannel('alpha').raw().toBuffer();
const surface = renderSurface(mask);
const details = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="960" height="960">' + graticule() + landDots(mask) + '</svg>');
await sharp(surface, {raw:{width:size, height:size, channels:4}})
  .composite([{input:details}])
  .webp({quality:85, alphaQuality:91, effort:5, smartSubsample:true})
  .toFile(fileURLToPath(new URL('globe-poster.webp', output)));
