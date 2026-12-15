import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { upholstery } from './upholstery';
import type { Cabin, Seat } from './inventory';

type Colour = THREE.ColorRepresentation;
type CrossSection = readonly [height: number, width: number, depth: number, offset?: number];
const Y_AXIS_TILT = 0.105;
const rotation = new THREE.Euler();
const transform = new THREE.Object3D();

/** Upholstery is lofted between superelliptic sections. A sewn chair has a
 * crowned top and a tapered waist, even in the overhead view. */
function loft(sections: CrossSection[], corners = 18, exponent = 4) {
  const positions: number[] = [], uvs: number[] = [], colours: number[] = [], indices: number[] = [];
  for (let j = 0; j < sections.length; j++) {
    const [y, width, depth, offset = 0] = sections[j];
    for (let i = 0; i <= corners; i++) {
      const angle = 2 * Math.PI * i / corners;
      const c = Math.cos(angle), s = Math.sin(angle);
      positions.push(.5 * width * Math.sign(c) * Math.pow(Math.abs(c), 2 / exponent),
        y, .5 * depth * Math.sign(s) * Math.pow(Math.abs(s), 2 / exponent) + offset);
      uvs.push(i / corners, y + .5);
      const shade=.72+.27*Math.pow(Math.max(0,y+.5),.59);
      colours.push(shade,shade,shade);
      if (j === sections.length - 1 || i === corners) continue;
      const a = j * (corners + 1) + i, b = a + corners + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  for (const top of [false, true]) {
    const row = top ? sections.length - 1 : 0;
    const [y, , , offset = 0] = sections[row], start = row * (corners + 1);
    const center = positions.length / 3;
    positions.push(0, y + (top ? .012 : -.012), offset);
    uvs.push(.5,.5);
    const capLight=top?1:.73;
    colours.push(capLight,capLight,capLight);
    // Independent cap UVs keep woven or leather grain running across the cushion.
    for (let i = 0; i <= corners; i++) {
      const p = (start + i) * 3, x = positions[p], z = positions[p + 2];
      positions.push(x, y, z); uvs.push(.5 + x,.5 + z - offset);
      const edgeLight=top?.94:.73;
      colours.push(edgeLight,edgeLight,edgeLight);
      if (i === corners) continue;
      const a = center + 1 + i;
      if (top) indices.push(center,a + 1,a); else indices.push(center,a,a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs,2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours,3));
  g.setIndex(indices); g.computeVertexNormals();
  return g;
}

function shoulderLine(first:boolean) {
  const p=new THREE.Path();
  if (first) {
    p.moveTo(.63,1.47);p.quadraticCurveTo(.63,1.53,.55,1.53);
    p.lineTo(.02,1.53);p.bezierCurveTo(-.42,1.53,-.55,1.40,-.74,1.38);
    p.quadraticCurveTo(-.94,1.37,-.94,1.25);
  } else {
    p.moveTo(.63,1.22);p.quadraticCurveTo(.63,1.29,.55,1.29);
    p.lineTo(.31,1.29);p.bezierCurveTo(.04,1.29,-.12,1.01,-.39,.95);
    p.bezierCurveTo(-.66,.88,-.88,.89,-.93,.79);
  }
  return p.getPoints(12);
}

function sideProfile(first: boolean) {
  // Shape coordinates are longitudinal and vertical. The moulding is extruded
  // across the cabin so the curved shoulder is part of its silhouette.
  const p = new THREE.Shape();
  p.moveTo(-.94,.08); p.lineTo(.54,.08); p.quadraticCurveTo(.63,.08,.63,.18);
  for(const point of shoulderLine(first)) p.lineTo(point.x,point.y);
  p.lineTo(-.94,.14); p.quadraticCurveTo(-.94,.08,-.87,.08); p.closePath();
  const g = new THREE.ExtrudeGeometry(p,{depth:.055,bevelEnabled:true,bevelThickness:.012,bevelSize:.011,bevelSegments:3,curveSegments:8,steps:1});
  g.translate(0,0,-.0275); g.rotateY(-Math.PI / 2); return g;
}

function shellLip(first: boolean) {
  const curve = new THREE.CatmullRomCurve3(shoulderLine(first).map(p=>new THREE.Vector3(0,p.y+.018,p.x)));
  return new THREE.TubeGeometry(curve,40,.010,6,false);
}

function cushionWelt() {
  const path:THREE.Vector3[]=[];
  for(let k=0;k<24;k++) {
    const a=Math.PI*2*k/24, x=Math.cos(a),z=Math.sin(a);
    path.push(new THREE.Vector3(.495*Math.sign(x)*Math.sqrt(Math.abs(x)),0,.495*Math.sign(z)*Math.sqrt(Math.abs(z))));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path,true),32,.008,4,true);
}

function roundedOutline(rx:number,ry:number) {
  const s=new THREE.Shape(), left=-.5,right=.5,bottom=-.5,top=.5;
  s.moveTo(left+rx,bottom);s.lineTo(right-rx,bottom);
  s.quadraticCurveTo(right,bottom,right,bottom+ry);s.lineTo(right,top-ry);
  s.quadraticCurveTo(right,top,right-rx,top);s.lineTo(left+rx,top);
  s.quadraticCurveTo(left,top,left,top-ry);s.lineTo(left,bottom+ry);
  s.quadraticCurveTo(left,bottom,left+rx,bottom);s.closePath();return s;
}

function polishedPanel(rx:number,ry:number) {
  const g=new THREE.ExtrudeGeometry(roundedOutline(rx,ry),{depth:.82,bevelEnabled:true,
    bevelSize:.006,bevelThickness:.09,bevelSegments:2,curveSegments:6,steps:1});
  g.translate(0,0,-.41);return g;
}

function glassFace() {
  const g=new THREE.ShapeGeometry(roundedOutline(.045,.078),6);
  const pos=g.getAttribute('position'),uv=g.getAttribute('uv');
  for(let i=0;i<pos.count;i++) uv.setXY(i,pos.getX(i)+.5,pos.getY(i)+.5);
  return g;
}

/** A forward-facing textile panel with shaped shoulders and thigh-to-shoulder
 * relief. Planar UVs keep the quilting upright on the sewn face. */
function backInsert(quilted:boolean) {
  const geometry = new THREE.PlaneGeometry(1,1,24,24),colours:number[]=[];
  const position = geometry.getAttribute('position');
  for(let i=0;i<position.count;i++) {
    const u=position.getX(i),v=position.getY(i),t=v+.5;
    const shoulder=.86+.14*Math.sin(Math.PI*t)**.7;
    const width=shoulder*(1-.065*Math.exp(-((t-.57)**2)/.045));
    const edge=Math.max(0,1-(Math.abs(2*u)**5+Math.abs(2*v)**8));
    const bolster=.28*Math.exp(-((Math.abs(u)-.36)**2)/.008);
    const lumbar=.23*Math.exp(-((t-.24)**2)/.036);
    const a=(u+v+1)*3,b=(u-v)*3;
    const stitchDistance=Math.min(Math.abs(a-Math.round(a)),Math.abs(b-Math.round(b)));
    const relief=quilted ? .046*Math.sin(Math.min(stitchDistance/.31,1)*Math.PI*.5)
      : .025*Math.exp(-((Math.abs(u)-.31)**2)/.010);
    position.setXYZ(i,-u*width,v,(-.14-bolster-lumbar-.14*Math.cos(u*Math.PI)-relief)*edge);
    const shade=.985-.15*Math.abs(2*u)**3-.15*(.5-v)**3;
    colours.push(shade,shade,shade);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  geometry.computeVertexNormals();
  return geometry;
}

function beltWebbing() {
  // One continuous strip with a gentle twist across the seat pan. The outer
  // ends tuck under the cushion and the tongue lies flat at its centre.
  const positions:number[]=[],uvs:number[]=[],colours:number[]=[],indices:number[]=[];
  const edges=[-1,-.92,-.80,.80,.92,1],shade=[.64,1,.81,.81,1,.64],stride=edges.length;
  for(let i=0;i<=14;i++){
    const t=i/14,arch=Math.sin(t*Math.PI),drop=.85*Math.pow(Math.abs(2*t-1),10);
    edges.forEach((side,k)=>{
      positions.push(t-.5,arch*.35-drop+.065*side*Math.sin(2*Math.PI*t),.5*side+.34*Math.sin(1.75*Math.PI*t));
      uvs.push(t*2,(side*.5+.5)*.28);colours.push(shade[k],shade[k],shade[k]);
      if(i>0&&k<stride-1){const a=(i-1)*stride+k;indices.push(a,a+1,a+stride,a+1,a+stride+1,a+stride);}
    });
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}

function lumbarPillow(){
  const p:number[]=[],uv:number[]=[],col:number[]=[],ix:number[]=[];
  const horizontal=24,vertical=16,stride=horizontal+1;
  for(const front of [true,false]){
    const start=p.length/3;
    for(let j=0;j<=vertical;j++)for(let i=0;i<=horizontal;i++){
      const u=i/horizontal,v=j/vertical,x=u-.5,y=v-.5;
      const sx=Math.sin(u*Math.PI),sy=Math.sin(v*Math.PI);
      const puff=(Math.max(0,sx*sy))**.56;
      // A softly pinched seam and diagonal compression folds at the corners.
      const corner=(1-sx)*(1-sy),crease=corner*Math.cos((Math.abs(x)*2.6-Math.abs(y))*24);
      p.push(x*(1-.09*sy),y*(1-.12*sx), (front?-1:1)*(.021+.46*puff+.044*crease));
      uv.push(u,v);const shade=.84+.16*puff-.07*corner;col.push(shade,shade,shade);
      if(i<horizontal&&j<vertical){const a=start+j*stride+i;
        if(front)ix.push(a,a+stride,a+1,a+1,a+stride,a+stride+1);
        else ix.push(a,a+1,a+stride,a+1,a+stride+1,a+stride);}
    }
  }
  // Join the two faces along the narrow sewn flange.
  const back=stride*(vertical+1);
  const edge=[...Array.from({length:stride},(_,i)=>i),...Array.from({length:vertical},(_,i)=>(i+1)*stride+horizontal),
    ...Array.from({length:horizontal},(_,i)=>vertical*stride+horizontal-i-1),...Array.from({length:vertical-1},(_,i)=>(vertical-i-1)*stride)];
  for(let i=0;i<edge.length;i++){const a=edge[i],b=edge[(i+1)%edge.length];ix.push(a,b,back+a,b,back+b,back+a);}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();return g;
}

function orchidArrangement(){
  const p:number[]=[],uv:number[]=[],col:number[]=[],ix:number[]=[];
  function vertex(x:number,y:number,z:number,c:THREE.Color){
    p.push(x,y,z);uv.push(0,0);col.push(c.r,c.g,c.b);return p.length/3-1;
  }
  const green=new THREE.Color('#536642'),ivory=new THREE.Color('#f5ead9'),pink=new THREE.Color('#c48e83'),lip=new THREE.Color('#a14e58');
  function stem(points:THREE.Vector3[],radius:number){
    const tube=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),10,radius,5,false);
    const pos=tube.getAttribute('position'),start=p.length/3;
    for(let i=0;i<pos.count;i++)vertex(pos.getX(i),pos.getY(i),pos.getZ(i),green);
    for(const index of tube.getIndex()!.array)ix.push(start+index);
    tube.dispose();
  }
  const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
  stem([v(0,0,0),v(.003,.095,.003),v(.020,.184,.014),v(.061,.270,.017),v(.100,.282,.013)],.0022);
  stem([v(0,0,0),v(-.021,.082,.013),v(-.041,.165,.016),v(-.065,.201,.002)],.0019);
  function petal(cx:number,cy:number,cz:number,a:number,length:number,width:number,inside:boolean){
    const from=p.length/3;
    for(let i=0;i<=6;i++)for(let j=0;j<=4;j++){
      const t=i/6,s=j/2-1,rad=length*t,wing=width*Math.sin(Math.PI*t)**.68*s;
      const depth=-length*(.48*Math.sin(t*Math.PI*.91)-.15*t)+.004*s*s;
      const c=(inside?lip:pink).clone().lerp(ivory,inside?.25*t:.46+.53*t);
      vertex(cx+rad*Math.cos(a)-wing*Math.sin(a),cy+rad*Math.sin(a)+wing*Math.cos(a),cz+depth,c);
      if(i<6&&j<4){const k=from+i*5+j;ix.push(k,k+5,k+1,k+1,k+5,k+6);}
    }
  }
  for(const [cx,cy,cz,scale] of [[.029,.196,.017,.85],[.060,.249,.010,1],[.096,.278,.012,.76],[-.049,.167,.014,.74],[-.068,.202,.003,.83]]){
    for(let i=0;i<5;i++)petal(cx,cy,cz,i*2*Math.PI/5+.17,.036*scale,.017*scale,false);
    for(let i=0;i<3;i++)petal(cx,cy,cz-.010,i*2*Math.PI/3-.70,.014*scale,.006*scale,true);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();return g;
}

function pocketFace() {
  const g=new THREE.PlaneGeometry(1,1,10,5),p=g.getAttribute('position');
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),arch=1-4*x*x;
    p.setXYZ(i,x,y-.10*arch*(y+.5),arch*(.30+.50*(y+.5)));
  }
  g.computeVertexNormals();return g;
}

function coachHeadrest(){
  // Cloth and leather meet on the very same surface. Building each region
  // from a common rim keeps the hem clean at the closest camera distance.
  const p:number[]=[],uv:number[]=[],base:number[]=[],cover:number[]=[];
  const span=24,wrap=28,frontSegments=13;
  for(let i=0;i<=span;i++)for(let j=0;j<=wrap;j++){
    const x=i/span-.5,nx=2*Math.abs(x);
    const radius=Math.pow(Math.max(0,1-nx**3.4),.43);
    const hem=-1.97+.11*Math.cos(x*2*Math.PI),end=1.16;
    const theta=j<=frontSegments?THREE.MathUtils.lerp(hem,end,j/frontSegments)
      :THREE.MathUtils.lerp(end,hem+2*Math.PI,(j-frontSegments)/(wrap-frontSegments));
    const sn=Math.sin(theta),cs=Math.cos(theta);
    const y=.5*radius*Math.sign(cs)*Math.abs(cs)**.74-.045*nx*nx;
    const z=.50*radius*Math.sign(sn)*Math.abs(sn)**.77-.23*nx**2.7;
    p.push(x,y,z);uv.push(i/span,j/wrap);
    if(i===span||j===wrap)continue;
    const a=i*(wrap+1)+j,b=a+wrap+1;
    const target=i>=4&&i<20&&j<frontSegments?cover:base;
    target.push(a,a+1,b,a+1,b+1,b);
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute('position',new THREE.Float32BufferAttribute(p,3));shape.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  // Smooth the normals *before* splitting the draw groups at the hem.
  shape.setIndex([...base,...cover]);shape.computeVertexNormals();
  const full=shape.clone(),body=shape.clone();body.setIndex(base);shape.setIndex(cover);
  return {full,body,cover:shape};
}

function buckleFrame(){
  const outline=roundedOutline(.105,.15),hole=new THREE.Path();
  hole.moveTo(-.350,-.24);hole.lineTo(-.350,.24);hole.quadraticCurveTo(-.350,.31,-.27,.31);
  hole.lineTo(.20,.31);hole.quadraticCurveTo(.27,.31,.27,.24);hole.lineTo(.27,-.24);
  hole.quadraticCurveTo(.27,-.31,.19,-.31);hole.lineTo(-.27,-.31);hole.quadraticCurveTo(-.350,-.31,-.350,-.24);
  outline.holes.push(hole);
  const g=new THREE.ExtrudeGeometry(outline,{depth:.58,bevelSize:.022,bevelThickness:.18,bevelSegments:2,curveSegments:4,steps:1});
  g.translate(0,0,-.29);g.rotateX(-Math.PI/2);return g;
}

function lampShade() {
  const p:number[]=[],uv:number[]=[],ix:number[]=[];
  const rings=[[.38,-.50],[.49,-.46],[.50,-.38],[.36,.40],[.32,.49]];
  for(let j=0;j<rings.length;j++)for(let i=0;i<=96;i++){
    const angle=i*Math.PI/48, radius=rings[j][0]*(i%2===0?.97:1.025);
    p.push(radius*Math.cos(angle),rings[j][1],radius*Math.sin(angle));uv.push(i/96,j/(rings.length-1));
    if(i<96&&j<rings.length-1){const a=j*97+i;ix.push(a,a+97,a+1,a+1,a+97,a+98);}
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(ix);g.computeVertexNormals();return g;
}

// With the tray stowed, its broad molded back and the indented finger recess
// face the passenger. A continuous surface keeps the highlight across them.
function stowedTray() {
  const front=new THREE.PlaneGeometry(1,1,30,16);
  const positions=front.getAttribute('position');
  const colors:number[]=[];
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),y=positions.getY(i);
    const round=.5*Math.min(1,Math.max(0,(.50-Math.abs(y))/.09))**.5;
    const width=.92+.08*round;
    const edge=Math.max(0,1-(Math.abs(x)*2)**10)*Math.max(0,1-(Math.abs(y)*2)**8);
    const well=Math.exp(-((Math.abs(x)/.21)**4)-(((y-.29)/.093)**2));
    positions.setXYZ(i,x*width,y-.021*Math.abs(2*x)**5,.04+edge*.58-well*.47);
    const shade=.86+edge*.14-well*.16;
    colors.push(shade,shade,shade);
  }
  front.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  front.computeVertexNormals();return front;
}

function vessel(profile:number[][]) {
  return new THREE.LatheGeometry(profile.map(([radius,y])=>new THREE.Vector2(radius,y)),32);
}

const coachHead=coachHeadrest();
const geometries = {
  cushion: loft([[-.48,.86,.88],[-.38,.98,.96],[-.08,1,1],[.30,.99,.99],[.45,.90,.94],[.48,.64,.76]],20),
  back: loft([[-.49,.83,.77],[-.40,.95,.94],[-.23,1,1],[.02,.91,.91],[.25,.91,.86],[.41,.96,.80],[.49,.81,.68]],20),
  head:coachHead.full,
  arm:loft([[-.49,.65,.83],[-.32,.93,.96],[.09,1,1],[.31,.96,.98],[.43,.82,.92],[.49,.54,.78]],24,3.2),
  armCarrier:loft([[-.49,.66,.64,.035],[-.30,.83,.75,.02],[.13,.94,.93],[.43,1,1],[.49,.91,.96]],20,3.0),
  wing: loft([[-.47,.60,.57],[-.35,.90,.88],[-.12,1,1],[.18,.92,.94],[.39,.75,.78],[.48,.44,.45]],12,2.8),
  shell: loft([[-.49,.68,.68],[-.41,.88,.88],[-.15,.97,.98],[.21,1,1],[.42,.96,.93],[.49,.83,.81]],18),
  coachShell:loft([[-.49,.74,.61],[-.45,.86,.80],[-.30,.95,.91],[-.05,.98,.98],
    [.18,1,1],[.33,.99,.98],[.42,.945,.90],[.47,.839,.74],[.49,.72,.59]],32,4.2),
  wrapped: new RoundedBoxGeometry(1,1,1,1,.10),
  hardware: new RoundedBoxGeometry(1,1,1,1,.075),
  box: new THREE.BoxGeometry(1,1,1),
  plane: new THREE.PlaneGeometry(1,1),
  screen:glassFace(),bezel:polishedPanel(.065,.11),table:polishedPanel(.15,.038).rotateX(-Math.PI/2),
  monument:polishedPanel(.056,.041),sideInset:polishedPanel(.050,.11).rotateY(-Math.PI/2),
  round: new THREE.CylinderGeometry(.5,.5,1,16),
  trayFace:stowedTray(),
  glassCup:vessel([[0,0],[.35,0],[.389,.035],[.486,.97],[.484,1],[.449,1],[.351,.09],[0,.09]]),
  carafe:vessel([[0,0],[.36,0],[.458,.026],[.48,.09],[.49,.55],[.472,.62],[.32,.706],[.212,.786],[.201,.97],[.21,.99],[.21,1],[.169,1],[.167,.78],[.417,.595],[.425,.10],[0,.067]]),
  insert:backInsert(true),coachInsert:backInsert(false),belt:beltWebbing(),headBody:coachHead.body,cover:coachHead.cover,buckle:buckleFrame(),pocket:pocketFace(),lamp:lampShade(),
  pillow:lumbarPillow(),flowers:orchidArrangement(),
  vase:new THREE.LatheGeometry([new THREE.Vector2(0,0),new THREE.Vector2(.027,0),new THREE.Vector2(.036,.008),new THREE.Vector2(.042,.044),
    new THREE.Vector2(.037,.073),new THREE.Vector2(.016,.100),new THREE.Vector2(.017,.120),new THREE.Vector2(.013,.120)],24),
  firstPanel: sideProfile(true), businessPanel: sideProfile(false),
  firstRail: shellLip(true), businessRail: shellLip(false),
  welt: cushionWelt(),
  distantPad:loft([[-.48,.85,.86],[-.25,1,1],[.31,.98,.97],[.49,.76,.78]],10),
  distantBack:loft([[-.49,.78,.70],[-.29,.98,.96],[.28,.95,.93],[.49,.78,.67]],10),
};

for(const g of Object.values(geometries)) {
  if (g.getAttribute('color')) continue;
  const white = new Float32Array(g.getAttribute('position').count*3); white.fill(1);
  g.setAttribute('color',new THREE.BufferAttribute(white,3));
}

function feather(light: boolean) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d')!, ramp = c.createRadialGradient(32,32,0,32,32,32);
  const rgb = light ? '255,194,101' : '21,16,15';
  ramp.addColorStop(0,'rgba('+rgb+','+(light ? .75 : .56)+')');
  ramp.addColorStop(.50,'rgba('+rgb+','+(light ? .27 : .35)+')'); ramp.addColorStop(1,'rgba('+rgb+',0)');
  c.fillStyle=ramp;c.fillRect(0,0,64,64);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace=THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
    toneMapped:false,blending:light ? THREE.AdditiveBlending : THREE.NormalBlending});
}

