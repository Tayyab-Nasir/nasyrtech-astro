import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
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
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const c=canvas.getContext('2d')!;c.fillStyle=kind==='carpet'?'#473c3b':'#97633f';c.fillRect(0,0,128,128);
  for(let i=0;i<128;i++){
    const n=(Math.sin(i*13.8)*.5+.5);
    c.strokeStyle=kind==='carpet'?'rgba(212,191,171,'+(.02+n*.07)+')':'rgba(69,34,16,'+(.07+n*.18)+')';
    c.beginPath();c.moveTo(0,i);c.bezierCurveTo(43,i+n*4,81,i-n*5,128,i);c.stroke();
    if(kind==='carpet'){c.fillStyle='rgba(26,25,22,.13)';c.fillRect(i,0,1,128);}
  }
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(kind==='carpet'?6:1,kind==='carpet'?32:1);t.anisotropy=4;return t;
}

function screenMaterial(){
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=230;
  const c=canvas.getContext('2d')!, sky=c.createLinearGradient(0,0,384,230);sky.addColorStop(0,'#183846');sky.addColorStop(.6,'#416572');sky.addColorStop(1,'#a88968');
  c.fillStyle=sky;c.fillRect(0,0,384,230);
  c.strokeStyle='#b6c9c1';c.lineWidth=1;
  for(let i=0;i<8;i++){c.beginPath();c.ellipse(172,203,65+i*25,118+i*6,-.38,0,Math.PI*2);c.stroke();}
  c.lineWidth=2.4;c.strokeStyle='#f4d09d';c.beginPath();c.moveTo(64,144);c.quadraticCurveTo(162,63,299,106);c.stroke();
  c.fillStyle='#fff4d9';for(const [x,y] of [[64,144],[299,106]]){c.beginPath();c.arc(x,y,4,0,Math.PI*2);c.fill();}
  c.font='16px sans-serif';c.fillText('DXB',40,171);c.fillText('LHR',282,130);
  c.font='italic 25px Georgia';c.fillText('Cabin Atlas',17,36);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map});
}

function seatModels(cabin:Cabin,places:Seat[],screen:T.Material,wood:T.Material){
  const group=new T.Group(), cloth=new Batch(block,standard('#ffffff',.87)), frame=new Batch(block,standard('#ffffff',.47,.12)), veneer=new Batch(block,wood), display=new Batch(square,screen);
  const premium=cabin.id==='first'||cabin.id==='business';
  const screenSurface=new T.PlaneGeometry(1,1);
  const seatScreens=new Batch(screenSurface,screen);
  for(const seat of places){
    const {x,z}=seat,w=cabin.width, side=x<0?-1:1;
    const accent=seat.available?'#9e6939':'#74746d', leather=seat.available?(premium?'#c29667':cabin.id==='premium'?'#d0b58b':'#a3ac93'):'#9a9993';
    frame.put(x,.055,z,w+.17,.06,.83,'#453e35');
    frame.put(x,.23,z,w*.83,.33,.62,'#625b52');
    cloth.put(x,.48,z-.03,w,.20,.62,leather);
    // A slight recline, side bolsters and a separate head cushion keep the seat readable from above and eye level.
    cloth.put(x,.93,z+.29,w+.03,.94,.17,leather,.105);
    for(const s of [-1,1]){
      cloth.put(x+s*w*.43,.94,z+.23,w*.15,.79,.16,leather,.1);
      frame.put(x+s*(w*.52),.67,z-.015,.075,.13,.54,'#9d9080');
      frame.put(x+s*(w*.52),.746,z-.015,.081,.027,.51,'#d4c8b8');
    }
    cloth.put(x,1.25,z+.25,w*.72,.27,.18,accent,.10);
    frame.put(x,1.025,z+.401,w*.77,.42,.045,'#3c3731',.10);
    // The entertainment screen faces the passenger in the row behind.
    seatScreens.put(x,1.03,z+.431,w*.67,.305,1,undefined,.10);
    if(premium){
      const cx=x-side*(w*.50+.16);
      frame.put(cx,.56,z,.25,.86,cabin.pitch*.74,'#d3c4af');
      veneer.put(cx,1.002,z,.27,.045,cabin.pitch*.72);
      frame.put(cx,1.034,z-.15,.14,.02,.22,'#473d36');
      frame.put(x, .83, z+.52,w+ .31,1.45,.11,'#d5c8b5');
      frame.put(x+side*(w*.51+.06),.57,z-.01,.085,.91,cabin.pitch*.60,'#c7b49a');
      veneer.put(x,1.565,z+.52,w+.3,.036,.11);
      frame.put(x,1.09,z+.591,w*.9,.49,.045,'#473e35');
      display.put(x,1.09,z+.622,w*.80,.37,.009);
      if(cabin.id==='first'){
        const outer=x+side*(w*.50+.1);
        frame.put(outer,.82,z-.12,.085,1.50,1.78,'#dcccb7');
        veneer.put(outer,1.58,z-.12,.095,.034,1.77);
      }
    }
  }
  for(const batch of [cloth,frame,veneer,seatScreens,display])batch.finish(group);
  return group;
}

