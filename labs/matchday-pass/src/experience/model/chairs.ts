import * as T from 'three';
import layout from '../venue-layout.json';
import { Builder, buyable, canvas, depthAt, floorAt, map, out, point, right, sideDepth, sideHalf, up, v, type Side, type StandId } from './geometry';
import { label, placeLabel, type Palette } from './materials';

export type SeatModel={id:string;mesh:T.Mesh;position:T.Vector3;eye:T.Vector3;forward:T.Vector3};
export type SeatMap=Record<StandId,Record<string,SeatModel>>;
const ids=Object.keys(layout.seatOffsets) as (keyof typeof layout.seatOffsets)[];
export const blockCenter:Record<Side,number>={north:4.0,south:0,east:-3.2,west:-3.2};
export const tierRows = 67;
export const terraceFloor = (row:number) => row < 37 ? floorAt(row) : 33.1 + (row-37)*.655;
export const terraceDepth = (row:number) => row < 37 ? depthAt(row) : 34.35 + (row-37)*.855;
export function boundaries(s:Side) {
  const h=sideHalf(s);
  return s==='east'||s==='west' ? [-h,-32,-11,11,32,h] : [-h,-19,-7.3,10,22,h];
}
function shell(detail:boolean) {
  const xyz:number[]=[],index:number[]=[],cols:number[]=[],uv:number[]=[];
  function skin(nx:number,ny:number,vertex:(u:number,v:number,layer:number)=>[number,number,number,number],slot=false) {
    const first=xyz.length/3,layerSize=(nx+1)*(ny+1);
    const offset=(i:number,j:number,f:number)=>first+f*layerSize+j*(nx+1)+i;
    const cut=(i:number,j:number)=>slot && j===3 && i>=nx*.33 && i<nx*.66;
    for(let f=0;f<2;f++)for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const [x,y,z,c]=vertex(i/nx,j/ny,f);
      xyz.push(x,y,z);cols.push(c*.99,c,c);uv.push(i/nx,j/ny);
    }
    function q(a:number,b:number,c:number,d:number){index.push(a,b,c,a,c,d);}
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++) {
      if(cut(i,j))continue;
      const a=offset(i,j,0),b=a+1,c=b+nx+1,d=c-1,e=a+layerSize,f=b+layerSize,g=c+layerSize,h=d+layerSize;
      q(a,d,c,b);q(e,f,g,h);
      if(i===0||cut(i-1,j))q(a,e,h,d);
      if(i===nx-1||cut(i+1,j))q(b,c,g,f);
      if(j===0||cut(i,j-1))q(a,b,f,e);
      if(j===ny-1||cut(i,j+1))q(d,h,g,c);
    }
  }
  skin(detail?12:5,detail?11:4,(u,t,l)=>{
    const ox=2*u-1, ax=Math.abs(ox), width=.197+.034*Math.sin(Math.PI*t)**.43-.009*(1-t)**5;
    const x=ox*width,y=.352+t*.513-.033*ax**7*t**4+.029*ax**4*(1-t)**3;
    const z=.102+.092*t-.073*ox*ox-.034*Math.exp(-((t-.36)**2)/.024)+l*(.030+.008*Math.sin(t*Math.PI));
    return [x,y,z,(l?.60:1)*(.20+.82*t**.65+.45*t**14)*(1-.24*ax**4)];
  },detail);
  skin(detail?8:4,detail?5:3,(u,t,l)=>{
    const ox=2*u-1,ax=Math.abs(ox),width=.193+.025*Math.sin(Math.PI*t)**.42;
    const edge=.027*ax**3+.015*(1-t)**4;
    const z=-.253+.326*t+.021*ax**5*(1-t)**3;
    return [ox*width,.443-.054*Math.sin(t*Math.PI)-.025*t+edge-l*.026,
      z,(l?.32:.32+.84*(1-t)**1.6)*(1-.08*ax**3)];
  });
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
type Stamp={p:T.Vector3;angle:number;tone:number;intensity:number};
const seatColours=['#164999','#154492','#13428e','#113f8c','#1c4b9a','#a0143b','#aa153e','#951639','#a21840','#ffdc54'];
const toneColors=seatColours.map(c=>new T.Color(c));
const chairSurface=new T.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.36,metalness:.024,side:T.DoubleSide,envMapIntensity:.52});
const support=new T.MeshStandardMaterial({color:'#242730',metalness:.46,roughness:.47});
function stamp(group:T.Group,geo:T.BufferGeometry,mat:T.Material,copies:Stamp[],colour=false) {
  if(!copies.length)return;
  const chair=new T.InstancedMesh(geo,mat,copies.length),ob=new T.Object3D(),mix=new T.Color();
  copies.forEach(({p,angle,tone,intensity},i)=>{ob.position.copy(p);ob.rotation.y=angle;ob.updateMatrix();chair.setMatrixAt(i,ob.matrix);
    if(colour)chair.setColorAt(i,mix.copy(toneColors[tone]).multiplyScalar(intensity));});
  chair.computeBoundingSphere();group.add(chair);return chair;
}
function silhouette() {
  const points:number[]=[],tones:number[]=[],indices:number[]=[];
  const back=[[-.204,.38,.098],[0,.36,.135],[.204,.38,.098],
    [-.225,.64,.124],[0,.65,.169],[.225,.64,.124],[-.183,.793,.157],[0,.815,.205],[.183,.793,.157]];
  const pan=[[-.195,.466,-.231],[0,.458,-.253],[.195,.466,-.231],[-.202,.420,.073],[0,.394,.073],[.202,.420,.073]];
  const strip=[[-.183,.776,.195],[0,.796,.238],[.183,.776,.195]];
  [...back,...pan,...strip].forEach((p,i)=>{
    points.push(...p);const c=i<3?.20:i<6?.69:i<9?1.18:i<12?1:i<15?.27:.79;tones.push(c,c,c);
  });
  const q=(a:number,b:number,c:number,d:number)=>indices.push(a,d,c,a,c,b);
  q(0,1,4,3);q(1,2,5,4);q(3,4,7,6);q(4,5,8,7);q(9,10,13,12);q(10,11,14,13);q(6,7,16,15);q(7,8,17,16);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('color',new T.Float32BufferAttribute(tones,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
function clustered(group:T.Group,g:T.BufferGeometry,m:T.Material,items:Stamp[],colour:boolean) {
  const regions=new Map<string,Stamp[]>();
  for(const s of items) {
    const bearing=Math.atan2(s.p.z,s.p.x),quadrant=Math.floor((bearing+Math.PI)*5/Math.PI);
    const key=quadrant+':'+(s.p.y>33?2:s.p.y>14?1:0);
    const cell=regions.get(key)??[];cell.push(s);regions.set(key,cell);
  }
  regions.forEach(cell=>stamp(group,g,m,cell,colour));
}
function shadows(group:T.Group,chairs:Stamp[]) {
  const {el,ctx}=canvas(64,64),g=ctx.createRadialGradient(32,31,1,32,32,31);
  g.addColorStop(0,'rgba(8,15,12,.87)');g.addColorStop(.41,'rgba(8,15,12,.60)');
  g.addColorStop(.72,'rgba(10,17,13,.24)');g.addColorStop(1,'rgba(8,15,12,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  const shape=new T.PlaneGeometry(.66,.95);shape.rotateX(-Math.PI/2);shape.translate(.012,.012,.022);
  const m=new T.MeshBasicMaterial({map:map(el),transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});
  clustered(group,shape,m,chairs,false);
}
function local(base:T.Vector3,a:number,x:number,y:number,z:number) {
  return v(base.x+x*Math.cos(a)+z*Math.sin(a),base.y+y,base.z-x*Math.sin(a)+z*Math.cos(a));
}
function decalSheet() {
  const {el,ctx}=canvas(1024,512);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 26px Arial';
  for(let i=0;i<96;i++){
    const x=i%8*128,y=Math.floor(i/8)*42;
    ctx.fillStyle='#fff4db';ctx.beginPath();ctx.roundRect(x+18,y+4,92,34,7);ctx.fill();
    ctx.fillStyle='#111936';ctx.fillText(String(i+1).padStart(2,'0'),x+64,y+22);
  }
  const m=new T.MeshBasicMaterial({map:map(el),transparent:true,alphaTest:.48,side:T.DoubleSide,vertexColors:true});return m;
}
function bracket() {
  const b=new Builder();
  b.beam(support,v(0,.03,.1),v(0,.32,.1),.057,.085);
  b.box(support,v(0,.033,.095),.18,.05,.22);
  b.box(support,v(0,.33,.11),.344,.046,.082);
  for(const sign of [-1,1]) {
    b.tube(support,v(sign*.176,.43,.087),v(sign*.199,.43,.087),.041,10);
    b.tube(support,v(sign*.199,.43,.087),v(sign*.204,.43,.087),.016,8);
    b.beam(support,v(sign*.15,.33,.115),v(sign*.169,.54,.164),.048,.048);
    b.beam(support,v(sign*.15,.335,.115),v(sign*.15,.365,-.145),.032,.043);
    b.tube(support,v(sign*.226,.328,.061),v(sign*.226,.526,.115),.014,6);
    b.tube(support,v(sign*.226,.528,.114),v(sign*.226,.554,-.12),.019,6);
    b.box(support,v(sign*.226,.549,-.040),.037,.033,.195);
  }
  return (b.flush().children[0] as T.Mesh).geometry;
}
function rim(group:T.Group,base:T.Vector3,angle:number,space:boolean,colour:string) {
  const b=new Builder(),m=new T.MeshBasicMaterial({color:colour,toneMapped:false});
  const paths=space?[
    [[-.45,.026,-.38],[.45,.026,-.38],[.45,.026,.49],[-.45,.026,.49],[-.45,.026,-.38]]
  ]:[
    [[-.196,.385,.034],[-.226,.53,.058],[-.218,.79,.105],[-.193,.836,.129],[-.143,.855,.151],[.143,.855,.151],[.193,.836,.129],[.218,.79,.105],[.226,.53,.058],[.196,.385,.034]],
    [[-.194,.473,-.233],[-.14,.461,-.250],[.14,.461,-.250],[.194,.473,-.233]]
  ];
  for(const path of paths)for(let i=1;i<path.length;i++){
    const [x,y,z]=path[i-1],[a,c,d]=path[i];b.beam(m,local(base,angle,x,y,z),local(base,angle,a,c,d),space?.030:.015);
  }
  const line=b.flush();line.renderOrder=2;group.add(line);return {object:line,mat:m};
}
export function buildSeats(parent:T.Group,build:Builder,marks:T.Group,p:Palette) {
  const seats:SeatMap={north:{},east:{},west:{}}, rims:Record<string,{object:T.Group;mat:T.MeshBasicMaterial}>={};
  const otherPlaces:Record<StandId,Map<number,{p:T.Vector3;label:string}>>={north:new Map(),east:new Map(),west:new Map()};
  const far:Stamp[]=[], near:Stamp[]=[],medium:Stamp[]=[], angleFor=(side:Side)=>Math.atan2(out[side].x,out[side].z);
  const decal=decalSheet(), hitMat=new T.MeshBasicMaterial({visible:false,side:T.DoubleSide});
  const high=shell(true),coarse=silhouette();
  const type=canvas(132,15);
  type.ctx.font='900 14px Arial';type.ctx.textBaseline='top';type.ctx.textAlign='center';type.ctx.fillStyle='white';
  type.ctx.fillText('BARCELONA',66,0,126);const letters=type.ctx.getImageData(0,0,132,15).data;
  function place(pos:T.Vector3,angle:number,quality:number,number:number,ivory=false) {
    const jitter=Math.abs(Math.round(Math.sin(pos.x*73.27+pos.z*34.7)*4937.6+pos.y*75.9));
    const bearing=Math.atan2(pos.z,pos.x); const garnet=Math.floor((bearing+Math.PI+.1)*4.7+(pos.y<13?.10:pos.y<26?1.38:3.01))%4<=1;
    const h=ivory?9:garnet?5+jitter%4:jitter%5;
    const tier=pos.y<14?(pos.y-1.45)/11:pos.y<26?(pos.y-15.35)/9.5:(pos.y-33.1)/20;
    const overhang=1.24-.82*Math.max(0,Math.min(1,tier))**3;
    const bounce=.98+.19*Math.sin(pos.x*.082+pos.z*.077);
    const beamShade=.91+.25*Math.cos(bearing*26+pos.y*.17)+.14*Math.sin(bearing*18-pos.y*.09);
    (quality===2?near:quality===1?medium:far).push({p:pos,angle,tone:h,intensity:overhang*bounce*beamShade});
    if(quality!==2)return;
    const i=(number-1+96)%96, x=i%8*128, y=Math.floor(i/8)*42;
    const q=(a:number,b:number)=>local(pos,angle,a,.791+b,.168+b*.16);
    // The seating sticker faces the pitch, on the top of the actual moulded shell.
    build.quad(decal,q(.061,-.021),q(-.061,-.021),q(-.061,.021),q(.061,.021),-.125,42/512,1,(x+128)/1024,1-(y+42)/512);
  }
  for(const s of ['north','east','south','west'] as Side[]) {
    const angle=angleFor(s), baseT=blockCenter[s], h=sideHalf(s),limits=boundaries(s);
    for(let row=0;row<tierRows;row++) {
      const f=terraceFloor(row), depth=terraceDepth(row)+.22;
      for(let n=Math.ceil((-h-baseT)/.52);n<=Math.floor((h-baseT)/.52);n++) {
        const t=baseT+n*.52;
        if(((row>=7 && row<11)||(row>=45 && row<49)) && (Math.abs(t-limits[1])<1.34||Math.abs(t-limits[4])<1.34))continue;
        if(limits.some(edge=>Math.abs(edge-t)<.72) || (s==='west' && row<6 && Math.abs(t)<2.92))continue;
        if(s!=='south' && row>=10 && row<=13 && t>=baseT+2.12 && t<=baseT+5.22)continue;
        if(row>=20 && row<=23 && Math.abs(Math.abs(t)-21.95)<1.25)continue;
        const nearBlock=s!=='south' && Math.abs(t-baseT)<7.7 && row<18;
        const midBlock=s!=='south' && Math.abs(t-baseT)<23 && row<20;
        if(s!=='south' && row<20 && t>limits[2]+.65 && t<limits[3]-.65 &&
            !((row===11||row===12) && n>=-1 && n<=2)) {
          const r=row<10?String(row+1):String.fromCharCode(65+row-10);
          const no=12+n>0?String(12+n):'L'+String(1-12-n);
          otherPlaces[s].set(row*1000+n,{p:local(point(s,t,depth,f),angle,0,.55,.135),
            label:layout.stands[s].block+' · Row '+r+' · Seat '+no});
        }
        // The club name is made from actual contrasting shells in the East Upper.
        const u=Math.floor(66+t/.52),v=36-row;
        const lettering=s==='east' && u>=0 && u<132 && v>=0 && v<15 && letters[(u+v*132)*4+3]>128;
        place(point(s,t,depth,f),angle,nearBlock?2:midBlock?1:0,12+n,lettering);
      }
    }
  }
  for(const [cx,cz,heading] of [[1,1,0],[-1,1,Math.PI/2],[-1,-1,Math.PI],[1,-1,Math.PI*1.5]]) {
    for(let row=0;row<tierRows;row++) {
      const r=7+terraceDepth(row)+.22, count=Math.floor(r*Math.PI/(2*.53));
      for(let i=1;i<count-1;i++){
        if(Math.abs(i-count/2)<1.2)continue;
        const a=heading+i*Math.PI/2/count,x=cx*33+r*Math.cos(a),z=cz*51+r*Math.sin(a);
        place(v(x,terraceFloor(row),z),Math.PI/2-a,0,i);
      }
    }
  }
  const wafer=new T.BoxGeometry(.465,.53,.27), accessHit=new T.BoxGeometry(.97,.14,.99);
  const accessibleMat=accessSymbol();
  for(const side of buyable) {
    const angle=angleFor(side),baseT=blockCenter[side];
    const deckY=floorAt(11)-.12,t0=baseT+3.65, deck=point(side,t0,10.56,deckY-.09);
    build.box(p.riser,deck,3.14,.19,2.87,angle);
    build.box(p.concrete,point(side,t0,9.16,deckY-.52),3.15,1,.11,angle);
    build.box(p.dark,point(side,t0,12.02,deckY+.55),3.15,1.16,.12,angle);
    const code=layout.stands[side].block;
    placeLabel(parent,label(code+'   /   ROW  P','LEVEL PLATFORM','#223a33','#eee5ce'),
      point(side,t0,11.946,deckY+.69),out[side].clone().negate(),2.08,.45);
    for(const [row,d,y] of [['B',9.90,7.47],['C',10.80,8.02]] as const)
      placeLabel(parent,label(row,'','#343b38','#e1e7d1'),point(side,blockCenter[side]-1.75,d-.025,y-.15),out[side].clone().negate(),.19,.15);
    const deckAt=(t:number,d:number,y:number)=>point(side,t,d,y);
    for(const edge of [baseT+2.12,baseT+5.19]){
      build.tube(p.guard,deckAt(edge,9.50,deckY+1.01),deckAt(edge,11.92,deckY+1.01),.024);
      for(const d of [9.53,11.9])build.tube(p.guard,deckAt(edge,d,deckY+.04),deckAt(edge,d,deckY+1.01),.021);
    }
    const accessSpace=point(side,baseT+3.12,10.57,deckY+.014);
    const symbol=new T.Mesh(new T.PlaneGeometry(.78,.78),accessibleMat);
    symbol.rotation.order='YXZ';symbol.rotation.x=-Math.PI/2;symbol.rotation.y=angle;symbol.position.copy(accessSpace);parent.add(symbol);
    const singleGuard=point(side,baseT+1.04,8.10,floorAt(11)+.35);
    build.tube(p.guard,singleGuard.clone().addScaledVector(right[side],-.32),singleGuard.clone().addScaledVector(right[side],.32),.023);
    for(const end of [-.32,.32]){
      const top=singleGuard.clone().addScaledVector(right[side],end);
      const shoe=top.clone().addScaledVector(up,-1.46);
      build.tube(p.guard,shoe,top,.021);build.box(p.steel,shoe,.107,.03,.14,angle);
    }
    for(const id of ids) {
      const [offset,height,forward]=layout.seatOffsets[id];
      const eye=v(...(layout.stands[side].eye as [number,number,number])).addScaledVector(right[side],offset)
        .addScaledVector(up,height).addScaledVector(out[side],-forward);
      const base=eye.clone().addScaledVector(up,-1.18);
      const space=id==='p01';
      if(id==='p02')place(base,angle,2,2);
      const pos=space?base.clone().addScaledVector(up,.06):local(base,angle,0,.58,.105);
      const hit=new T.Mesh(space?accessHit:wafer,hitMat);hit.position.copy(pos);hit.rotation.y=angle;
      hit.name=side+' / '+id.toUpperCase();parent.add(hit);
      seats[side][id]={id,mesh:hit,position:pos,eye,forward:out[side].clone().negate()};
      const token=rim(marks,base,angle,space,'#e4bd70');token.object.visible=false;rims[side+id]=token;
    }
  }
  clustered(parent,coarse,chairSurface,far,true);
  shadows(parent,far);
  const midShell=shell(false),mount=bracket();
  const groups=new Map<StandId,{detail:T.Group;distant:T.Group}>();
  for(const side of buyable){
    const facing=angleFor(side),sameStand=(s:Stamp)=>Math.abs(s.angle-facing)<.001;
    const nearChairs=near.filter(sameStand),midChairs=medium.filter(sameStand),all=[...nearChairs,...midChairs];
    const detail=new T.Group(),distant=new T.Group();parent.add(detail,distant);
    clustered(detail,midShell,chairSurface,midChairs,true);clustered(detail,high,chairSurface,nearChairs,true);
    stamp(detail,mount,support,nearChairs);clustered(distant,coarse,chairSurface,all,true);
    shadows(parent,all);groups.set(side,{detail,distant});
  }
  function setDetail(stand?:StandId){
    for(const [side,{detail,distant}] of groups){detail.visible=stand===side;distant.visible=stand!==side;}
  }
  function inspectUnreleased(s:StandId,raycaster:T.Raycaster) {
    const {direction:d,origin:o}=raycaster.ray,normal=out[s],tangent=right[s];
    const velocity=d.x*normal.x-d.z*normal.z;
    if(Math.abs(velocity)<.0001)return null;
    const radial=o.x*normal.x-o.z*normal.z,along=o.x*tangent.x-o.z*tangent.z,lateral=d.x*tangent.x-d.z*tangent.z;
    let nearest=Infinity,record:{p:T.Vector3;label:string}|undefined;
    for(let row=0;row<20;row++){
      const distance=(sideDepth(s)+depthAt(row)+.355-radial)/velocity;
      if(distance<raycaster.near || distance>raycaster.far || distance>=nearest)continue;
      const height=o.y+distance*d.y-floorAt(row);
      if(height<.32||height>.84)continue;
      const offset=along+lateral*distance-blockCenter[s],column=Math.round(offset/.52);
      if(Math.abs(offset-column*.52)>.224)continue;
      const here=otherPlaces[s].get(row*1000+column);
      if(here){nearest=distance;record=here;}
    }
    if(!record)return null;
    return {position:record.p.clone().setZ(-record.p.z),label:record.label,reason:'Not released for this fixture'};
  }
  return {seats,rims,setDetail,inspectUnreleased,count:far.length+medium.length+near.length};
}
function accessSymbol() {
  const {el,ctx}=canvas(192,192);ctx.fillStyle='#31594f';ctx.fillRect(0,0,192,192);
  ctx.strokeStyle=ctx.fillStyle='#e3e8d5';ctx.lineWidth=8;ctx.strokeRect(5,5,182,182);
  ctx.beginPath();ctx.arc(84,40,11,0,Math.PI*2);ctx.fill();
  ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=11;
  ctx.beginPath();ctx.moveTo(85,62);ctx.lineTo(85,101);ctx.lineTo(117,101);ctx.lineTo(134,134);ctx.lineTo(146,128);
  ctx.moveTo(86,79);ctx.lineTo(113,79);ctx.stroke();ctx.beginPath();ctx.arc(83,119,29,.15*Math.PI,1.44*Math.PI);ctx.stroke();
  return new T.MeshBasicMaterial({map:map(el),side:T.DoubleSide});
}