function displayGlass() {
  // Reflections move with the passenger, independent of the emissive display.
  return new THREE.MeshStandardMaterial({color:'#344254',roughness:.13,metalness:.47,
    transparent:true,opacity:.112,envMapIntensity:2.65,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
}

function inlay(kind:'suite'|'seat'|'vent'){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=128;
  const c=canvas.getContext('2d')!;
  if(kind==='vent'){
    c.fillStyle='#393d40';
    for(let i=0;i<22;i++){
      c.beginPath();c.roundRect(6+i*34,16,18,96,9);c.fill();
    }
  }else{
    const suite=kind==='suite', ink=c.createLinearGradient(0,5,0,118);
    ink.addColorStop(0,suite?'#eed09b':'#535a66');
    ink.addColorStop(.48,suite?'#fff2ca':'#404650');
    ink.addColorStop(1,suite?'#c18a45':'#282d30');
    c.fillStyle=ink;c.textAlign='center';c.font='bold 112px Georgia, serif';
    c.fillText('Emirates',384,102);
    for(const x of [6,634]){
      c.fillRect(x,66,128,3);
      c.fillRect(x+20,74,88,2);
    }
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  return new THREE.MeshStandardMaterial({map,transparent:true,depthWrite:false,
    roughness:kind==='suite'?.31:.58,metalness:kind==='suite'?.42:.06});
}

function printedFace(kind:'card'|'controls') {
  const card=kind==='card', canvas=document.createElement('canvas');
  canvas.width=card?256:160;canvas.height=card?256:256;
  const c=canvas.getContext('2d')!,w=canvas.width,h=canvas.height;
  if(card){
    c.fillStyle='#e6e2d5';c.fillRect(0,0,w,h);
    c.fillStyle='#752f34';c.fillRect(0,0,w,56);
    c.fillStyle='#faf3e5';c.font='bold 25px Arial';c.fillText('A380',12,38);
    c.textAlign='right';c.font='13px Arial';c.fillText('SAFETY  /  01',w-12,35);c.textAlign='left';
    c.strokeStyle='#647274';c.lineWidth=2.5;
    c.beginPath();c.moveTo(132,65);c.lineTo(137,116);c.lineTo(220,160);c.lineTo(220,166);c.lineTo(136,141);
    c.lineTo(134,191);c.lineTo(152,204);c.lineTo(151,208);c.lineTo(128,201);c.lineTo(107,208);c.lineTo(106,204);
    c.lineTo(123,190);c.lineTo(121,142);c.lineTo(36,166);c.lineTo(36,159);c.lineTo(122,116);c.closePath();c.stroke();
    c.fillStyle='#86999a';for(let i=0;i<3;i++)c.fillRect(15,215+i*8,w-32-i*30,2);
  }else{
    const glass=c.createLinearGradient(0,0,w,h);glass.addColorStop(0,'#324248');glass.addColorStop(1,'#111c25');c.fillStyle=glass;c.fillRect(0,0,w,h);
    c.fillStyle='#f6dfad';c.fillRect(15,23,23,3);c.font='13px Arial';c.fillText('SEAT',16,47);
    c.strokeStyle='#d7dfde';c.lineWidth=3;c.lineCap='round';c.lineJoin='round';
    for(let i=0;i<3;i++){
      const y=76+i*60;c.beginPath();c.roundRect(12,y-10,136,46,7);c.strokeStyle='#5d7179';c.lineWidth=1.5;c.stroke();
      c.strokeStyle='#e4d4ab';c.lineWidth=3;c.beginPath();c.moveTo(26,y+1);c.lineTo(33+i*4,y+19);c.lineTo(51,y+19);c.lineTo(56,y+27);c.stroke();
      c.fillStyle='#bdcfce';c.font='12px Arial';c.fillText(['Upright','Relax','Flat'][i],70,y+16);
    }
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return card ? new THREE.MeshStandardMaterial({map,roughness:.84}) : new THREE.MeshBasicMaterial({map,toneMapped:false});
}

function pocketWeave(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const c=canvas.getContext('2d')!;c.strokeStyle='#ebf0f3';c.lineWidth=2.8;
  for(let x=-64;x<=128;x+=16)for(const side of [-1,1]){
    c.beginPath();c.moveTo(x,0);c.lineTo(x+64*side,64);c.stroke();
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(6,2);
  return new THREE.MeshStandardMaterial({map,alphaTest:.38,roughness:.92});
}

/** The real sockets and push-buttons share a single UV plane. At a passenger's
 * viewing distance their engraved markings belong to the part's texture. */
function serviceStrip() {
  const canvas=document.createElement('canvas');canvas.width=704;canvas.height=104;
  const c=canvas.getContext('2d')!;
  const anodised=c.createLinearGradient(0,0,0,104);
  anodised.addColorStop(0,'#838b89');anodised.addColorStop(.09,'#455051');anodised.addColorStop(.8,'#303c3e');anodised.addColorStop(1,'#536162');
  c.fillStyle=anodised;c.fillRect(0,0,704,104);
  for(let row=0;row<5;row++)for(let col=0;col<15;col++){
    const x=23+col*8+(row%2)*4,y=34+row*8;
    c.fillStyle='#788382';c.fillRect(x,y+1,3,4);c.fillStyle='#202e30';c.fillRect(x,y,3,3);
  }
  c.strokeStyle='#a6b1ac';c.lineWidth=2;
  c.strokeRect(173,40,66,23);c.fillStyle='#142124';c.fillRect(176,43,60,17);
  c.fillStyle='#a4aaa0';c.fillRect(182,51,46,5);
  c.beginPath();c.arc(289,52,11,0,Math.PI*2);c.fillStyle='#111d21';c.fill();c.stroke();
  c.textAlign='center';c.fillStyle='#cad0c7';c.font='12px Arial';
  c.fillText('USB',206,84);c.fillText('AUDIO',289,84);
  for(let i=0;i<3;i++){
    const x=391+65*i;
    c.fillStyle='#354143';c.strokeStyle='#7b8784';
    c.beginPath();c.roundRect(x,23,48,54,10);c.fill();c.stroke();
    c.strokeStyle='#d8ddce';c.lineWidth=2.7;c.beginPath();
    if(i<2){c.moveTo(x+15,50);c.lineTo(x+33,50);if(i===1){c.moveTo(x+24,41);c.lineTo(x+24,59);}}
    else {c.arc(x+24,51,9,-.92,Math.PI*1.31);c.moveTo(x+24,35);c.lineTo(x+24,49);}
    c.stroke();
  }
  c.fillStyle='#bad2ab';c.beginPath();c.arc(646,48,4,0,Math.PI*2);c.fill();
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return new THREE.MeshStandardMaterial({map,roughness:.44,metalness:.25});
}

function perforatedMetal() {
  const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;
  const c=canvas.getContext('2d')!;c.fillStyle='#b3aba0';c.fillRect(0,0,64,64);
  for(let row=-1;row<=4;row++)for(let col=-1;col<=4;col++){
    const x=col*16+8*(row&1),y=row*16;
    c.beginPath();c.arc(x,y+1,3.3,0,Math.PI*2);c.fillStyle='#dfd6c3';c.fill();
    c.beginPath();c.arc(x,y,3.1,0,Math.PI*2);c.fillStyle='#48453f';c.fill();
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(3,17);map.anisotropy=4;
  return new THREE.MeshStandardMaterial({map,metalness:.51,roughness:.38});
}

function moldedGrain() {
  // Fine, isotropic stipple like the tooling grain on a molded tray table.
  const size=128,bytes=new Uint8Array(size*size);
  let seed=76183;
  for(let i=0;i<bytes.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    bytes[i]=Math.round(100+(seed/4294967296)*55);
  }
  const grain=new THREE.DataTexture(bytes,size,size,THREE.RedFormat);
  grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.repeat.set(4,5);
  grain.generateMipmaps=true;grain.minFilter=THREE.LinearMipmapLinearFilter;grain.magFilter=THREE.LinearFilter;
  grain.needsUpdate=true;return grain;
}

function makeMaterials() {
  const standard = (roughness:number,metalness=0) => new THREE.MeshStandardMaterial({color:'white',roughness,metalness,vertexColors:true});
  return {
    ...upholstery,
    safety:printedFace('card'), controls:printedFace('controls'), net:pocketWeave(),
    sockets:serviceStrip(), grille:perforatedMetal(), vent:inlay('vent'),
    signature:inlay('suite'), imprint:inlay('seat'),
    light:new THREE.MeshBasicMaterial({color:new THREE.Color('#ffdf9c').multiplyScalar(2.4)}),
    drinkGlass:new THREE.MeshPhysicalMaterial({color:'#d6e6e8',transparent:true,opacity:.31,depthWrite:false,
      metalness:.12,roughness:.10,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:1.7,side:THREE.DoubleSide}),
    petals:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72,side:THREE.DoubleSide}),
    satin:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.23,metalness:.77,envMapIntensity:1.45}),
    shell:new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.42,clearcoat:.24,clearcoatRoughness:.32,
      bumpMap:moldedGrain(),bumpScale:.0019}), rubber:standard(.87), metal:standard(.235,.74),
    lamp:new THREE.MeshStandardMaterial({color:'#ffe4b9',emissive:'#ffc574',emissiveIntensity:1.02,roughness:.84,side:THREE.DoubleSide}),
    pool:feather(true), shadow:feather(false), glass:displayGlass(),
  };
}
let materials:ReturnType<typeof makeMaterials> | undefined;
type Swatches = ReturnType<typeof makeMaterials>;