function windowPanel(){
  const s=new T.Shape();s.moveTo(-.49,0);s.lineTo(.49,0);s.lineTo(.49,2.1);s.lineTo(-.49,2.1);s.closePath();
  const h=new T.Path();h.absellipse(0,1.38,.242,.345,0,Math.PI*2,true,0);s.holes.push(h);
  return new T.ExtrudeGeometry(s,{depth:.065,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.029,bevelThickness:.019,curveSegments:20});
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
  const group=new T.Group(), sidewall=standard('#eee7d9',.74),finish=standard('#c3b5a4',.46);sidewall.side=T.DoubleSide;
  const panel=windowPanel(),trimGeo=new T.TorusGeometry(1,.081,7,40);
  const panelCount=52;
  for(const side of [-1,1]){
    const panels=new T.InstancedMesh(panel,sidewall,panelCount),trim=new T.InstancedMesh(trimGeo,finish,panelCount);
    for(let k=0;k<panelCount;k++){
      const z=-25.5+k*.99;
      dummy.position.set(side*3.27,0,z);dummy.rotation.set(0,-side*Math.PI/2,0);dummy.scale.set(1,1,1);dummy.updateMatrix();panels.setMatrixAt(k,dummy.matrix);
      dummy.position.set(side*3.17,1.38,z);dummy.scale.set(.262,.368,.21);dummy.updateMatrix();trim.setMatrixAt(k,dummy.matrix);
    }
    group.add(panels,trim);
  }
  group.add(new T.Mesh(arch(),sidewall));
  const bins=new Batch(block,sidewall),stripe=new Batch(square,new T.MeshBasicMaterial({color:'#ffdda4'})), rail=new Batch(block,finish);
  for(const side of [-1,1]){
    for(let z=-25;z<=25;z+=1.6){bins.put(side*2.37,2.06,z,1.42,.54,1.57);rail.put(side*1.66,1.99,z,.026,.029,1.34);}
    stripe.put(side*1.58,2.20,0,.035,.035,51.8);
    stripe.put(side*3.13,1.93,0,.035,.037,51.6);
    rail.put(side*3.19,.18,0,.09,.26,51.7);
  }
  const bulk= new Batch(block,sidewall),bulkTrim=new Batch(block,wood),screens=new Batch(square,screen);
  const front=deck==='upper'?-22.4:-21.17;
  for(const at of [front,23.8]){
    bulk.put(0,1.15,at,6.45,2.32,.12);
    bulkTrim.put(0,1.08,at+.085,6.38,.073,.05);
    for(const x of [-2.24,0,2.24]) screens.put(x,1.44,at+.095,.72,.43,.025);
  }
  for(const batch of [bins,stripe,rail,bulk,bulkTrim,screens])batch.finish(group);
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

export function buildDeck(deck:Deck){
  const group=new T.Group();group.position.y=floorY(deck);
  const wood=standard('#ffffff',.40,.08);wood.map=patternedTexture('wood');
  const carpet=standard('#ffffff',.98);carpet.map=patternedTexture('carpet');
  const structure=new T.Group();group.add(structure);
  const floor=new T.Mesh(new T.BoxGeometry(6.65,.13,52.2),carpet);floor.receiveShadow=true;floor.position.set(0,-.085,0);structure.add(floor);
  const screen=screenMaterial();const interior=room(deck,wood,screen);interior.visible=false;group.add(interior);
  const cabinGroups:Partial<Record<Cabin['id'],T.Group>>={};
  const sections:Partial<Record<Cabin['id'],T.Group>>={};
  const context=new T.Group(),pipes=new Batch(block,standard('#c6b8a3',.46,.17));
  for(const side of [-1,1]){
    pipes.put(side*3.31,.135,0,.12,.28,51.9);
    pipes.put(side*3.31,.292,0,.15,.046,51.9);
  }
  pipes.finish(structure);
  for(const cabin of cabins.filter(c=>c.deck===deck)){
    const places=seatsIn(cabin.id), seats=seatModels(cabin,places,screen,wood);group.add(seats);cabinGroups[cabin.id]=seats;
    const shell=sectionShell(cabin,carpet);shell.visible=false;group.add(shell);sections[cabin.id]=shell;
    const extra:Seat[]=[];
    const isAft=cabin.id==='economy'||cabin.id==='business';
    const template=places.filter(s=>s.row===cabin.rows[0]);
    const limits=[cabin.z+cabin.rows.length*cabin.pitch,isAft?21.7:-9.0];
    for(let z=limits[0];z<=limits[1];z+=cabin.pitch){
      for(const original of template)extra.push({...original,z,available:false});
    }
    if(isAft)for(let z=cabin.z-cabin.pitch;z>-8;z-=cabin.pitch)for(const original of template)extra.push({...original,z,available:false});
    if(extra.length)context.add(seatModels(cabin,extra,screen,wood));
  }
  group.add(context);
  return {group,context,interior,cabinGroups,structure,sections};
}
