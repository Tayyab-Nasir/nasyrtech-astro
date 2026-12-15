import type { MeshStandardMaterial } from 'three';

// Surface distances in aircraft metres. Panel lines stay attached to the
// pressure shell as it comes apart, including on the moving roof sections.
const functions = `
  varying vec3 vSkin;
  float seam(float d, float halfWidth) {
    float footprint = max(fwidth(d), .001);
    return (1. - smoothstep(halfWidth, halfWidth + footprint, abs(d)))
      * min(1., 2. * halfWidth / footprint);
  }
  float repeatJoint(float d, float spacing, float gauge) {
    return seam(mod(d + .5 * spacing, spacing) - .5 * spacing, gauge);
  }
`;

const skin = `
  // Longitudinal lap joints, frame stations and the radome break.
  float body = smoothstep(-33., -27., p.z) * (1. - smoothstep(19., 26., p.z));
  float joint = repeatJoint(p.z + .9, 3.87, .018);
  float splice = seam(p.y - 4.74, .014) + seam(p.y - .4, .014) + seam(x - 1.1, .014) * step(5.,p.y);
  float radome = seam(p.z + 34.9 + .34 * (p.y - 1.), .023);
  paint *= 1. - body * (.24 * joint + .19 * splice) - .36 * radome;
  // The livery texture carries both the burnished titles and the glazing.
  float gold = smoothstep(.045,.2,paint.r - paint.b) * smoothstep(.025,.15,paint.g);
  paint = mix(paint, paint * vec3(1.68,1.25,.66), gold);
  float port = 1.-smoothstep(.026,.16,paint.g);
  paint = mix(paint, vec3(.005,.016,.033) + .025 * skyTint, port * body);
  polish += .18 * gold;
`;

const wing = `
  float chord = (p.z - .69 * x + 15.2) / max(3.1, 15.8 - .327*x);
  float deck = smoothstep(.13,.14,chord) * (1.-smoothstep(.72,.73,chord));
  float hatch = length(vec2((mod(x+.4,1.68)-.84)*1.34,(chord-.30)*8.));
  float ribs = repeatJoint(x + .31, 3.36, .018);
  float stringers = seam(chord - .136,.0025) + seam(chord - .722,.0025) + seam(chord - .59,.001);
  float service = seam(hatch-.145,.021);
  float mask = smoothstep(4.,7.,x)*(1.-smoothstep(32.,36.,x))*(1.-smoothstep(1.,1.2,chord));
  paint *= 1.-mask*(.225*deck + .49*ribs + .64*stringers + .65*service + .046*sin(x*1.87));
  paint *= 1.-.62*exp(-max(0., x-3.52)*.70);
  // Soft penumbra over the starboard root and the engine pylons.
  float shade = (1.-smoothstep(7.,12.,p.x))*step(0.,p.x)*smoothstep(-15.,-7.,p.z);
  shade += .56*(1.-smoothstep(.2,1.5,abs(x-14.8))) * (1.-smoothstep(-8.,-5.,p.z));
  paint *= mix(vec3(.81,.89,.99),vec3(.26,.45,.67),clamp(shade,0.,1.));
  highlight *= .23;
`;

const engine = `
  float station = p.z + (x < 20. ? 13.99 : 5.72);
  float access = seam(station-1.13,.027) + seam(station-3.74,.024) + seam(station-5.27,.031);
  float band = smoothstep(3.71,3.76,station) * (1.-smoothstep(5.22,5.27,station));
  paint *= 1.-.54*access-.105*band;
  paint *= 1.-.52*smoothstep(1.8,5.9,station);
`;

const lacquer = `
  vec3 p=vSkin;
  float x=abs(p.x);
  vec3 n=inverseTransformDirection(normal,viewMatrix);
  vec3 v=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
  vec3 reflected=reflect(-v,n);
  float grazing=pow(1.-max(0.,dot(n,v)),3.);
  vec3 skyTint=mix(vec3(.10,.23,.42), vec3(.52,.77,1.), smoothstep(-.86,.18,reflected.y));
  float horizon = exp(-abs(reflected.y+.07)*9.);
  vec3 paint=diffuseColor.rgb;
  float polish=.05;
  float highlight=1.;
`;

const reflection = `
  // Blue ocean below, bright horizon, and a narrow strip of sunlight
  // reflected along the crown. Leave the aircraft markings saturated.
  float facing=smoothstep(-.65,.86,n.y);
  vec3 sky=skyTint*(.045+.18*grazing)+vec3(1.,.91,.75)*horizon*(.065+.16*grazing);
  float sunDot=max(0.,dot(reflected,normalize(vec3(-.76,.51,.40))));
  float sunStreak=pow(sunDot,32.)*.84 + pow(sunDot,210.)*3.4;
  float sheen=exp(-pow(abs(n.y-.94)*12.,2.)) * smoothstep(-.35,.52,n.x);
  outgoingLight=(outgoingLight - totalSpecular * (1.-highlight))
    * mix(vec3(.29,.48,.76),vec3(1.06,1.02,.98),facing)
    + (sky+vec3(1.,.69,.34)*(sunStreak+sheen*.26)*highlight) * (polish + paint.g*.77);
`;

// Keep the glTF UVs and base-colour artwork intact. Every material retains
// its PBR lighting and the two cutaway variants keep their own clip planes.
export function aircraftPaint(mat:MeshStandardMaterial, variant='outer'){
  const name=mat.name;
  const part=name.includes('fuselage') ? skin
    : name==='Wing enamel'||name==='Flap enamel'||name==='Spoiler enamel' ? wing
    : name.includes('cowling') ? engine : '';
  if(mat.map)mat.map.anisotropy=8;
  if(name.includes('enamel')){
    mat.roughness=part===wing?.35:.235;
    mat.metalness=part===wing?.31:.16;
  }else if(name.includes('edges')||name.includes('lips')){
    mat.roughness=.18;mat.metalness=.88;
  }else if(name.includes('Cockpit')){
    mat.roughness=.09;mat.metalness=.5;mat.color.set('#142938');
  }else if(name.includes('liner')||name==='Spinner'||name.includes('fan blades')){
    mat.envMapIntensity=.35;
    return;
  }else return;
  const previous=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=>name+variant;
  mat.onBeforeCompile=(shader,gl)=>{
    previous.call(mat,shader,gl);
    shader.vertexShader='varying vec3 vSkin;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSkin=position;');
    shader.fragmentShader=functions+shader.fragmentShader
      .replace('#include <lights_physical_fragment>', lacquer+part+'\ndiffuseColor.rgb=paint;\n#include <lights_physical_fragment>')
      .replace('#include <opaque_fragment>',reflection+'\n#include <opaque_fragment>');
  };
}