/** One draw per shared geometry/material, independent of the row count. */
class Parts {
  private batches = new Map<string,{geo:THREE.BufferGeometry;mat:THREE.Material;matrices:THREE.Matrix4[];colours:Colour[]}>();
  put(geo:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number,
      width:number,height:number,depth:number,tint:Colour='white',rx=0,ry=0,rz=0) {
    const key = geo.uuid+mat.uuid;
    let batch = this.batches.get(key);
    if (!batch) { batch={geo,mat,matrices:[],colours:[]}; this.batches.set(key,batch); }
    transform.position.set(x,y,z); rotation.set(rx,ry,rz); transform.quaternion.setFromEuler(rotation);
    transform.scale.set(width,height,depth); transform.updateMatrix();
    batch.matrices.push(transform.matrix.clone()); batch.colours.push(tint);
  }
  finish() {
    const group = new THREE.Group(), colour = new THREE.Color();
    for (const {geo,mat,matrices,colours} of this.batches.values()) {
      const mesh = new THREE.InstancedMesh(geo,mat,matrices.length);
      for (let i=0;i<matrices.length;i++) { mesh.setMatrixAt(i,matrices[i]); mesh.setColorAt(i,colour.set(colours[i])); }
      mesh.castShadow=!mat.transparent&&!(mat instanceof THREE.MeshBasicMaterial);
      mesh.receiveShadow=!mat.transparent;mesh.computeBoundingSphere();group.add(mesh);
    }
    return group;
  }
}

