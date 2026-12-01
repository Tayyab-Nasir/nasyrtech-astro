import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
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
  return p.getPoints(6);
}

function sideProfile(first: boolean) {
  // Shape coordinates are longitudinal and vertical. The moulding is extruded
  // across the cabin so the curved shoulder is part of its silhouette.
  const p = new THREE.Shape();
  p.moveTo(-.94,.08); p.lineTo(.54,.08); p.quadraticCurveTo(.63,.08,.63,.18);
  for(const point of shoulderLine(first)) p.lineTo(point.x,point.y);
  p.lineTo(-.94,.14); p.quadraticCurveTo(-.94,.08,-.87,.08); p.closePath();
  const g = new THREE.ExtrudeGeometry(p,{depth:.055,bevelEnabled:true,bevelThickness:.012,bevelSize:.011,bevelSegments:2,curveSegments:6,steps:1});
  g.translate(0,0,-.0275); g.rotateY(-Math.PI / 2); return g;
}

function shellLip(first: boolean) {
  const curve = new THREE.CatmullRomCurve3(shoulderLine(first).map(p=>new THREE.Vector3(0,p.y+.018,p.x)));
  return new THREE.TubeGeometry(curve,27,.010,5,false);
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

const geometries = {
  cushion: loft([[-.48,.86,.88],[-.38,.98,.96],[-.08,1,1],[.30,.99,.99],[.45,.90,.94],[.48,.64,.76]],20),
  back: loft([[-.49,.83,.77],[-.40,.95,.94],[-.23,1,1],[.02,.91,.91],[.25,.91,.86],[.41,.96,.80],[.49,.81,.68]],20),
  head: loft([[-.49,.73,.64],[-.39,.92,.92],[-.12,1,1],[.19,.99,.96],[.40,.92,.84],[.49,.70,.61]],18,3.1),
  wing: loft([[-.47,.60,.57],[-.35,.90,.88],[-.12,1,1],[.18,.92,.94],[.39,.75,.78],[.48,.44,.45]],12,2.8),
  shell: loft([[-.49,.68,.68],[-.41,.88,.88],[-.15,.97,.98],[.21,1,1],[.42,.96,.93],[.49,.83,.81]],18),
  wrapped: new RoundedBoxGeometry(1,1,1,1,.10),
  hardware: new RoundedBoxGeometry(1,1,1,1,.075),
  box: new THREE.BoxGeometry(1,1,1),
  plane: new THREE.PlaneGeometry(1,1),
  screen:glassFace(),bezel:polishedPanel(.065,.11),table:polishedPanel(.15,.038).rotateX(-Math.PI/2),
  monument:polishedPanel(.056,.041),sideInset:polishedPanel(.050,.11).rotateY(-Math.PI/2),
  round: new THREE.CylinderGeometry(.5,.5,1,16),
  lamp: new THREE.LatheGeometry([
    new THREE.Vector2(.30,-.49),new THREE.Vector2(.46,-.45),new THREE.Vector2(.50,-.35),
    new THREE.Vector2(.46,.04),new THREE.Vector2(.37,.31),new THREE.Vector2(.28,.46),
    new THREE.Vector2(.18,.49),new THREE.Vector2(0,.49),
  ],20),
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

function grain(kind:'leather'|'cloth'|'quilt') {
  const canvas = document.createElement('canvas'), n = 192;
  canvas.width = canvas.height = n;
  const c = canvas.getContext('2d')!, data = c.createImageData(n,n);
  let state = 83917;
  const random = () => ((state = (Math.imul(1664525,state) + 1013904223) >>> 0) / 4294967296);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = 4 * (y * n + x);
    const weave = kind === 'cloth' ? ((x % 3 === 0) !== (y % 3 === 0) ? -18 : 4) : 0;
    const v = Math.max(0,Math.min(255,242 + weave + (random() - .5) * 22));
    data.data[i] = data.data[i + 1] = data.data[i + 2] = v; data.data[i + 3] = 255;
  }
  c.putImageData(data,0,0);
  if (kind === 'quilt') {
    for (const direction of [-1,1]) for (let y = -n; y <= n * 2; y += 32) {
      c.beginPath(); c.moveTo(0,y); c.lineTo(n,y + direction * n);
      c.strokeStyle='rgba(48,37,32,.22)'; c.lineWidth=2.3; c.stroke();
      c.translate(0,1.1); c.strokeStyle='rgba(255,255,255,.60)'; c.lineWidth=.9;
      c.setLineDash([3,2]); c.stroke(); c.setLineDash([]); c.translate(0,-1.1);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(kind === 'quilt' ? 3 : 5,kind === 'quilt' ? 1 : 3);
  map.anisotropy = 4; map.colorSpace = THREE.SRGBColorSpace; return map;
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
  const canvas=document.createElement('canvas');canvas.width=192;canvas.height=108;
  const c=canvas.getContext('2d')!, shine=c.createLinearGradient(0,0,170,146);
  shine.addColorStop(0,'rgba(226,236,248,.093)');shine.addColorStop(.47,'rgba(157,173,193,.019)');
  shine.addColorStop(.49,'rgba(53,57,81,.042)');shine.addColorStop(1,'rgba(0,0,0,.085)');
  c.fillStyle=shine;c.fillRect(0,0,192,108);
  const reflection=c.createRadialGradient(142,16,2,142,16,54);
  reflection.addColorStop(0,'rgba(255,240,218,.12)');reflection.addColorStop(1,'rgba(255,240,218,0)');
  c.fillStyle=reflection;c.fillRect(0,0,192,108);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,toneMapped:false});
}

function makeMaterials() {
  const standard = (roughness:number,metalness=0) => new THREE.MeshStandardMaterial({color:'white',roughness,metalness,vertexColors:true});
  function textile(kind:'leather'|'cloth'|'quilt',roughness:number) {
    const m = standard(roughness), map = grain(kind); m.map=map; m.bumpMap=map; m.bumpScale=kind==='cloth' ? .0009 : .0019; return m;
  }
  return {
    leather:textile('leather',.70), quilt:textile('quilt',.66), cloth:textile('cloth',.91),
    shell:standard(.42,.075), rubber:standard(.90), metal:standard(.29,.72),
    lamp:new THREE.MeshStandardMaterial({color:'#f8e2bb',emissive:'#ffd5a0',emissiveIntensity:.81,roughness:.76}),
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
      mesh.castShadow=!(mat instanceof THREE.MeshBasicMaterial);
      mesh.receiveShadow=!mat.transparent;mesh.computeBoundingSphere();group.add(mesh);
    }
    return group;
  }
}

