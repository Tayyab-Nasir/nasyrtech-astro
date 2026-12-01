import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { seatModels } from './furnishings';
import { cabins, floorY, seatsIn, type Cabin, type Deck, type Seat } from './inventory';

const standard = (color: T.ColorRepresentation, roughness=.68, metalness=.03) => new T.MeshStandardMaterial({color,roughness,metalness});
const block = new RoundedBoxGeometry(1,1,1,1,.12);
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

function patternedTexture(kind:'carpet'|'wood'){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const c=canvas.getContext('2d')!, img=c.createImageData(256,256);let seed=12387;
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=(seed/4294967296-.5),i=(x+y*256)*4;
    const grain=kind==='wood'?Math.sin(y*.69+1.9*Math.sin(x*.017+y*.019))*.060+Math.sin(y*.14+.8*Math.sin(x*.022))*.08+noise*.08:((x+y)%3===0?.08:-.03)+noise*.36;
    const rgb=kind==='wood'?[166,124,84]:[68,61,62];
    rgb.forEach((value,k)=>img.data[i+k]=value*(1+grain));img.data[i+3]=255;
  }
  c.putImageData(img,0,0);const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(kind==='carpet'?5:1,kind==='carpet'?27:1);t.anisotropy=4;return t;
}

function screenMaterial(){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=432;
  const c=canvas.getContext('2d')!,g=c.createLinearGradient(70,0,650,432);g.addColorStop(0,'#101e30');g.addColorStop(1,'#263f4c');c.fillStyle=g;c.fillRect(0,0,768,432);
  c.strokeStyle='#435461';c.lineWidth=1;
  for(let x=0;x<820;x+=48){c.beginPath();c.moveTo(x,0);c.lineTo(x-80,432);c.stroke();}
  for(let y=30;y<432;y+=40){c.beginPath();c.moveTo(0,y);c.lineTo(768,y);c.stroke();}
  const lands=[[[111,98],[143,71],[170,81],[175,106],[150,120]],[[189,105],[220,88],[255,97],[280,71],[354,75],[378,49],[431,60],[455,27],[628,33],[725,108],[700,180],[627,167],[591,210],[570,267],[493,219],[470,180],[412,157],[382,137],[328,139],[294,121],[276,149],[252,135],[221,141],[197,134]],[[194,166],[271,151],[324,170],[372,197],[400,229],[367,254],[337,282],[292,341],[264,327],[235,266],[201,247],[179,207]],[[409,178],[462,196],[501,235],[456,257],[420,223]]];
  c.fillStyle='#3a5258';c.strokeStyle='#71817d';c.lineWidth=1.3;
  for(const ring of lands){c.beginPath();ring.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();c.stroke();}
  c.strokeStyle='#efd492';c.lineWidth=4;c.beginPath();c.moveTo(491,231);c.quadraticCurveTo(396,66,172,108);c.stroke();
  c.fillStyle='#fae3b2';for(const [x,y] of [[491,231],[172,108]]){c.beginPath();c.arc(x,y,6,0,Math.PI*2);c.fill();}
  c.font='bold 20px sans-serif';c.fillText('DXB',510,242);c.fillText('LHR',113,110);
  c.fillStyle='#f5e8ce';c.font='italic 26px Georgia';c.fillText('Cabin Atlas',33,43);c.font='17px sans-serif';c.fillText('EK 003',668,41);
  c.fillStyle='#0d1c2ae6';c.fillRect(0,316,768,116);c.fillStyle='#cdb987';c.font='16px sans-serif';c.fillText('YOUR FLIGHT',34,348);
  c.fillStyle='#fff2db';c.font='35px Georgia';c.fillText('Dubai to London',33,396);c.font='18px sans-serif';c.fillText('DXB   →   LHR',589,391);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshBasicMaterial({map,toneMapped:false});
}