type Placement = (geo:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number,
  width:number,height:number,depth:number,tint?:Colour,rx?:number,ry?:number,rz?:number) => void;

function chair(put:Placement,m:Swatches,seat:Seat,w:number) {
  const g=geometries, kind=seat.cabin.id, first=kind==='first', business=kind==='business';
  const pod=first||business, club=kind==='premium', coach=kind==='economy';
  const skin=coach?m.cloth:m.leather;
  const outer=first?'#b69373':business?'#7e5454':club?'#b38f73':'#192c47';
  const face=first?'#f1ddbb':business?'#d1ada2':club?'#dfb98d':'#3a5978';
  const head=first?'#deb991':business?'#6b3443':club?'#a27352':'#2b4664';
  const binding=seat.available?'#c69c61':coach?'#526272':'#a38c70';
  const arms=first?'#826d5b':business?'#705c55':club?'#786c5f':'#39444b';
  const d=pod?.61:club?.53:.46;
  put(g.plane,m.shadow,0,.008,-.005,w+.32,seat.cabin.pitch*.91,1,'white',-Math.PI/2);
  put(g.hardware,m.shell,0,.285,.048,w*.84,.19,d*.94,'#393c3f');
  for(const side of [-1,1]){
    put(g.hardware,m.metal,side*w*.35,.15,.11,.046,.26,.18,'#949491',-.15);
    put(g.hardware,m.rubber,side*w*.35,.036,.035,.085,.050,.45,'#303437');
  }
  // A raised centre pad sits inside the firmer ring of the pan; the separate
  // welt follows the contour and catches glancing light in the cabin map.
  put(g.cushion,skin,0,.477,-.028,w,.162,d,outer);
  put(g.cushion,skin,0,.540,-.052,w*.81,.056,d*.78,face);
  put(g.welt,m.leather,0,.497,-.028,w,.58,d,binding);
  put(g.back,skin,0,.925,.235,w*.99,.803,.196,outer,Y_AXIS_TILT);
  put(g.back,skin,0,.923,.152,w*.77,.625,.104,face,Y_AXIS_TILT);
  put(coach?g.coachInsert:g.insert,coach?m.cloth:m.quilt,0,.927,.099,w*.73,.608,.090,face,Y_AXIS_TILT);
  for(const side of [-1,1]){
    put(g.wing,skin,side*w*.403,.963,.159,w*.177,.58,.184,outer,.085,side*.095,side*.030);
    put(g.armCarrier,m.shell,side*(w/2+.018),.618,.036,pod?.077:.043,.197,d*.83,'#434645');
    put(g.arm,pod||club?m.leather:m.rubber,side*(w/2+.018),.729,-.015,pod?.099:club?.081:.052,.069,d*.94,arms);
    put(g.arm,m.metal,side*(w/2+.018),.699,-.011,pod?.087:club?.074:.045,.012,d*.89,'#aaa192');
  }
  if(pod){
    put(g.head,skin,0,1.254,.192,w*.90,.302,.218,head,.085);
  }else{
    put(g.headBody,skin,0,1.266,.192,w*.914,.280,.192,head,.07);
    put(g.cover,m.cloth,0,1.266,.192,w*.914,.280,.192,club?'#f8e4c7':seat.row%3===0?'#abbac4':'#d3d8d6',.07);
  }
  if(pod)put(g.pillow,first?m.brocade:m.cloth,-w*.057,.742,.016,w*(first?.64:.78),first?.268:.228,.162,
    first?'#e6cfb0':'#99857f',.08,-.035,first?-.087:.045);
  // A woven lap belt is gathered across the pan, with the metal tongue
  // visible beneath a smaller lift-latch buckle.
  put(g.belt,m.cloth,0,.576,-.055,w*.99,.041,.048,pod?'#706358':club?'#786b62':'#4c5d6b',0,.094);
  put(g.buckle,m.satin,w*.03,.594,-.070,.099,.015,.059,'#ccd2d0',0,.10);
  put(g.table,m.satin,w*.003,.605,-.070,.053,.008,.037,'#c5cbc7',-.16,.10);
  put(g.round,m.metal,w*.048,.606,-.073,.009,.049,.009,'#c6c9c6',Math.PI/2,.10);

}