type Placement = (geo:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number,
  width:number,height:number,depth:number,tint?:Colour,rx?:number,ry?:number,rz?:number) => void;

function chair(put:Placement,m:Swatches,seat:Seat,w:number) {
  const g=geometries, kind=seat.cabin.id, pod=kind==='first'||kind==='business', club=kind==='premium';
  const skin = kind==='economy' ? m.cloth : m.leather;
  const leather = kind==='first' ? (seat.available?'#cd9654':'#b29d87') : kind==='business' ? (seat.available?'#cf9b5e':'#ac9e8e')
    : club ? (seat.available?'#be9462':'#ac9e8c') : seat.available?'#b28a59':'#43515e';
  const inset = kind==='first' ? (seat.available?'#e2b67b':'#d6c7b4') : kind==='business' ? (seat.available?'#debb85':'#d0c4b1')
    : club ? (seat.available?'#d7b887':'#cfc7b9') : seat.available?'#c7a470':'#586570';
  const head = seat.available ? '#bd8b4c' : kind==='economy' ? '#56616b' : club ? '#af9277' : '#b6a18a';
  const d=pod ? .61 : club ? .53 : .46;
  put(g.plane,m.shadow,0,.008,-.005,w+.32,seat.cabin.pitch*.91,1,'white',-Math.PI/2);
  put(g.hardware,m.shell,0,.285,.048,w*.84,.19,d*.94,'#403e3c');
  for (const s of [-1,1]) {
    put(g.hardware,m.metal,s*w*.35,.15,.11,.046,.26,.18,'#8f8e89',-.15);
    put(g.hardware,m.rubber,s*w*.35,.036,.035,.085,.050,.45,'#363534');
  }
  put(g.cushion,skin,0,.487,-.028,w,.169,d,leather);
  put(g.welt,m.leather,0,.505,-.028,w,.69,d,seat.available?'#a77a45':pod||club?'#ac9278':'#42505b');
  put(g.back,skin,0,.925,.235,w*.99,.803,.196,leather,Y_AXIS_TILT);
  put(g.back,pod||club ? m.quilt : m.cloth,0,.921,.153,w*.77,.628,.105,inset,Y_AXIS_TILT);
  for (const s of [-1,1]) {
    put(g.wing,skin,s*w*.403,.963,.17,w*.18,.58,.184,leather,.085,s*.095,s*.030);
    put(g.hardware,m.shell,s*(w/2+.018),.634,.018,pod?.078:.045,.171,d*.88,'#4d4843');
    put(g.wrapped,pod||club ? m.leather : m.rubber,s*(w/2+.018),.734,-.010,pod?.089:club?.073:.045,.057,d*.89,pod||club ? '#8e7966' : '#44484a');
  }
  put(g.head,skin,0,1.257,.227,w*.76,pod?.286:.24,.165,head,.09);
  for (const s of [-1,1]) {
    put(g.wing,skin,s*w*.335,1.245,.191,w*.127,.219,.160,head,.075,s*.28,s*.09);
  }
}

