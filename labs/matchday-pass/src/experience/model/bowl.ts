import * as T from 'three';
import { Builder, buyable, out, point, right, ring, sideHalf, sides, up, v, type Side, type StandId } from './geometry';
import { boundaries,blockCenter,terraceDepth,terraceFloor,tierRows } from './chairs';
import { floodlights, LampBank, lounge } from './lighting';
import { label, placeLabel, type Palette } from './materials';

export type Section={id:string;stand:StandId|null;code:string;reason?:string;mesh:T.Mesh;center:T.Vector3;outline:T.Vector3[]};
function ribbon(b:Builder,m:T.Material,front:T.Vector3[],back:T.Vector3[],repeat=5,high=1) {
  for(let k=0;k<front.length;k++) {
    const j=(k+1)%front.length;
    b.quad(m,front[k],front[j],back[j],back[k],front[k].distanceTo(front[j])/repeat,high);
  }
}
function arc(cx:number,cz:number,a:number,r:number,y:number) {return v(cx*33+r*Math.cos(a),y,cz*51+r*Math.sin(a));}
export function buildBowl(world:T.Group,roof:T.Group,b:Builder,cover:Builder,p:Palette) {
  const boxes=lounge(), lights=new LampBank(), rack=floodlights(cover,p,lights);
  const targets:Section[]=[],hits=new T.MeshBasicMaterial({visible:false,side:T.DoubleSide});
  const suiteWall=new T.MeshStandardMaterial({color:'#584a41',emissive:'#322b20',emissiveIntensity:.22,roughness:.78,vertexColors:true});
  const upholstery=new T.MeshStandardMaterial({color:'#a38869',roughness:.64,metalness:.035,vertexColors:true});
  function sector(points:T.Vector3[],code:string,stand:StandId|null,reason:string|undefined) {
    const g=new T.BufferGeometry(), pos=points.flatMap(v=>v.toArray()), idx:number[]=[];
    const n=points.length/2;for(let i=0;i<n-1;i++){const j=2*n-1-i;idx.push(i,i+1,j-1,i,j-1,j);}
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeBoundingSphere();
    const mesh=new T.Mesh(g,hits);world.add(mesh);const center=new T.Vector3();
    points.forEach(v=>center.add(v));center.multiplyScalar(1/points.length);
    targets.push({id:stand??code,code,stand,reason,mesh,center,outline:points});
  }
  const labeled=new T.Group();world.add(labeled);
  const exitFace=label('SORTIDA','EXIT  /  SALIDA','#263c39','#e4edd8');
  for(const s of sides) {
    const limits=boundaries(s),half=sideHalf(s),normal=out[s].clone().negate(),angle=Math.atan2(out[s].x,out[s].z);
    for(const [tier,fs,ls] of [[0,0,19],[1,20,36],[2,37,tierRows-1]]) {
      const isUpper=tier>0,ds=terraceDepth(fs),de=terraceDepth(ls)+.87;
      const ys=terraceFloor(fs)+.5,ye=terraceFloor(ls)+1.04;
      for(let i=0;i<limits.length-1;i++) {
        const t1=limits[i]+.54,t2=limits[i+1]-.54;
        const num=(s==='east'?6:s==='west'?2:10)+i+tier*10;
        const code=s[0].toUpperCase()+String(num).padStart(2,'0'), book=!isUpper&&s!=='south'&&i===2;
        sector([point(s,t1,ds,ys),point(s,t2,ds,ys),point(s,t2,de,ye),point(s,t1,de,ye)],code,book?s as StandId:null,s==='south'?'Away allocation':isUpper?'Upper tier · not released':'Sold out');
      }
    }
    for(let row=0;row<tierRows;row++) {
      const f=terraceFloor(row),d=terraceDepth(row),r=row<20?.55:row<37?.59:.655,step=row<20?.90:row<37?.88:.855;
      const platform=s!=='south' && row>=10 && row<=13;
      const portal=(row>=7&&row<11)||(row>=45&&row<49);
      let spans=s==='west'&&row<6?[[-half,-2.83],[2.83,half]]:
        platform?[[-half,blockCenter[s]+2.05],[blockCenter[s]+5.24,half]]:[[-half,half]];
      if(portal)for(const t of [limits[1],limits[limits.length-2]])spans=spans.flatMap(([a,z])=>[[a,Math.min(z,t-1.27)],[Math.max(a,t+1.27),z]].filter(([low,high])=>high>low));
      for(const [l,h] of spans){
        const a=point(s,l,d,f),b0=point(s,h,d,f),c=point(s,h,d+step,f),e=point(s,l,d+step,f);
        b.quad(p.treads,e,c,b0,a,(h-l)/3,step/3,.87);
        b.quad(p.riser,a,b0,b0.clone().addScaledVector(up,-r),a.clone().addScaledVector(up,-r),(h-l)/3,r/3,.87);
        // One mounting beam follows the entire tier underneath the seat shells.
        b.beam(p.housing,point(s,l,d+.29,f+.205),point(s,h,d+.29,f+.205),.070,.082);
      }
      if(platform){
        for(const t of [blockCenter[s]+2.05,blockCenter[s]+5.24]) {
          const top=Math.max(f,7.40),bottom=Math.min(7.38,f-.55);
          b.quad(p.riser,point(s,t,d,bottom),point(s,t,d+step,bottom),point(s,t,d+step,top),point(s,t,d,top),step/3,1);
        }
      }
      for(const t of limits.slice(1,-1)) {
        if(portal && (t===limits[1]||t===limits[limits.length-2]))continue;
        const l=t-.65,h=t+.65,at=(t:number,d:number,y:number)=>point(s,t,d,y);
        b.quad(p.concrete,at(l,d+.06,f+.02),at(h,d+.06,f+.02),at(h,d+.48,f+.02),at(l,d+.48,f+.02),.45,.16);
        b.quad(p.concrete,at(l,d+.47,f+r*.5),at(h,d+.47,f+r*.5),at(h,d+step,f+r*.5),at(l,d+step,f+r*.5),.45,.16);
        b.quad(p.riser,at(l,d+.47,f+.01),at(h,d+.47,f+.01),at(h,d+.47,f+r*.5),at(l,d+.47,f+r*.5),.45,.1);
        for(const [dd,y] of [[d+.07,f+.025],[d+.48,f+r*.5+.007]]) {
          b.beam(p.warmSteel,at(l+.035,dd,y),at(h-.035,dd,y),.035,.038);
          for(const edge of [-.49,.49]){
            b.box(p.dark,at(t+edge,dd-.022,y-.043),.146,.068,.035,angle);
            b.box(p.practical,at(t+edge,dd-.042,y-.042),.085,.033,.018,angle);
          }
        }
        if(row%4===1 || row%4===2) {
          const a=at(t+.45,d+.1,f+.84),x=at(t+.45,d+.1+step,f+r+.84);
          b.tube(p.guard,a,x,.021);
          if(row%4===1)b.beam(p.guard,a,at(t+.45,d+.1,f+.013),.035);
          else b.beam(p.guard,x,at(t+.45,d+.1+step,f+r+.03),.035);
        }
      }
    }
    for(const start of [7,45]){
      const y=terraceFloor(start)-.12,d=terraceDepth(start)-.16,back=d+3.76;
      for(const t of [limits[1],limits[limits.length-2]]) {
        const at=(u:number,z:number,h:number)=>point(s,t+u,z,h);
        b.box(p.rubber,at(0,back+.05,y+1.0),2.20,2.12,.12,angle);
        b.box(p.rubber,at(0,(d+back)*.5,y+.028),2.24,.07,back-d,angle);
        b.box(p.dark,at(0,(d+back)*.5,y+2.27),2.50,.22,back-d,angle);
        for(const direction of [-1,1]) {
          b.box(p.concrete,at(direction*1.17,(d+back)/2,y+1.09),.19,2.18,back-d,angle);
          b.tube(p.guard,at(direction*1.19,d,y+.92),at(direction*1.19,back,y+3.17),.024);
          b.tube(p.warmSteel,at(direction*1.05,d,y+.87),at(direction*1.05,back-.25,y+.87),.025);
        }
        b.box(p.housing,at(0,d+.04,y+2.30),2.52,.29,.13,angle);
        placeLabel(labeled,exitFace,at(0,d-.045,y+2.30),normal,.99,.22);
        b.box(p.practical,at(0,d+.50,y+2.15),1.02,.025,.12,angle);
      }
    }
    for(const t of [-21.95,21.95]) {
      const sign=label('UPPER LEVEL','EXIT  /  CONCOURSE');placeLabel(labeled,sign,point(s,t,22.9,17.39),normal,3.1,.51);
      b.box(p.housing,point(s,t,22.95,16.50),2.6,1.72,.12,angle);
      for(const edge of [-1.42,1.42])b.box(p.concrete,point(s,t+edge,21.9,16.45),.12,1.64,2.1,angle);
    }
    for(let t=-half+1.45;t<half; t+=3.35){
      b.box(p.warmSteel,point(s,t,18.74,13.79),.075,1.76,.075,angle);
      const pane=(offset:number,y:number)=>point(s,t+offset,20.09,y);
      b.quad(boxes,pane(0,12.95),pane(3.35,12.95),pane(3.35,14.57),pane(0,14.57),.125,1,1,Math.floor(t/3.35)*.125);
      b.box(p.amber,point(s,t+1.63,18.82,14.48),3.29,.026,.04,angle);
      b.box(p.rubber,point(s,t+1.65,19.38,12.99),3.29,.075,1.53,angle);
      b.box(p.dark,point(s,t+1.65,19.48,14.60),3.29,.08,1.77,angle);
      b.box(p.glass,point(s,t+1.67,18.75,13.73),3.28,1.45,.046,angle);
      b.box(p.amber,point(s,t+1.64,19.76,14.40),2.88,.055,.055,angle);
      for(const offset of [.42,1.12,1.82]){
        b.box(upholstery,point(s,t+offset,19.32,13.37),.47,.095,.44,angle);
        b.box(upholstery,point(s,t+offset,19.49,13.66),.48,.57,.087,angle);
        b.box(p.steel,point(s,t+offset,19.32,13.17),.095,.34,.095,angle);
      }
      b.box(p.steel,point(s,t+1.7,18.65,13.65),.042,1.36,.042,angle);
    }
  }
  for(const [index,[cx,cz,start]] of [[1,1,0],[-1,1,Math.PI/2],[-1,-1,Math.PI],[1,-1,Math.PI*1.5]].entries()) {
    for(let row=0;row<tierRows;row++) {
      const d=terraceDepth(row),f=terraceFloor(row),step=row<20?.9:row<37?.88:.855,r=row<20?.55:row<37?.59:.655;
      for(let k=0;k<9;k++){
        const a=start+k*Math.PI/18,e=a+Math.PI/18,q=(angle:number,depth:number,y:number)=>arc(cx,cz,angle,7+depth,y);
        b.quad(p.treads,q(a,d,f),q(e,d,f),q(e,d+step,f),q(a,d+step,f),.5+(d/18),step/3,.87);
        b.quad(p.riser,q(a,d,f-r),q(e,d,f-r),q(e,d,f),q(a,d,f),.5+d/18,r/3,.87);
      }
    }
    for(const [tier,a,e] of [[0,0,19],[1,20,36],[2,37,tierRows-1]]) {
      const isUpper=tier>0;
      const points=(row:number,extra:number,dy:number)=>Array.from({length:10},(_,k)=>arc(cx,cz,start+k*Math.PI/18,7+terraceDepth(row)+extra,terraceFloor(row)+dy));
      sector([...points(a,0,.47),...points(e,.88,1.03).reverse()],['NE','NW','SW','SE'][index]+String(tier+1).padStart(2,'0'),null,isUpper?'Upper tier · not released':'Sold out');
    }
  }
  ribbon(b,p.housing,ring(18.15,12.12),ring(18.15,12.94),4);
  ribbon(b,p.sign,ring(18.11,12.20),ring(18.11,12.89),13.7);
  ribbon(b,p.dark,ring(18.1,12.94),ring(19.9,12.98),3);
  ribbon(b,p.riser,ring(18.6,12.93),ring(18.6,13.15),3);
  ribbon(b,p.concrete,ring(18.5,14.56),ring(20.05,14.74),3);
  ribbon(b,p.sign,ring(18.48,14.61),ring(18.48,15.31),14);
  ribbon(b,p.practical,ring(18.52,14.50),ring(18.52,14.535),10);
  ribbon(b,p.dark,ring(33.78,24.50),ring(33.78,25.29),3);
  ribbon(b,boxes,ring(20.28,12.98),ring(20.28,14.56),27);
  ribbon(b,p.riser,ring(59.85,49.2),ring(59.85,53.05),3);
  for(const s of buyable){
    placeLabel(labeled,label(({north:'N12',east:'E08',west:'W04'})[s],s.toUpperCase()+'  STAND'),point(s,blockCenter[s],18.04,12.62),out[s].clone().negate(),1.68,1.08);
  }
  function edgeAt(d:number,y:number) {
    const outer=ring(d,y),dense:T.Vector3[]=[];
    for(let i=0;i<outer.length;i++){
      const a=outer[i],z=outer[(i+1)%outer.length],n=Math.ceil(a.distanceTo(z)/5.5);
      for(let j=0;j<n;j++)dense.push(a.clone().lerp(z,j/n));
    }
    return dense;
  }
  // The outer fascia is physically separated into two hospitality decks.
  for(const y of [25.4,29.0]) {
    ribbon(b,p.concrete,ring(33.75,y),ring(41.1,y+.05),3,2.45);
    ribbon(b,p.riser,ring(33.75,y-.40),ring(33.75,y),3,.16);
    ribbon(b,p.sign,ring(33.68,y-.27),ring(33.68,y+.28),16,.85);
    ribbon(b,boxes,ring(37.6,y+.25),ring(37.6,y+2.75),34);
    ribbon(b,p.soffit,ring(33.5,y+2.76),ring(39.0,y+2.76),3,1.83);
    ribbon(b,p.warmSteel,ring(34.1,y+.48),ring(34.1,y+.58),3);
    ribbon(b,p.amber,ring(33.72,y+2.64),ring(33.72,y+2.71),3,1);
    const a=edgeAt(34.8,y+.24);for(let i=0;i<a.length;i++){
      const l=a[i],r=a[(i+1)%a.length],delta=r.clone().sub(l),h=delta.length(),n=Math.max(1,Math.round(h/2.07));
      for(let k=0;k<n;k++){
        const pos=l.clone().lerp(r,k/n),next=l.clone().lerp(r,(k+1)/n);
        b.beam(p.steel,pos,pos.clone().addScaledVector(up,2.5),.074,.088);
        b.quad(p.glass,pos,next,next.clone().addScaledVector(up,2.35),pos.clone().addScaledVector(up,2.35),h*.3,1);
        if(k%2===0){const mid=pos.clone().lerp(next,.50),dir=v(mid.x,0,mid.z).normalize();mid.addScaledVector(dir,1.46);
          b.box(p.warmSteel,mid.clone().addScaledVector(up,.48),.076,.93,.076);
          b.box(suiteWall,mid.clone().addScaledVector(up,.96),.82,.054,.74,Math.atan2(dir.x,dir.z));}
      }
    }
  }
  ribbon(b,p.dark,ring(33.67,31.83),ring(33.67,33.1),4);
  ribbon(b,p.sign,ring(33.55,32.1),ring(33.55,32.96),15);
  // Service gantry below the overhang and banks of aiming lights.
  const gantry=edgeAt(33.02,31.53);
  for(let i=0;i<gantry.length;i++){
    const a=gantry[i],c=gantry[(i+1)%gantry.length],mid=a.clone().lerp(c,.5);
    cover.beam(p.guard,a,c,.095);
    cover.beam(p.steel,a,a.clone().addScaledVector(up,.89),.106);
    cover.beam(p.steel,a,c.clone().addScaledVector(up,.83),.08);
    if(i%3===0)rack(mid,v(c.z-a.z,0,a.x-c.x).normalize(),.83);
  }
  // Roof ribs follow radial offsets of the same rounded stadium. Closely spaced
  // points are sampled by angle so every cable remains paired across rings.
  const roofStep=128, segment=(d:number,y:number,a:number)=>{
    const dx=Math.cos(a),dz=Math.sin(a),r=7+d,sx=(dx>=0?1:-1)*33,sz=(dz>=0?1:-1)*51;
    const limitX=(33+r)/Math.max(.00001,Math.abs(dx)),limitZ=(51+r)/Math.max(.00001,Math.abs(dz));
    if(Math.abs(dz*limitX)<=51)return v(dx*limitX,y,dz*limitX);
    if(Math.abs(dx*limitZ)<=33)return v(dx*limitZ,y,dz*limitZ);
    const p=sx*dx+sz*dz,disc=p*p-(sx*sx+sz*sz-r*r),along=p+Math.sqrt(Math.max(0,disc));
    return v(along*dx,y,along*dz);
  };
  const membrane=p.roof;
  const cables=new T.MeshStandardMaterial({color:'#9faaa7',metalness:.55,roughness:.46,side:T.DoubleSide});
  const shellMat=new T.MeshStandardMaterial({color:'#c9c8be',roughness:.92,vertexColors:true,side:T.DoubleSide});
  function dome(turn:number,depth:number){
    const a=2*Math.PI*turn/roofStep,t=(depth-2.5)/(63.0-2.5);
    const low=52.0+1.56*Math.cos(2*a),edge=54.58+1.15*Math.cos(2*a);
    const z=low+(edge-low)*t+3.42*Math.sin(Math.PI*t)-.36*Math.sin(Math.PI*(turn%2)/2)*(1-Math.abs(.5-t));
    return segment(depth,z,a);
  }
  for(let i=0;i<roofStep;i++){
    for(let j=0;j<7;j++){
      const depth=2.5+60.5*j/7,back=2.5+60.5*(j+1)/7;
      const a=dome(i,depth),c=dome(i+1,depth),d=dome(i+1,back),e=dome(i,back);
      cover.quad(membrane,a,c,d,e,1,1,1.32-.90*j/7+.10*(i%2));
      if(i%2===0){const anchor=a.clone().addScaledVector(up,-.15);cover.tube(cables,anchor,e.clone().addScaledVector(up,-.15),j%4===0?.16:.122,6);}
      if(i%2===0) {
        const sag=(x:number)=>.27+2.22*Math.sin(Math.PI*x/7);
        const lower=a.clone().addScaledVector(up,-sag(j)),next=e.clone().addScaledVector(up,-sag(j+1));
        cover.tube(cables,lower,next,.14,6);
        cover.beam(p.steel,lower,e,.105);
        cover.beam(p.steel,lower,dome(i+2,depth).addScaledVector(up,-sag(j)),.088);
        if(j===2||j===4)cover.tube(cables,lower,dome(i+2,back).addScaledVector(up,-sag(j+1)),.054,5);
        if(j>0)cover.tube(cables,lower,a,.034,5);
        if(j===2||j===5)cover.tube(cables,lower,e,.034,5);
      }
      if(j===2||j===5){
        const height=j===2?-2.02:-2.0;
        cover.tube(cables,a.clone().addScaledVector(up,height),c.clone().addScaledVector(up,height),.083,6);
      }
    }
    const tip=dome(i,2.5),to=dome(i+1,2.5),rim=dome(i,63),other=dome(i+1,63);
    cover.tube(cables,tip,to,.235,10); cover.beam(shellMat,rim,other,.48,.45);
    const stub=segment(62,50.6,Math.PI*2*i/roofStep); cover.beam(p.steel,stub,rim,.34,.58);
    const lower=tip.clone().addScaledVector(up,-1.62),next=to.clone().addScaledVector(up,-1.62);
    cover.beam(p.steel,tip,lower,.14);
    cover.beam(cables,lower,next,.19);
    cover.beam(p.steel,lower,to,.092);
    if(i%3===0) {
      rack(lower,v(tip.x,0,tip.z).normalize(),1.25);
      cover.tube(cables,lower,dome(i,10),.085,6);
    }
  }
  lights.mount(roof);
  // Pale open reinforced-concrete floors and posts form the exterior circulation galleries.
  for(const level of [5.0,14.0,23.0,32.0,41.0,49.3]){
    const a=ring(55,level-.48),c=ring(62.5,level),d=ring(62.5,level-.48);
    ribbon(b,p.concrete,a,c,3,2.5);ribbon(b,p.riser,d,c,3,.16);
    const walk=edgeAt(61.75,level);
    for(let k=0;k<walk.length;k++){
      const a=walk[k],z=walk[(k+1)%walk.length]; b.tube(p.warmSteel,a.clone().addScaledVector(up,1.06),z.clone().addScaledVector(up,1.06),.037,6);
      b.beam(p.steel,a,a.clone().addScaledVector(up,1.08),.042);
      if(k%2===0)b.beam(p.concrete,a.clone().addScaledVector(up,-.46),a.clone().addScaledVector(up,-8.45),.66,.85);
    }
  }
  const score=label('0     :     0','BARCELONA      /      REAL MADRID','#101935','#ffffff');
  for(const s of ['north','south'] as Side[]){
    const face=point(s,0,43.6,47.2);cover.box(p.housing,face,19.8,5.8,.48,Math.atan2(out[s].x,out[s].z));
    placeLabel(roof,score,face.clone().addScaledVector(out[s],-.27),out[s].clone().negate(),19.2,5.2);
  }
  return targets;
}