function coachSeatback(put:Placement,m:Swatches,w:number,club:boolean,screen:THREE.Material) {
  const g=geometries, tilt=Y_AXIS_TILT;
  const body=club?'#cdb89d':'#c0c5c6', insert=club?'#baa58e':'#a0a9ab';
  const rear=(y:number)=>.337+(y-.95)*Math.tan(tilt);
  // A tapered shoulder leaves the textile crown and its headrest cover
  // visible above the molded back. The two surfaces meet at different depths.
  put(g.coachShell,m.shell,0,.916,.282,w*1.041,.814,.160,body,tilt);
  // The passenger sees a separate anodised carrier, narrow glass bezel,
  // and inset service strip, with the ports set into the moulding.
  const sw=club?.377:.325,sh=sw*.563,centre=1.106;
  put(g.bezel,m.metal,0,centre,rear(centre)+.023,sw+.037,sh+.050,.050,club?'#8d7e68':'#717d80',tilt);
  put(g.bezel,m.rubber,0,centre,rear(centre)+.048,sw+.024,sh+.032,.023,'#242b2e',tilt);
  put(g.screen,screen,0,centre,rear(centre)+.062,sw,sh,1,'white',tilt);
  put(g.screen,m.glass,0,centre,rear(centre)+.063,sw,sh,1,'white',tilt);
  const crownY=club?1.268:1.253;
  put(g.plane,m.imprint,0,crownY,rear(crownY)+.023,.112,.019,1,'white',tilt);
  for(const side of [-1,1])
    put(g.plane,m.vent,side*.107,crownY,rear(crownY)+.023,.057,.009,1,'white',tilt,side*.047);
  const portsY=club?.946:.965;
  put(g.bezel,m.metal,0,portsY,rear(portsY)+.031,sw*.94,.042,.024,'#667170',tilt);
  put(g.screen,m.sockets,0,portsY,rear(portsY)+.045,sw*.92,.038,1,'white',tilt);
  // A shallow shadow joint follows the folding tray. Its two outboard pivot
  // bosses and recessed central latch stay visible down an entire row.
  put(g.wrapped,m.rubber,0,.829,rear(.829)+.012,w*.866,.218,.052,'#575f5d',tilt);
  put(g.bezel,m.shell,0,.829,rear(.829)+.033,w*.844,.205,.028,insert,tilt);
  put(g.trayFace,m.shell,0,.829,rear(.829)+.050,w*.854,.205,.024,insert,tilt);
  put(g.round,m.satin,0,.898,rear(.898)+.072,.035,.010,.035,'#808788',Math.PI/2+tilt);
  put(g.bezel,m.shell,-.012,.898,rear(.898)+.080,.070,.016,.011,'#505651',tilt,0,.19);
  put(g.hardware,m.satin,-.024,.896,rear(.896)+.086,.025,.004,.002,'#c8c6bd',tilt,0,.19);
  for(const side of [-1,1]){
    put(g.hardware,m.metal,side*w*.369,.731,rear(.731)+.034,.017,.087,.022,'#7d8581',tilt);
    put(g.round,m.satin,side*w*.369,.755,rear(.755)+.052,.025,.010,.025,'#a9a69d',Math.PI/2+tilt);
  }
  put(g.pocket,m.cloth,0,.586,rear(.586)+.012,w*.80,.167,.054,club?'#76675c':'#40505b');
  put(g.plane,m.safety,-w*.060,.611,rear(.611)+.051,w*.48,.194,1,'white',-.052,0,-.05);
  put(g.pocket,m.net,0,.580,rear(.580)+.053,w*.79,.169,.035,club?'#615850':'#344650');
  put(g.wrapped,m.leather,0,.653,rear(.653)+.080,w*.80,.017,.013,club?'#887764':'#485965');
  if(club){
    put(g.wrapped,m.leather,0,.324,-.231,w*.74,.194,.10,'#be9f7e',-.22);
    for(const side of [-1,1])put(g.hardware,m.metal,side*w*.285,.175,-.172,.026,.045,.245,'#81776d',-.16);
  }
}