function coachSeatback(put:Placement,m:Swatches,w:number,club:boolean,screen:THREE.Material) {
  const g=geometries, tilt=Y_AXIS_TILT;
  const body=club ? '#c4b6a4' : '#a3a6a3', insert=club ? '#b9a998' : '#929795';
  // Height follows the reclined back. Positive Z is the surface a passenger
  // in the following row sees, including the tray and the storage pocket.
  const rear = (y:number) => .337 + (y-.95)*Math.tan(tilt);
  put(g.shell,m.shell,0,.940,.288,w*1.035,.865,.154,body,tilt);
  put(g.bezel,m.rubber,0,1.095,rear(1.095)+.034,w*.90,.274,.050,'#424342',tilt);
  const sw=club ? .335 : .297;
  put(g.screen,screen,0,1.10,rear(1.10)+.062,sw,sw*.573,1,'white',tilt);
  put(g.screen,m.glass,0,1.10,rear(1.10)+.063,sw,sw*.573,1,'white',tilt);
  put(g.hardware,m.metal,sw*.45,.976,rear(.976)+.062,.017,.008,.006,'#929e99',tilt);
  put(g.wrapped,m.rubber,0,.821,rear(.821)+.012,w*.852,.247,.049,'#565653',tilt);
  put(g.wrapped,m.shell,0,.822,rear(.822)+.034,w*.808,.218,.032,insert,tilt);
  put(g.hardware,m.metal,0,.931,rear(.931)+.050,.051,.018,.014,'#8d8a80',tilt);
  put(g.back,m.cloth,0,.595,rear(.595)+.016,w*.77,.165,.094,club ? '#786e66' : '#59605e',-.085);
  put(g.hardware,m.rubber,0,.668,rear(.668)+.061,w*.77,.014,.017,'#494945');
  if (club) {
    put(g.wrapped,m.leather,0,.324,-.231,w*.74,.194,.10,'#c2a384',-.22);
    for (const s of [-1,1]) put(g.hardware,m.metal,s*w*.285,.175,-.172,.026,.045,.245,'#81776d',-.16);
  }
}

