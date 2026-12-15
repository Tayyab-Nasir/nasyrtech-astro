import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { seatModels } from './furnishings';
import { cabinFittings } from './cabin-fittings';
import { windowBay } from './cabin-light';
import type { CabinFinishes } from './cabin-finishes';
import { cabins, floorY, seatsIn, type Cabin, type Deck, type Seat } from './inventory';

const standard = (color: T.ColorRepresentation, roughness=.68, metalness=.03) => new T.MeshStandardMaterial({color,roughness,metalness});
const block = new RoundedBoxGeometry(1,1,1,1,.12);
const pad = new RoundedBoxGeometry(1,1,1,1,.27);
const square = new T.BoxGeometry(1,1,1);
const dummy = new T.Object3D();

type Part = { matrix:T.Matrix4; color?:T.ColorRepresentation };
class Batch {
  parts: Part[]=[];
  constructor(readonly geometry:T.BufferGeometry,readonly material:T.Material){}
  put(x:number,y:number,z:number,w:number,h:number,d:number,color?:T.ColorRepresentation,tilt=0){
    dummy.position.set(x,y,z);dummy.rotation.set(tilt,0,0);dummy.scale.set(w,h,d);dummy.updateMatrix();
    this.parts.push({matrix:dummy.matrix.clone(),color});
  }
  finish(parent:T.Group){
    if(!this.parts.length)return;
    const mesh=new T.InstancedMesh(this.geometry,this.material,this.parts.length);
    this.parts.forEach((part,i)=>{mesh.setMatrixAt(i,part.matrix);if(part.color!==undefined)mesh.setColorAt(i,new T.Color(part.color));});
    mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();parent.add(mesh);return mesh;
  }
}

const aperture=(a:number,r:number)=>Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.66)*r;
function windowLoop(w:number,h:number,n=40){
  return Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;return [aperture(a,w),windowBay.centre+aperture(a-Math.PI/2,h)];});
}
function windowPanel(){
  const s=new T.Shape();s.moveTo(-.495,0);s.lineTo(.495,0);s.lineTo(.495,2.10);s.lineTo(-.495,2.10);s.closePath();
  const hole=new T.Path();windowLoop(.338,.458).reverse().forEach(([x,y],i)=>i?hole.lineTo(x,y):hole.moveTo(x,y));hole.closePath();s.holes.push(hole);
  const g=new T.ShapeGeometry(s,20),pos=g.getAttribute('position'),uv=g.getAttribute('uv');
  for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/.99+.5,pos.getY(i)/2.1);
  return g;
}

