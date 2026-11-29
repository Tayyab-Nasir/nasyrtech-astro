import * as T from 'three';
import layout from '../venue-layout.json';
import { Builder, canvas, map, out, point, sideHalf, sides, up, v } from './geometry';
import { fieldTexture, label, placeLabel, type Palette } from './materials';

export function field(world:T.Group,b:Builder,p:Palette) {
  const turf=new T.MeshStandardMaterial({map:fieldTexture(),color:'#d2d9c6',roughness:.87,metalness:0});
  const neutral=new T.DataTexture(new Uint8Array([112,98,63,255]),1,1);neutral.colorSpace=T.SRGBColorSpace;neutral.needsUpdate=true;
  const detail={value:neutral as T.Texture};
  turf.onBeforeCompile=shader=>{
    shader.uniforms.grassScan=detail;
    shader.fragmentShader=`uniform sampler2D grassScan;
      float pitchRect(vec2 p, vec2 halfSize) {vec2 q=abs(p)-halfSize;return length(max(q,0.0))+min(max(q.x,q.y),0.0);}
      float pitchLine(float signedD) {
        float pixel=max(fwidth(signedD),.001),halfWidth=max(.054,.21*pixel);
        float left=max(signedD-pixel*.5,-halfWidth),right=min(signedD+pixel*.5,halfWidth);
        return clamp((right-left)/pixel,0.,1.);
      }
      `+shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec2 grassUv=vMapUv*vec2(31.87251,46.21514);
      float fineGrass=dot(texture2D(grassScan,grassUv).rgb,vec3(.22,.70,.08));
      float secondGrass=dot(texture2D(grassScan,vec2(-grassUv.y,grassUv.x)*.49+vec2(.395,.22)).rgb,vec3(.22,.70,.08));
      float fleck=clamp((.58*fineGrass+.42*secondGrass-.134)*4.8,-.38,.43);
      diffuseColor.rgb*=1.0+fleck;
      vec2 turfP=(vMapUv-.5)*vec2(80.,116.), pp=abs(turfP);
      float chalk=pitchLine(pitchRect(turfP,vec2(34.,52.5)));
      chalk=max(chalk,pitchLine(turfP.y)*step(pp.x,34.));
      chalk=max(chalk,pitchLine(length(turfP)-9.15));
      chalk=max(chalk,pitchLine(pitchRect(vec2(turfP.x,pp.y-44.25),vec2(20.16,8.25))));
      chalk=max(chalk,pitchLine(pitchRect(vec2(turfP.x,pp.y-49.75),vec2(9.16,2.75))));
      vec2 pk=vec2(turfP.x,pp.y-41.5);
      chalk=max(chalk,pitchLine(length(pk)-9.15)*step(pp.y,36.));
      chalk=max(chalk,pitchLine(length(pp-vec2(34.,52.5))-1.)*step(pp.x,34.)*step(pp.y,52.5));
      float dotDistance=min(length(pk),length(turfP))-.113;
      chalk=max(chalk,1.-smoothstep(-.001,max(.001,fwidth(dotDistance)),dotDistance));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.77,.68)*(1.+.37*fleck),chalk*.92);
      `);
  };
  const pitch=new T.Mesh(new T.PlaneGeometry(80,116),turf);pitch.rotation.x=-Math.PI/2;pitch.position.y=.024;world.add(pitch);
  const grass=turf.map!;
  const asphalt=new T.Mesh(new T.PlaneGeometry(500,500),new T.MeshStandardMaterial({color:'#242b2d',roughness:.95}));
  asphalt.rotation.x=-Math.PI/2;asphalt.position.y=-.13;world.add(asphalt);
  const screen=label('BARCELONA   ·   REAL MADRID','','#172333','#e2d8bb');
  for(const s of sides) {
    const isSide=s==='west'||s==='east',half=isSide?49:31,dist=isSide?-3.5:-2.45,angle=Math.atan2(out[s].x,out[s].z);
    const inward=out[s].clone().negate();const count=isSide?10:6;
    for(let i=0;i<count;i++){
      const t=-half+(i+.5)*2*half/count,width=2*half/count-.12;
      if(s==='west' && (Math.abs(t)<7 || Math.abs(t)>8&&Math.abs(t)<23))continue;
      const center=point(s,t,dist,.59);
      b.box(p.housing,center,width,.9,.185,angle);
      b.box(p.cream,center.clone().add(v(0,.454,0)),width,.025,.19,angle);
      placeLabel(world,screen,center.clone().addScaledVector(inward,.11),inward,width-.20,.69);
      for(const side of [-1,1]){
        const z=point(s,t+side*(width/2-.5),dist+.38,.065);
        b.box(p.steel,z,.09,.06,.74,angle);
      }
    }
  }
  const goalWhite=new T.MeshStandardMaterial({color:"#e0e3e1",roughness:.51,metalness:.15});
  const net=new T.LineBasicMaterial({color:'#aeb7aa',transparent:true,opacity:.23,depthWrite:false}),lines:number[]=[];
  net.onBeforeCompile=shader=>{
    shader.vertexShader='varying float netRange;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nnetRange=length(mvPosition.xyz);');
    shader.fragmentShader='varying float netRange;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=1.-.80*smoothstep(22.,99.,netRange);');
  };
  const thread=(a:T.Vector3,b:T.Vector3)=>lines.push(...a.toArray(),...b.toArray());
  for(const s of [-1,1]) {
    const z=s*52.5, back=s*54.55;
    for(const x of [-3.66,3.66]){
      const standard=v(x,.02,z),bar=v(x,2.44,z),rear=v(x,1.98,back);
      b.tube(goalWhite,standard,bar,.057,14);b.tube(goalWhite,bar,rear,.038,8);
      b.beam(p.cream,rear,v(x,.06,back),.063);b.beam(p.cream,v(x,.06,back),standard,.047);
      for(let j=0;j<15;j++){
        const t=j/14, zz=z+(back-z)*t;
        thread(v(x,.06,zz),v(x,2.44-.46*t,zz));thread(v(x,t*2.44,z),v(x,t*1.98,back));
      }
    }
    b.tube(goalWhite,v(-3.66,2.44,z),v(3.66,2.44,z),.057,14);
    b.beam(p.cream,v(-3.66,.06,back),v(3.66,.06,back),.05);
    for(let j=0;j<=49;j++){const x=-3.66+7.32*j/49;thread(v(x,.04,back),v(x,1.98,back));thread(v(x,1.98,back),v(x,2.44,z));}
    for(let j=0;j<=13;j++){const y=1.98*j/13;thread(v(-3.66,y,back),v(3.66,y,back));}
    for(let j=0;j<=14;j++){const d=j/14;thread(v(-3.66,2.44-.46*d,z+(back-z)*d),v(3.66,2.44-.46*d,z+(back-z)*d));}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(lines,3));world.add(new T.LineSegments(g,net));
  for(const x of [-34,34])for(const z of [-52.5,52.5]){
    b.beam(p.cream,v(x,.025,z),v(x,1.48,z),.037);
    const flagGeom=new T.BufferGeometry().setFromPoints([v(x,1.47,z),v(x+.33,1.4,z+.07),v(x+.46,1.19,z+.13),v(x,1.17,z)]);
    flagGeom.setIndex([0,1,2,0,2,3]);flagGeom.computeVertexNormals();
    world.add(new T.Mesh(flagGeom,new T.MeshStandardMaterial({color:'#e6be54',side:T.DoubleSide,roughness:.76})));
  }
  for(const s of [-1,1]){
    const z=s*15.7;
    b.box(p.rubber,v(-37.95,.04,z),2.76,.07,12.3);
    b.box(p.green,v(-38.98,1.19,z),.095,2.3,12.2);
    b.box(p.dark,v(-38.13,2.47,z),2.05,.13,12.46);
    b.box(p.steel,v(-37.11,2.40,z),.049,.14,12.5);
    for(let i=-5;i<=5;i++) {
      b.box(p.green,v(-38.17,.47,z+i),.47,.11,.53);
      b.box(p.green,v(-38.43,.76,z+i),.105,.58,.53);
      b.box(p.dark,v(-38.2,.23,z+i),.1,.45,.1);
    }
    for(const k of [-6.05,0,6.05]){
      b.beam(p.warmSteel,v(-38.90,.08,z+k),v(-38.90,2.42,z+k),.066);
      b.beam(p.warmSteel,v(-38.91,2.42,z+k),v(-37.1,2.42,z+k),.066);
    }
    b.box(p.cream,v(-35.45,.043,z),.09,.023,14.0);
    for(const k of [-7,7])b.box(p.cream,v(-36.51,.043,z+k),2.17,.023,.085);
  }
  return {turf,grass,asphalt,detail,neutral};
}
export function tunnel(world:T.Group,b:Builder,p:Palette) {
  const start=-59.4,mouth=layout.tunnel.mouth[0],half=layout.tunnel.clearWidth/2,h=layout.tunnel.clearHeight;
  const y=0.055;
  b.quad(p.rubber,v(start,y,-half),v(start,y,half),v(mouth+1.9,y,half),v(mouth+1.9,y,-half),2,(mouth-start)/2);
  for(const sign of [-1,1]) {
    const z=sign*half;
    b.quad(p.concrete,v(start,y,z),v(mouth,y,z),v(mouth,h,z),v(start,h,z),(mouth-start)/3,h/3,.70);
    b.quad(p.green,v(start,.07,z-sign*.014),v(mouth,.07,z-sign*.014),v(mouth,1.05,z-sign*.014),v(start,1.05,z-sign*.014),6,1);
    b.box(p.amber,v((start+mouth)/2,1.047,z-sign*.031),mouth-start,.041,.028);
    b.tube(p.guard,v(start,.86,z-sign*.094),v(mouth-.2,.86,z-sign*.094),.029);
    b.tube(p.warmSteel,v(start,3.20,z-sign*.064),v(mouth,3.20,z-sign*.064),.037);
    for(let x=start+.72;x<mouth-.2;x+=1.82){
      b.tube(p.guard,v(x,.78,z),v(x,.86,z-sign*.093),.018);
      b.box(p.riser,v(x,2.05,z-sign*.015),.022,2.54,.019);
    }
    const line=sign===1?'WEST  STAND':'BARCELONA';
    placeLabel(world,label(line,'PLAYERS’ TUNNEL'),v(-43.15,1.98,z-sign*.025),v(0,0,-sign),2.67,.64);
    const doorX=sign>0?-47.8:-50.03;
    b.box(p.housing,v(doorX,1.23,z-sign*.05),1.32,2.46,.083);
    b.box(p.rubber,v(doorX,1.21,z-sign*.108),1.17,2.29,.052);
    b.box(p.warmSteel,v(doorX,.28,z-sign*.153),1.04,.38,.028);
    b.tube(p.guard,v(doorX-.3,1.13,z-sign*.170),v(doorX+.30,1.13,z-sign*.170),.025);
    placeLabel(world,label(sign>0?'HOME':'AWAY','','#293b34','#e2dcc6'),v(doorX,1.75,z-sign*.149),v(0,0,-sign),.47,.17);
  }
  b.quad(p.concrete,v(start,h,-half),v(start,h,half),v(mouth,h,half),v(mouth,h,-half),2,(mouth-start)/3,.58);
  const mat=label('CAMP  NOU','PITCH ACCESS');placeLabel(world,mat,v(mouth+.079,3.35,0),v(1,0,0),4.22,.55);
  b.box(p.concrete,v(mouth,3.67,0),.16,.46,half*2+.64);
  for(const sign of [-1,1]){
    b.box(p.dark,v(mouth+.03,1.75,sign*(half+.065)),.21,3.53,.18);
    b.box(p.amber,v(mouth+.15,1.78,sign*(half+.07)),.046,3.39,.041);
    b.box(p.amber,v((start+mouth)/2,.062,sign*(half-.29)),mouth-start,.015,.068);
  }
  const {el,ctx}=canvas(160,160),light=ctx.createRadialGradient(80,80,0,80,80,80);
  light.addColorStop(0,'rgba(255,209,145,.22)');light.addColorStop(.5,'rgba(255,215,163,.065)');light.addColorStop(1,'rgba(255,207,145,0)');
  ctx.fillStyle=light;ctx.fillRect(0,0,160,160);
  const reflection=new T.MeshBasicMaterial({map:map(el),transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  for(let x=start+1.45;x<mouth;x+=3.15){
    b.box(p.dark,v(x,h-.06,0),.235,.115,2.05);b.box(p.practical,v(x,h-.128,0),.144,.016,1.88);
    for(let k=-4;k<=4;k++)b.box(p.warmSteel,v(x,h-.145,k*.202),.181,.022,.021);
    for(const side of [-1,1])b.box(p.steel,v(x-.04,h-.18,side*2.08),.16,.035,.80);
    const glow=new T.Mesh(new T.PlaneGeometry(3.95,2.65),reflection);glow.rotation.x=-Math.PI/2;glow.position.set(x,.069,0);world.add(glow);
  }
  for(const sign of [-1,1]){
    b.beam(p.steel,v(start,3.31,sign*(half-.43)),v(mouth,3.31,sign*(half-.43)),.073,.092);
    for(let x=start+.6;x<mouth;x+=.85)b.beam(p.housing,v(x,3.31,sign*(half-.39)),v(x,3.44,sign*(half-.46)),.050);
  }
  const segment=(t:number)=>{const x=start+(mouth-start)*t;const light=new T.PointLight('#f9e5c2',14,7,2);light.position.set(x,3.1,0);return light;};
  const lamps=[segment(.36),segment(.65),segment(.85)];lamps.forEach(l=>{l.visible=false;world.add(l);});return lamps;
}