function tableLamp(put:Placement,m:Swatches,x:number,z:number,tableY:number,first:boolean) {
  const g=geometries, size=first ? 1 : .84;
  put(g.plane,m.pool,x,tableY+.004,z,.27*size,.36*size,1,'white',-Math.PI/2);
  put(g.round,m.metal,x,tableY+.013,z,.111*size,.023,.111*size,'#a47b48');
  put(g.round,m.metal,x,tableY+.072*size,z,.022*size,.132*size,.022*size,'#a78455');
  put(g.lamp,m.lamp,x,tableY+.17*size,z,.174*size,.142*size,.174*size);
  put(g.round,m.metal,x,tableY+.100*size,z,.166*size,.004,.166*size,'#ad8b57');
  put(g.round,m.metal,x,tableY+.242*size,z,.106*size,.005,.106*size,'#b49a6f');
}

export function consoleLayout(s:Seat){
  const first=s.cabin.id==='first',w=s.cabin.width;
  const central=Math.abs(s.x)<1.45, side=(central?-1:1)*Math.sign(s.x);
  // The central pair alternates between the wider and the narrower stagger.
  const deskSide = !first && central && Math.abs(s.x)<.66 ? -side : side;
  const deskWidth = first ? .293 : .267, armEdge=w*.5+.065;
  const desk=deskSide*(armEdge+deskWidth*.50), outer=deskSide*(armEdge+deskWidth+.023);
  return {deskSide,deskWidth,desk,outer,central,tableY:first?.785:.754,lampZ:first?-.42:-.365};
}