function tableLamp(put:Placement,m:Swatches,x:number,z:number,tableY:number,first:boolean) {
  const g=geometries, size=first ? 1 : .84;
  put(g.plane,m.pool,x,tableY+.004,z,.27*size,.36*size,1,'white',-Math.PI/2);
  put(g.round,m.metal,x,tableY+.013,z,.111*size,.023,.111*size,'#a47b48');
  put(g.round,m.metal,x,tableY+.072*size,z,.022*size,.132*size,.022*size,'#a78455');
  put(g.lamp,m.lamp,x,tableY+.17*size,z,.174*size,.142*size,.174*size);
}

function suite(put:Placement,m:Swatches,s:Seat,w:number,screen:THREE.Material,wood:THREE.Material) {
  const g=geometries, first=s.cabin.id==='first', pitch=s.cabin.pitch;
  const central=Math.abs(s.x)<1.45, side=(central?-1:1)*Math.sign(s.x);
  // The central pair alternates between the wider and the narrower stagger.
  const deskSide = !first && central && Math.abs(s.x)<.66 ? -side : side;
  const deskWidth = first ? .293 : .267, armEdge=w*.5+.065;
  const desk=deskSide*(armEdge+deskWidth*.50), outer=deskSide*(armEdge+deskWidth+.023);
  const aisle=-deskSide*(w*.5+.107), front=-pitch*.63, tableY=first?.785:.754;
  const length=first?1.20:1.03, panel=first?g.firstPanel:g.businessPanel, rail=first?g.firstRail:g.businessRail;
  const chocolate=first ? '#59443a' : '#494640', metal=first ? '#b49164' : '#8c8071';
  const ven=first ? '#98745e' : '#8a7661', casing=first ? '#c9b69c' : '#b7b0a0';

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
  const lampZ=first?-.42:-.365;
  tableLamp(put,m,desk,lampZ,tableY+.017,first);
  put(g.round,m.metal,desk,tableY+.021,-.069,.081,.009,.081,metal);
  put(g.round,m.rubber,desk,tableY+.026,-.069,.065,.004,.065,'#63554b');
  // Flush glass hand control on the side console, with a separate metal rim.
  put(g.hardware,m.metal,desk,tableY+.021,.230,.126,.009,.185,metal);
  put(g.hardware,m.rubber,desk,tableY+.027,.230,.112,.006,.164,'#353836');
  for(const delta of [-.037,0,.037]) put(g.hardware,m.metal,desk,tableY+.032,.229+delta,.045,.004,.006,'#a79b86');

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
    for(const y of [.45,.609]) put(g.hardware,m.rubber,wallX,y,front+.098,panelW-.129,.007,.006,'#9b8269');
  }
  const sw=first ? .73 : .414, sh=sw*.563;
  put(g.bezel,m.rubber,monitorX,monitorY,front+.097,sw+.053,sh+.052,.044,'#343333');
  put(g.screen,screen,monitorX,monitorY+.002,front+.122,sw,sh,1);
  put(g.screen,m.glass,monitorX,monitorY+.002,front+.123,sw,sh,1);
  put(g.hardware,m.metal,monitorX+sw*.42,monitorY-sh*.5-.010,front+.124,.021,.006,.007,'#b1a48a');
  const ottomanZ=front+(first?.34:.235), ottomanW=first?w*.67:w*.68, ottomanD=first?.45:.35;
  put(g.shell,m.shell,monitorX,.172,ottomanZ,ottomanW,.299,ottomanD,first?'#6d5443':'#504c44');
  put(g.cushion,m.leather,monitorX,.350,ottomanZ,ottomanW+.015,.097,ottomanD+.015,first?'#a99783':'#948a78');
  if (first) {
    put(g.hardware,m.metal,monitorX,.087,front+.099,panelW-.115,.019,.012,metal);
    put(g.wrapped,wood,monitorX,.755,front+.161,panelW-.080,.026,.15,ven);
  }
}

export function seatModels(cabin:Cabin,places:Seat[],screen:THREE.Material,wood:THREE.Material):THREE.Group {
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
    if(cabin.id==='first'||cabin.id==='business') suite(put,m,seat,cabin.width,screen,wood);
    else coachSeatback(put,m,cabin.width,cabin.id==='premium',screen);
  }
  return parts.finish();
}