// One moulding runs from the cabin liner to the outer pressure pane.
// The curved profile, air seal and metallic lip retain their silhouette
// when viewed obliquely down a row of windows.
function windowReveal(){
  const positions:number[]=[],colors:number[]=[],indices:number[]=[];
  const courses:[number,number,number,string][]=[
    [.340,.460,.001,'#a89986'],[.332,.451,.014,'#dbd0bb'],[.318,.435,.022,'#e8dfce'],
    [.298,.418,.016,'#e0d5c2'],[.283,.399,-.006,'#cfc4af'],[.259,.372,-.067,'#ac9e8b'],
    [.252,.363,-.105,'#b6ac9d'],[.248,.357,-.117,'#d5cbb9'],[.242,.350,-.119,'#736d64'],
    [.235,.341,-.120,'#4d4c4c'],[.226,.332,-.126,'#757678'],[.221,.326,-.147,'#a8afb2'],
  ];
  for(const [width,height,depth,hex] of courses){
    const color=new T.Color(hex);
    for(const [x,y] of windowLoop(width,height)){
      positions.push(x,y,depth);colors.push(color.r,color.g,color.b);
    }
  }
  for(let ring=1;ring<courses.length;ring++)for(let i=0;i<40;i++){
    const j=(i+1)%40,base=(ring-1)*40;
    indices.push(base+i,base+j,base+i+40,base+j,base+j+40,base+i+40);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}

type ProfilePoint=readonly [x:number,y:number,colour:string];
function longitudinalProfile(profile:ProfilePoint[],length:number,side=1){
  const pos:number[]=[],col:number[]=[],indices:number[]=[];
  for(const z of [-length/2,length/2])for(const [x,y,hex] of profile){
    const c=new T.Color(hex);pos.push(side*x,y,z);col.push(c.r,c.g,c.b);
  }
  const n=profile.length;
  for(let i=0;i<n-1;i++){
    if(side>0)indices.push(i,n+i,i+1,i+1,n+i,n+i+1);
    else indices.push(i,i+1,n+i,i+1,n+i+1,n+i);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
  geo.setIndex(indices);geo.computeVertexNormals();return geo;
}

function arch(){
  const profile:ProfilePoint[]=[];
  const cream=new T.Color('#d6d1c6'),cove=new T.Color('#f4cb91');
  for(let i=0;i<=48;i++){
    const a=i/48*Math.PI,x=3.35*Math.cos(a),y=1.93+.56*Math.sin(a);
    const bounce=.79*Math.exp(-Math.pow((Math.abs(x)-1.72)/.39,2));
    profile.push([x,y,'#'+cream.clone().lerp(cove,bounce).getHexString()]);
  }
  return longitudinalProfile(profile,54);
}

function room(deck:Deck,finishes:CabinFinishes){
  const group=new T.Group(),satin=standard('#b9ae98',.43,.38),ceramic=standard('#c6bdaf',.63);
  group.add(cabinFittings(deck));
  const moulded=new T.MeshStandardMaterial({vertexColors:true,roughness:.58,side:T.DoubleSide});
  const rim=new T.MeshStandardMaterial({vertexColors:true,roughness:.48,side:T.DoubleSide});
  const glazing=new T.MeshPhysicalMaterial({color:'#d9e7e7',transparent:true,opacity:.085,roughness:.12,metalness:.12,envMapIntensity:.72,depthWrite:false,side:T.DoubleSide});
  const opening=new T.Shape();
  windowLoop(.222,.328).forEach(([x,y],i)=>i?opening.lineTo(x,y):opening.moveTo(x,y));opening.closePath();
  const profiles=[windowPanel(),windowReveal(),new T.ShapeGeometry(opening,12)];
  const materials=[finishes.lining,rim,glazing];
  for(const side of [-1,1])for(let j=0;j<profiles.length;j++){
    const mesh=new T.InstancedMesh(profiles[j],materials[j],52);
    for(let k=0;k<52;k++){
      const x=side*(j===2?3.315:3.16);
      dummy.position.set(x,0,windowBay.first+k*windowBay.spacing);dummy.rotation.set(0,-side*Math.PI/2,0);dummy.scale.set(1,1,1);
      dummy.updateMatrix();mesh.setMatrixAt(k,dummy.matrix);
    }
    mesh.receiveShadow=j!==2;mesh.castShadow=j!==2;mesh.computeBoundingSphere();group.add(mesh);
  }
  const crown=new T.Mesh(arch(),moulded);crown.receiveShadow=true;group.add(crown);
  const outerBin:ProfilePoint[]=[
    [3.23,2.14,'#b8b1a6'],[3.07,2.24,'#d0c6b3'],[2.32,2.35,'#cec3ae'],[1.75,2.28,'#a49680'],
    [1.67,2.24,'#bca990'],[1.65,2.215,'#bdaf9c'],[1.65,2.18,'#d6c8b2'],[1.70,2.105,'#d6cbb9'],
    [1.81,2.027,'#c8bca8'],[2.04,1.972,'#c2b7a7'],[2.43,1.93,'#b6ad9e'],
    [2.78,1.922,'#b4ac9f'],[2.99,1.948,'#c5bba9'],[3.17,2.005,'#e2d0aa'],[3.23,2.14,'#c1b6a5'],
  ];
  const centreBin:ProfilePoint[]=[
    [.014,2.48,'#a99e8b'],[.94,2.4,'#c9bfad'],[1.19,2.31,'#dbcaad'],[1.25,2.26,'#c4b9a8'],
    [1.24,2.20,'#ccc4b5'],[1.14,2.13,'#cbc2b0'],[.82,2.09,'#c4bbac'],
    [.42,2.07,'#b4aa9b'],[.04,2.095,'#aa9f91'],[.014,2.13,'#8c8276'],[.014,2.48,'#b5a991'],
  ];
  const warmLamp=new T.MeshBasicMaterial({color:new T.Color('#ffdb99').multiplyScalar(3.25),toneMapped:false});
  const rail=new Batch(block,satin),gaps=new Batch(square,standard('#544e47',.72));
  const panels=new Batch(block,ceramic),slots=new Batch(square,standard('#575954',.60));
  const discs=new T.CylinderGeometry(.5,.5,1,16);
  const nozzle=new Batch(discs,satin),holes=new Batch(discs,standard('#444641',.57));
  const reading=new Batch(discs,warmLamp),cove=new Batch(square,warmLamp);
  for(const side of [-1,1]){
    const door=new Batch(longitudinalProfile(outerBin,1.535,side),moulded);
    const central=new Batch(longitudinalProfile(centreBin,1.535,side),moulded);
    for(let i=0;i<34;i++){
      const z=-25.38+i*1.55;
      door.put(0,0,z,1,1,1);
      if(deck==='main')central.put(0,0,z,1,1,1);
      // Shadow line at each joint and recessed latch on the curved bin face.
      gaps.put(side*1.681,2.164,z,.018,.012,1.51);
      gaps.put(side*1.685,2.155,z,.014,.042,.21);
      rail.put(side*1.675,2.148,z,.023,.018,.153);
      panels.put(side*2.36,1.932,z,.44,.023,.98);
      for(let k=0;k<7;k++)slots.put(side*(2.50+k*.011),1.917,z,.004,.004,.47);
      for(const along of [-.20,.055]){
        holes.put(side*2.29,1.917,z+along,.083,.011,.083);
        nozzle.put(side*2.29,1.910,z+along,.073,.015,.073);
        holes.put(side*2.29,1.901,z+along,.052,.007,.052);
        nozzle.put(side*2.29,1.897,z+along,.029,.008,.029);
        nozzle.put(side*2.39,1.914,z+along,.058,.010,.058);
        reading.put(side*2.39,1.908,z+along,.040,.008,.040);
      }
      if(deck==='main'){
        gaps.put(side*1.207,2.177,z,.016,.025,.195);
        rail.put(side*1.211,2.175,z,.023,.012,.145);
        gaps.put(side*.97,2.104,z,.036,.009,.34);
      }
    }
    door.finish(group);central.finish(group);
    // The LED line is recessed underneath the cove lip; the wider ceiling
    // wash above it is carried by the vertex-coloured arch.
    cove.put(side*1.668,2.247,0,.021,.014,52.6);
    cove.put(side*3.109,1.971,0,.019,.011,52.6);
    rail.put(side*3.125,.145,0,.055,.17,52.2);
    gaps.put(side*3.136,.555,0,.037,.011,52.2);
    if(deck==='main')cove.put(side*1.223,2.302,0,.016,.009,52);
    for(let w=0;w<52;w++){
      const z=windowBay.first+w*windowBay.spacing;
      gaps.put(side*3.232,1.746,z,.054,.022,.246);
      panels.put(side*3.212,1.739,z,.053,.023,.212);
      rail.put(side*3.18,1.729,z,.028,.014,.128);
      gaps.put(side*3.168,1.734,z,.006,.005,.086);
      gaps.put(side*3.16,.95,z-.493,.003,1.86,.003);
    }
  }
  const bulk=new Batch(block,ceramic),trim=new Batch(block,finishes.wood),back=new Batch(square,standard('#4c514e',.57));
  const doorSeals=new Batch(block,standard('#746e62',.70));
  const front=deck==='upper'?-23.05:-22.0;
  for(const z of [front,23.8]){
    const face=z<0?1:-1;
    bulk.put(0,1.17,z,6.47,2.39,.17);
    for(const side of [-1,1]){
      const door=side*(deck==='upper'?1.45:1.36);
      doorSeals.put(door,1.018,z+face*.095,.824,1.989,.02);
      bulk.put(door,1.018,z+face*.112,.80,1.965,.038);
      rail.put(door+side*.28,.95,z+face*.141,.033,.18,.023);
      for(const y of [.52,1.54])rail.put(door-side*.365,y,z+face*.133,.020,.074,.009);
      trim.put(side*2.58,1.07,z+face*.105,1.02,1.91,.043);
      rail.put(side*2.58,1.00,z+face*.138,.92,.013,.018);
    }
    trim.put(0,.66,z+face*.107,1.53,1.18,.037);
    back.put(0,1.36,z+face*.125,.77,.45,.036);
    const screen=new T.Mesh(new T.PlaneGeometry(.722,.404),finishes.screen);
    screen.position.set(0,1.36,z+face*.148);screen.rotation.y=z<0?0:Math.PI;group.add(screen);
  }
  for(const batch of [rail,gaps,panels,slots,nozzle,holes,reading,cove,bulk,trim,back,doorSeals])batch.finish(group);
  return group;
}

function sectionShell(cabin:Cabin,carpet:T.Material){
  const shell=new T.Group(),first=cabin.z-cabin.pitch*.72,last=cabin.z+(cabin.rows.length-.32)*cabin.pitch;
  const length=last-first,center=(first+last)/2;
  const floor=new T.Mesh(new T.BoxGeometry(6.66,.16,length),carpet);floor.receiveShadow=true;floor.position.set(0,-.09,center);shell.add(floor);
  const panels=windowPanel(),pearl=standard('#ccc0ab'),trim=new Batch(block,standard('#b9a58d',.42)),glazing=new Batch(block,standard('#86a1aa',.30,.18));
  const count=Math.ceil(length),step=length/count;
  for(const side of [-1,1]){
    const wall=new T.InstancedMesh(panels,pearl,count);
    for(let i=0;i<count;i++){
      const z=first+step*(i+.5);
      dummy.position.set(side*3.29,0,z);dummy.rotation.set(0,-side*Math.PI/2,0);dummy.scale.set(step,.76,1);dummy.updateMatrix();wall.setMatrixAt(i,dummy.matrix);
      glazing.put(side*3.33,1.048,z,.038,.58,.52);
    }
    trim.put(side*3.26,1.62,center,.15,.052,length);
    trim.put(side*3.26,.16,center,.15,.26,length);
    shell.add(wall);
  }
  for(const x of [-1.40,1.40])trim.put(x,.009,center,.026,.014,length-.12);
  trim.finish(shell);glazing.finish(shell);return shell;
}

// Distant sections share an inexpensive representation. The selected compartment
// gets the upholstered shells, metalwork, glazing and seatback entertainment.
function distantSeats(c:Cabin,places:Seat[],wood:T.Material,screen?:T.Material){
  const group=new T.Group(),cloth=new Batch(pad,standard('#ffffff',.80)),trim=new Batch(square,standard('#ffffff',.50)),desk=new Batch(block,wood);
  const displays=screen?new Batch(new T.PlaneGeometry(1,1),screen):undefined;
  const rear=screen?new Batch(block,standard('#ffffff',.56)):undefined;
  const pod=c.id==='first'||c.id==='business',club=c.id==='premium',w=c.width;
  for(const seat of places){
    const {x,z}=seat,side=Math.sign(x);
    const skin=screen?(pod?'#baad99':club?'#d1bfa7':'#2e435e'):seat.available?'#d6a561':pod?'#ab8c7c':club?'#b8a18b':'#3c5367';
    cloth.put(x,.49,z-.04,w,.22,pod?.62:.44,skin);
    cloth.put(x,.94,z+.22,w,.86,.17,skin,.10);
    const head=screen?(c.id==='business'?'#875767':club?'#c5ad94':pod?'#dacbb8':'#253955'):seat.available?'#d3a25c':pod?'#96605f':club?'#baa48b':'#57708d';
    cloth.put(x,1.26,z+.18,w*.92,.28,.19,head);
    if(!pod)cloth.put(x,1.316,z+.18,w*.65,.187,.20,club?'#e1c6a4':'#b8c3ce',.09);
    for(const a of [-1,1])trim.put(x+a*(w*.50+.015),.68,z,.06,.14,.46,'#615c56');
    if(pod){
      const outer=x+side*(w*.5+.20);
      desk.put(outer,.72,z-.02,.29,.10,c.pitch*.64);
      trim.put(x-side*(w*.5+.08),.61,z-.07,.067,1.20,c.pitch*.64,'#625b54');
      trim.put(x,.68,z-c.pitch*.61,w+.20,1.33,.09,'#67584a');
      if(displays)displays.put(x,1.09,z-c.pitch*.61+.047,w*.76,w*.428,1);
    }else if(displays&&rear){
      // The next compartment is visible along the aisle. Model the reverse
      // side of each extra row as well as the coloured headrest on its front.
      rear.put(x,.93,z+.266,w*1.03,.75,.16,club?'#ceb79e':'#bac1c3',.10);
      rear.put(x,1.094,z+.379,w*.83,w*.49,.039,'#252b31',.10);
      displays.put(x,1.094,z+.401,w*.76,w*.427,1,'#ffffff',.10);
      rear.put(x,.804,z+.345,w*.78,.212,.043,club?'#d3c9b6':'#a0a9ab',.10);
      trim.put(x,.871,z+.384,.069,.016,.014,'#505651',.10);
      trim.put(x,.948,z+.366,w*.71,.037,.030,'#35383b',.10);
      trim.put(x,.637,z+.317,w*.46,.081,.021,'#823637');
      rear.put(x,.577,z+.332,w*.77,.136,.051,club?'#625a54':'#263546',.10);
      for(const side of [-1,1])cloth.put(x+side*w*.392,1.24,z+.145,w*.14,.238,.15,head,.08);
      trim.put(x,.262,z+.07,w*.64,.34,.32,'#484642');
    }else{
      cloth.put(x,.952,z+.30,w,.70,.10,club?'#cbb89d':'#b6babc',.10);
      trim.put(x,1.08,z+.373,w*.77,.23,.022,'#273442',.1);
    }
  }
  for(const batch of [cloth,trim,desk,displays,rear])batch?.finish(group);return group;
}

function floorShadows(){
  const size=96,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=Math.abs((x+.5)/size*2-1),v=Math.abs((y+.5)/size*2-1);
    const radius=Math.pow(u**3.2+v**3.2,1/3.2);
    const alpha=1-T.MathUtils.smoothstep(radius,.23,.99),i=(y*size+x)*4;
    data[i]=data[i+1]=data[i+2]=20;data[i+3]=Math.round(142*alpha);
  }
  const map=new T.DataTexture(data,size,size,T.RGBAFormat);
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearFilter;map.needsUpdate=true;
  return new Batch(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
}

export function buildDeck(deck:Deck,finishes:CabinFinishes){
  const group=new T.Group();group.position.y=floorY(deck);
  const {wood,carpet,screen}=finishes;
  const structure=new T.Group();group.add(structure);
  const floor=new T.Mesh(new T.BoxGeometry(6.65,.13,52.2),carpet);floor.receiveShadow=true;floor.position.set(0,-.085,0);structure.add(floor);
  const interior=room(deck,finishes);interior.visible=false;group.add(interior);
  const cabinGroups:Partial<Record<Cabin['id'],T.Group>>={};
  const previews:Partial<Record<Cabin['id'],T.Group>>={};
  const sections:Partial<Record<Cabin['id'],T.Group>>={};
  const context=new T.Group(),outsideRows=new T.Group(),contact=floorShadows();
  const pipes=new Batch(block,standard('#c6b8a3',.46,.17));context.add(outsideRows);
  for(const side of [-1,1]){
    pipes.put(side*3.31,.135,0,.12,.28,51.9);
    pipes.put(side*3.31,.292,0,.15,.046,51.9);
  }
  pipes.finish(structure);
  for(const cabin of cabins.filter(c=>c.deck===deck)){
    const places=seatsIn(cabin.id),coach=cabin.id==='premium'||cabin.id==='economy';
    const leading=coach?places.filter(s=>s.row===cabin.rows[0]).map(s=>({...s,z:s.z-cabin.pitch,available:false})):[];
    const furnished=places.concat(leading),preview=distantSeats(cabin,furnished,wood);group.add(preview);previews[cabin.id]=preview;
    const seats=seatModels(cabin,furnished,screen,finishes.cityScreen,wood);group.add(seats);cabinGroups[cabin.id]=seats;
    const shell=sectionShell(cabin,carpet);shell.visible=false;group.add(shell);sections[cabin.id]=shell;
    const extra:Seat[]=[];
    const isAft=cabin.id==='economy'||cabin.id==='business';
    const template=places.filter(s=>s.row===cabin.rows[0]);
    const limits=[cabin.z+cabin.rows.length*cabin.pitch,isAft?21.7:-9.0];
    for(let z=limits[0];z<=limits[1];z+=cabin.pitch){
      for(const original of template)extra.push({...original,z,available:false});
    }
    if(isAft)for(let z=cabin.z-cabin.pitch*(coach?2:1);z>-8;z-=cabin.pitch)for(const original of template)extra.push({...original,z,available:false});
    if(extra.length){
      outsideRows.add(distantSeats(cabin,extra,wood));
      interior.add(distantSeats(cabin,extra,wood,screen));
    }
    for(const s of furnished.concat(extra)){
      contact.put(s.x,-.016,s.z+.049,cabin.width*(coach?1.85:2.06),cabin.pitch*(coach?.95:.76),1,undefined,-Math.PI/2);
    }
  }
  const shade=contact.finish(interior);
  if(shade){shade.castShadow=false;shade.receiveShadow=false;shade.renderOrder=1;}
  const galley=new Batch(square,standard('#ffffff',.57)),counter=new Batch(block,wood);
  for(const z of [-23.9,-9.15,23.0]){
    for(const side of [-1,1]){
      galley.put(side*2.54,.82,z,1.11,1.60,.72,'#d6c7b1');counter.put(side*2.54,1.63,z,1.13,.04,.76);
      for(let i=0;i<3;i++)galley.put(side*2.54,.32+i*.44,z+.373,.91,.40,.022,'#a69e94');
      galley.put(side*.68,.84,z,.96,1.66,.19,'#c4baa9');
    }
  }
  galley.finish(context);counter.finish(context);group.add(context);
  return {group,context,outsideRows,interior,cabinGroups,previews,structure,sections};
}