function suite(put:Placement,m:Swatches,s:Seat,w:number,screen:THREE.Material,wood:THREE.Material) {
  const g=geometries, first=s.cabin.id==='first', pitch=s.cabin.pitch;
  const {deskSide,deskWidth,desk,outer,central,tableY,lampZ}=consoleLayout(s);
  const aisle=-deskSide*(w*.5+.107), front=-pitch*.63;
  const length=first?1.20:1.03, panel=first?g.firstPanel:g.businessPanel, rail=first?g.firstRail:g.businessRail;
  const chocolate=first ? '#5b3830' : '#51383a', metal=first ? '#e9bb7c' : '#c7a786';
  const ven=first ? '#f5d7b5' : '#d8c1b5', casing=first ? '#c6b298' : '#b8afa1';

  // Rounded privacy screen rises behind the shoulder; its front edge falls
  // toward the aisle opening. Window-side consoles stay below the glazing.
  put(panel,m.shell,aisle,0,-.08,1,1,length,chocolate);
  put(rail,m.metal,aisle,0,-.08,1,1,length,metal);
  put(panel,first&&central?wood:m.shell,outer,0,-.08,1,central&&first?.92:.60,length,first&&central ? ven : casing);
  put(rail,m.metal,outer,0,-.08,1,central&&first?.92:.60,length,metal);
  if(first) {
    const inset=aisle+deskSide*.038;
    put(g.sideInset,wood,inset,.966,-.284,.019,.72,1.66,ven);
    for(const y of [.505,.697,.889]) {
      put(g.sideInset,m.leather,inset+deskSide*.015,y,-.316,.024,.180,1.56,'#ccbaa0');
    }
    put(g.hardware,m.metal,inset+deskSide*.023,.990,-.316,.015,.011,1.56,metal);
  }
  put(g.shell,m.shell,desk,(tableY+.09)/2,-.02,deskWidth+.027,tableY-.15,first?1.47:1.16,casing);
  put(g.table,wood,desk,tableY,-.025,deskWidth+.037,.033,first?1.47:1.17,ven);
  put(g.table,m.metal,desk,tableY-.020,-.025,deskWidth+.033,.017,first?1.45:1.14,metal);
  if(first){
    const vaseX=desk-deskSide*.035,vaseZ=.442;
    put(g.vase,m.shell,vaseX,tableY+.020,vaseZ,1,1,1,'#dfceaf');
    put(g.round,m.metal,vaseX,tableY+.139,vaseZ,.035,.005,.035,'#a98753');
    put(g.flowers,m.petals,vaseX,tableY+.130,vaseZ,1,1,1);
  }
  tableLamp(put,m,desk,lampZ,tableY+.017,first);
  put(g.round,m.metal,desk,tableY+.021,-.069,.081,.009,.081,metal);
  put(g.round,m.rubber,desk,tableY+.026,-.069,.065,.004,.065,'#63554b');
  // A low tumbler sits in the coaster. The rolled glass lip, recessed water
  // surface and thick base catch the window highlights from distinct angles.
  const glassY=tableY+.028;
  put(g.glassCup,m.drinkGlass,desk,glassY,-.069,.067,.100,.067);
  put(g.round,m.drinkGlass,desk,glassY+.055,-.069,.055,.002,.055);
  put(g.round,m.satin,desk,glassY+.004,-.069,.046,.002,.046,'#a1a49b');
  if(first){
    const carafeZ=-.641;
    put(g.table,m.leather,desk,tableY+.019,carafeZ,.118,.004,.142,'#8e7662');
    put(g.carafe,m.drinkGlass,desk,tableY+.022,carafeZ,.096,.218,.096);
    put(g.round,m.drinkGlass,desk,tableY+.152,carafeZ,.079,.002,.079);
    put(g.round,m.satin,desk,tableY+.245,carafeZ,.043,.022,.043,'#b9aa92');
  }
  // Flush glass hand control on the side console, with a separate metal rim.
  put(g.hardware,m.metal,desk,tableY+.021,.230,.126,.009,.185,metal);
  put(g.hardware,m.rubber,desk,tableY+.027,.230,.112,.006,.164,'#353836');
  put(g.screen,m.controls,desk,tableY+.032,.230,.103,.152,1,'white',-Math.PI/2);

  // Each front monument also forms the aft face of the suite ahead. The
  // display and ottoman stay aligned with this passenger on staggered rows.
  const monitorX=deskSide*(first?.018:.085), monitorY=first?1.225:1.154;
  const wallX=first ? deskSide*.12 : monitorX;
  const panelW=first ? w+.43 : w+.25, wallH=first?1.79:1.385;
  put(g.monument,m.shell,wallX,wallH*.50,front,panelW,wallH,.12,chocolate);
  put(g.monument,wood,wallX,wallH*.52,front+.066,panelW-.046,wallH*.89,.025,ven);
  put(g.monument,m.leather,wallX,.485,front+.083,panelW-.067,.61,.026,first?'#d8c7af':'#bcb0a1');
  put(g.hardware,m.metal,wallX,.799,front+.096,panelW-.071,.010,.014,metal);
  if(first) {
    put(g.hardware,m.metal,wallX,wallH*.892,front+.087,panelW-.115,.010,.009,metal);
    put(g.plane,m.signature,monitorX,1.536,front+.083,.255,.043,1);
    put(g.hardware,m.light,wallX,wallH*.887,front+.084,panelW-.125,.004,.006);
    for(const y of [.45,.609]) put(g.hardware,m.rubber,wallX,y,front+.098,panelW-.129,.007,.006,'#9b8269');
  }else{
    put(g.plane,m.signature,monitorX,.893,front+.083,.165,.028,1);
    put(g.hardware,m.satin,monitorX,.834,front+.088,panelW-.109,.007,.010,metal);
  }
  const sw=first ? .73 : .414, sh=sw*.563;
  put(g.bezel,m.satin,monitorX,monitorY-.002,front+.091,sw+.068,sh+.074,.045,metal);
  put(g.bezel,m.rubber,monitorX,monitorY,front+.101,sw+.053,sh+.052,.036,'#343333');
  put(g.screen,screen,monitorX,monitorY+.002,front+.122,sw,sh,1);
  put(g.screen,m.glass,monitorX,monitorY+.002,front+.123,sw,sh,1);
  const socketY=monitorY-sh*.5-.056;
  put(g.bezel,m.metal,monitorX,socketY,front+.088,first?.375:.280,.050,.028,metal);
  put(g.screen,m.sockets,monitorX,socketY,front+.104,first?.359:.267,.039,1);
  for(const side of [-1,1]){
    const speakerX=monitorX+side*(sw*.5+(first?.084:.054)), speakerW=first?.060:.033;
    put(g.bezel,m.metal,speakerX,monitorY,front+.085,speakerW+.012,sh*.88,.021,metal);
    put(g.screen,m.grille,speakerX,monitorY,front+.102,speakerW,sh*.84,1,first?'#d8c39d':'#bbb9b1');
  }
  const ottomanZ=front+(first?.34:.235), ottomanW=first?w*.67:w*.68, ottomanD=first?.45:.35;
  put(g.shell,m.shell,monitorX,.172,ottomanZ,ottomanW,.299,ottomanD,first?'#6d5443':'#504c44');
  put(g.cushion,m.leather,monitorX,.350,ottomanZ,ottomanW+.015,.097,ottomanD+.015,first?'#a99783':'#948a78');
  if (first) {
    put(g.hardware,m.metal,monitorX,.087,front+.099,panelW-.115,.019,.012,metal);
    put(g.wrapped,wood,monitorX,.755,front+.161,panelW-.080,.026,.15,ven);
    put(g.hardware,m.satin,monitorX,.746,front+.234,panelW-.106,.008,.009,metal);
    put(g.hardware,m.light,monitorX,.737,front+.198,panelW-.125,.005,.009);
  }
}