const aperture=(a:number,r:number)=>Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.66)*r;
function windowLoop(w:number,h:number,n=40){
  return Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;return [aperture(a,w),1.38+aperture(a-Math.PI/2,h)];});
}
function windowPanel(){
  const s=new T.Shape();s.moveTo(-.495,0);s.lineTo(.495,0);s.lineTo(.495,2.10);s.lineTo(-.495,2.10);s.closePath();
  const hole=new T.Path();windowLoop(.338,.458).reverse().forEach(([x,y],i)=>i?hole.lineTo(x,y):hole.moveTo(x,y));hole.closePath();s.holes.push(hole);
  return new T.ShapeGeometry(s,20);
}
function windowWell(outer:[number,number,number],inner:[number,number,number]){
  const p:number[]=[],index:number[]=[];
  for(const [w,h,z] of [outer,inner])for(const [x,y] of windowLoop(w,h))p.push(x,y,z);
  for(let i=0;i<40;i++){const j=(i+1)%40;index.push(i,j,i+40,j,j+40,i+40);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(index);g.computeVertexNormals();return g;
}
function arch(){
  const pos:number[]=[], ix:number[]=[];
  for(const z of [-27.8,26.8]){
    for(let i=0;i<=32;i++){const a=i/32*Math.PI;pos.push(3.35*Math.cos(a),1.93+.56*Math.sin(a),z);}
  }
  for(let i=0;i<32;i++)ix.push(i,i+1,i+33,i+1,i+34,i+33);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(ix);geo.computeVertexNormals();return geo;
}

function room(deck:Deck,wood:T.Material,screen:T.Material){
  const group=new T.Group(),sidewall=standard('#e9dfd2',.63),finish=standard('#b7a89b',.40,.18),gasket=standard('#58595a',.50,.10);
  sidewall.side=finish.side=gasket.side=T.DoubleSide;
  const geometry=[windowPanel(),windowWell([.340,.46,0],[.237,.340,-.137]),windowWell([.237,.340,-.137],[.218,.320,-.145])];
  const materials=[sidewall,sidewall,gasket],panelCount=52;
  for(const side of [-1,1])for(let j=0;j<geometry.length;j++){
    const mesh=new T.InstancedMesh(geometry[j],materials[j],panelCount);
    for(let k=0;k<panelCount;k++){
      dummy.position.set(side*3.16,0,-25.5+k*.99);dummy.rotation.set(0,-side*Math.PI/2,0);dummy.scale.set(1,1,1);dummy.updateMatrix();mesh.setMatrixAt(k,dummy.matrix);
    }
    mesh.receiveShadow=true;group.add(mesh);
  }
  group.add(new T.Mesh(arch(),sidewall));
  const bins=new Batch(block,sidewall),stripe=new Batch(square,new T.MeshBasicMaterial({color:'#fff0c2'})), rail=new Batch(block,finish);
  const seams=new Batch(square,standard('#77726c',.70)),grilles=new Batch(block,standard('#5d605f',.54)),lights=new Batch(block,new T.MeshBasicMaterial({color:'#fff6d5'}));
  for(const side of [-1,1]){
    for(let i=0;i<33;i++){
      const z=-25+i*1.56;
      bins.put(side*2.42,2.13,z,1.40,.48,1.545);bins.put(side*2.40,1.985,z,1.21,.20,1.50);
      seams.put(side*1.766,2.095,z,.019,.016,1.49);rail.put(side*1.775,2.06,z,.048,.035,.24);
      rail.put(side*2.05,1.895,z,.28,.024,.65);grilles.put(side*2.05,1.876,z-.17,.094,.017,.090);
      lights.put(side*2.05,1.876,z+.025,.068,.019,.067);lights.put(side*2.05,1.876,z+.151,.068,.019,.067);
    }
    stripe.put(side*1.65,2.26,0,.045,.030,51.7);stripe.put(side*3.08,1.915,0,.048,.025,51.6);
    rail.put(side*3.13,.18,0,.09,.26,51.7);
    if(deck==='main'){
      bins.put(side*.65,2.26,0,1.25,.35,51.6);stripe.put(side*1.28,2.17,0,.036,.024,51.6);
    }
  }
  const bulk= new Batch(block,sidewall),bulkTrim=new Batch(block,wood),screens=new Batch(square,screen);
  const front=deck==='upper'?-23.05:-22.0;
  for(const at of [front,23.8]){
    bulk.put(0,1.15,at,6.45,2.32,.12);
    bulkTrim.put(0,1.08,at+.085,6.38,.073,.05);
    for(const x of [-2.24,0,2.24]) screens.put(x,1.44,at+.095,.72,.43,.025);
  }
  for(const batch of [bins,stripe,rail,seams,grilles,lights,bulk,bulkTrim,screens])batch.finish(group);
  return group;
}

function sectionShell(cabin:Cabin,carpet:T.Material){
  const shell=new T.Group(),first=cabin.z-cabin.pitch*.72,last=cabin.z+(cabin.rows.length-.32)*cabin.pitch;
  const length=last-first,center=(first+last)/2;
  const floor=new T.Mesh(new T.BoxGeometry(6.66,.16,length),carpet);floor.receiveShadow=true;floor.position.set(0,-.09,center);shell.add(floor);
  const panels=windowPanel(),pearl=standard('#e4dac8'),trim=new Batch(block,standard('#b9a58d',.42)),glazing=new Batch(block,standard('#86a1aa',.30,.18));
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
function distantSeats(c:Cabin,places:Seat[],wood:T.Material){
  const group=new T.Group(),cloth=new Batch(block,standard('#ffffff',.80)),trim=new Batch(square,standard('#ffffff',.50)),desk=new Batch(block,wood);
  const pod=c.id==='first'||c.id==='business',club=c.id==='premium',w=c.width;
  for(const seat of places){
    const {x,z}=seat,side=Math.sign(x);
    const skin=seat.available?'#d6a561':pod?'#b9a891':club?'#baaaa0':'#727b80';
    cloth.put(x,.49,z-.04,w,.22,pod?.62:.44,skin);
    cloth.put(x,.94,z+.22,w,.86,.17,skin,.10);cloth.put(x,1.26,z+.18,w*.76,.24,.14,seat.available?'#d3a25c':'#9d9283');
    for(const a of [-1,1])trim.put(x+a*(w*.50+.015),.68,z,.06,.14,.46,'#615c56');
    if(pod){
      const outer=x+side*(w*.5+.20);
      desk.put(outer,.72,z-.02,.29,.10,c.pitch*.64);
      trim.put(x-side*(w*.5+.08),.61,z-.07,.067,1.20,c.pitch*.64,'#625b54');
      trim.put(x, .68,z-c.pitch*.61,w+.20,1.33,.09,'#67584a');
    }else trim.put(x,1.08,z+.328,w*.77,.23,.022,'#374451',.1);
  }
  for(const batch of [cloth,trim,desk])batch.finish(group);return group;
}

export function buildDeck(deck:Deck){
  const group=new T.Group();group.position.y=floorY(deck);
  const wood=standard('#ffffff',.40,.08);wood.map=patternedTexture('wood');
  const carpet=standard('#ffffff',.98);carpet.map=patternedTexture('carpet');
  const structure=new T.Group();group.add(structure);
  const floor=new T.Mesh(new T.BoxGeometry(6.65,.13,52.2),carpet);floor.receiveShadow=true;floor.position.set(0,-.085,0);structure.add(floor);
  const screen=screenMaterial();const interior=room(deck,wood,screen);interior.visible=false;group.add(interior);
  const cabinGroups:Partial<Record<Cabin['id'],T.Group>>={};
  const previews:Partial<Record<Cabin['id'],T.Group>>={};
  const sections:Partial<Record<Cabin['id'],T.Group>>={};
  const context=new T.Group(),pipes=new Batch(block,standard('#c6b8a3',.46,.17));
  for(const side of [-1,1]){
    pipes.put(side*3.31,.135,0,.12,.28,51.9);
    pipes.put(side*3.31,.292,0,.15,.046,51.9);
  }
  pipes.finish(structure);
  for(const cabin of cabins.filter(c=>c.deck===deck)){
    const places=seatsIn(cabin.id),coach=cabin.id==='premium'||cabin.id==='economy';
    const leading=coach?places.filter(s=>s.row===cabin.rows[0]).map(s=>({...s,z:s.z-cabin.pitch,available:false})):[];
    const furnished=places.concat(leading),preview=distantSeats(cabin,furnished,wood);group.add(preview);previews[cabin.id]=preview;
    const seats=seatModels(cabin,furnished,screen,wood);group.add(seats);cabinGroups[cabin.id]=seats;
    const shell=sectionShell(cabin,carpet);shell.visible=false;group.add(shell);sections[cabin.id]=shell;
    const extra:Seat[]=[];
    const isAft=cabin.id==='economy'||cabin.id==='business';
    const template=places.filter(s=>s.row===cabin.rows[0]);
    const limits=[cabin.z+cabin.rows.length*cabin.pitch,isAft?21.7:-9.0];
    for(let z=limits[0];z<=limits[1];z+=cabin.pitch){
      for(const original of template)extra.push({...original,z,available:false});
    }
    if(isAft)for(let z=cabin.z-cabin.pitch*(coach?2:1);z>-8;z-=cabin.pitch)for(const original of template)extra.push({...original,z,available:false});
    if(extra.length)context.add(distantSeats(cabin,extra,wood));
  }
  const galley=new Batch(square,standard('#ffffff',.57)),counter=new Batch(block,wood);
  for(const z of [-23.9,-9.15,23.0]){
    for(const side of [-1,1]){
      galley.put(side*2.54,.82,z,1.11,1.60,.72,'#d6c7b1');counter.put(side*2.54,1.63,z,1.13,.04,.76);
      for(let i=0;i<3;i++)galley.put(side*2.54,.32+i*.44,z+.373,.91,.40,.022,'#a69e94');
      galley.put(side*.68,.84,z,.96,1.66,.19,'#c4baa9');
    }
  }
  galley.finish(context);counter.finish(context);group.add(context);
  return {group,context,interior,cabinGroups,previews,structure,sections};
}