export function seatModels(cabin:Cabin,places:Seat[],screen:THREE.Material,cityScreen:THREE.Material,wood:THREE.Material):THREE.Group {
  const m=materials??=makeMaterials(), parts=new Parts();
  const g=geometries, near=cabin.z-cabin.pitch*1.6, far=cabin.z+(cabin.rows.length+.6)*cabin.pitch;
  for (const seat of places) {
    // Keep the immediately preceding row detailed for a passenger at the front
    // of the selectable zone. Context farther down the aircraft needs its
    // silhouette, upholstery, lights and screen, without close-range hardware.
    const distant=seat.z<near||seat.z>far;
    const put:Placement=(geo,mat,x,y,z,w,h,d,col='white',rx=0,ry=0,rz=0) => {
      if (distant) {
        if (geo===g.wing||geo===g.welt||geo===g.firstRail||geo===g.businessRail||mat===m.glass) return;
        if (geo===g.hardware && Math.min(w,h,d)<.025) return;
        if (geo===g.cushion||geo===g.head) geo=g.distantPad;
        else if (geo===g.back||geo===g.shell) geo=g.distantBack;
        else if (geo===g.wrapped||geo===g.hardware||geo===g.table||geo===g.bezel||geo===g.monument||geo===g.sideInset) geo=g.box;
      }
      if (geo===g.hardware && Math.min(w,h,d)<.056) geo=g.box;
      parts.put(geo,mat,seat.x+x,y,seat.z+z,w,h,d,col,rx,ry,rz);
    };
    chair(put,m,seat,cabin.width);
    const destination=(seat.row+seat.letter.charCodeAt(0))%3===0;
    const program=destination?cityScreen:screen;
    if(cabin.id==='first'||cabin.id==='business') suite(put,m,seat,cabin.width,program,wood);
    else coachSeatback(put,m,cabin.width,cabin.id==='premium',program);
  }
  return parts.finish();
}
