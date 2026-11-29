import * as T from 'three';

export const v = (x: number, y: number, z: number) => new T.Vector3(x,y,z);
export const up = v(0,1,0);
export const frontDepth = 40, endDepth = 58, radius = 7;
export const blockRows = 20, upperRows = 17;
export const floorAt = (row:number) => row < blockRows ? 1.45 + row*.55 : 15.35 + (row-blockRows)*.59;
export const depthAt = (row:number) => row < blockRows ? row*.90 : 19.65 + (row-blockRows)*.88;
export type StandId = 'north' | 'east' | 'west';
export type Side = StandId | 'south';
export const sides:Side[] = ['north','east','south','west'];
export const buyable:StandId[] = ['north','east','west'];
export const out: Record<Side,T.Vector3> = {north:v(0,0,1),south:v(0,0,-1),east:v(1,0,0),west:v(-1,0,0)};
export const right: Record<Side,T.Vector3> = {north:v(1,0,0),south:v(-1,0,0),east:v(0,0,-1),west:v(0,0,1)};
export const sideDepth = (side:Side) => side==='east'||side==='west' ? frontDepth : endDepth;
export const sideHalf = (side:Side) => side==='east'||side==='west' ? endDepth-radius : frontDepth-radius;
export const point = (s: Side,t:number,d:number,y:number) => out[s].clone().multiplyScalar(sideDepth(s)+d).addScaledVector(right[s],t).setY(y);
export function ring(d:number,y:number) {
  const points:T.Vector3[] = [];
  for(const [x,z,heading] of [[1,1,0],[-1,1,Math.PI/2],[-1,-1,Math.PI],[1,-1,Math.PI*1.5]]) {
    for(let k=0;k<=9;k++) {
      const a=heading+k*Math.PI/18;
      points.push(v(x*(frontDepth-radius)+(radius+d)*Math.cos(a),y,z*(endDepth-radius)+(radius+d)*Math.sin(a)));
    }
  }
  return points;
}
export type Mat = T.Material;
type Batch = {positions:number[]; normals:number[]; uvs:number[]; colours:number[]; indices:number[]};
const unit = new T.BoxGeometry(1,1,1), lift = new T.Object3D();
const boxInd = unit.index!, boxPos=unit.getAttribute('position'), boxN=unit.getAttribute('normal'), boxUV=unit.getAttribute('uv');
const scratch=v(0,0,0), norm=new T.Matrix3(), colour = new T.Color();
export class Builder {
  group=new T.Group();
  private batches=new Map<Mat,Batch>();
  private batch(m:Mat) {
    let b=this.batches.get(m);
    if(!b) { b={positions:[],normals:[],uvs:[],colours:[],indices:[]}; this.batches.set(m,b); }
    return b;
  }
  quad(m:Mat,a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3, u=1,w=1, tint=1, u0=0,v0=0) {
    const s=this.batch(m), i=s.positions.length/3;
    const n=scratch.copy(b).sub(a).cross(new T.Vector3().subVectors(c,a)).normalize();
    for(const p of [a,b,c,d]) {
      s.positions.push(p.x,p.y,p.z);s.normals.push(n.x,n.y,n.z);s.colours.push(tint,tint,tint);
    }
    s.uvs.push(u0,v0,u0+u,v0,u0+u,v0+w,u0,v0+w);s.indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  box(m:Mat,p:T.Vector3,w:number,h:number,d:number,angle=0,tint=1) {
    lift.position.copy(p);lift.scale.set(w,h,d);lift.rotation.set(0,angle,0);this.cube(m,tint);
  }
  beam(m:Mat,a:T.Vector3,b:T.Vector3,w:number,depth=w,tint=1) {
    scratch.copy(b).sub(a);
    if(scratch.lengthSq()<1e-8) return;
    lift.position.copy(a).add(b).multiplyScalar(.5);lift.scale.set(w,scratch.length(),depth);
    lift.quaternion.setFromUnitVectors(up,scratch.normalize());this.cube(m,tint);
  }
  tube(m:Mat,a:T.Vector3,b:T.Vector3,r:number,sides=8) {
    const d=b.clone().sub(a).normalize(),axis=Math.abs(d.y)>.9?v(1,0,0):up;
    const cross=d.clone().cross(axis).normalize(),other=d.clone().cross(cross).normalize();
    for(let j=0;j<sides;j++) {
      const a0=j*Math.PI*2/sides,a1=(j+1)*Math.PI*2/sides;
      const u=cross.clone().multiplyScalar(r*Math.cos(a0)).addScaledVector(other,r*Math.sin(a0));
      const w=cross.clone().multiplyScalar(r*Math.cos(a1)).addScaledVector(other,r*Math.sin(a1));
      this.quad(m,a.clone().add(u),a.clone().add(w),b.clone().add(w),b.clone().add(u));
    }
  }
  private cube(m:Mat,tint:number) {
    lift.updateMatrix();norm.getNormalMatrix(lift.matrix);
    const s=this.batch(m), offset=s.positions.length/3;
    for(let j=0;j<boxPos.count;j++) {
      scratch.fromBufferAttribute(boxPos,j).applyMatrix4(lift.matrix);s.positions.push(scratch.x,scratch.y,scratch.z);
      scratch.fromBufferAttribute(boxN,j).applyNormalMatrix(norm);s.normals.push(scratch.x,scratch.y,scratch.z);
      s.uvs.push(boxUV.getX(j),boxUV.getY(j));s.colours.push(tint,tint,tint);
    }
    for(let j=0;j<boxInd.count;j++)s.indices.push(offset+boxInd.getX(j));
  }
  flush() {
    for(const [m,b] of this.batches) {
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(b.positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.normals,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(b.uvs,2));g.setAttribute('color',new T.Float32BufferAttribute(b.colours,3));g.setIndex(b.indices);
      g.computeBoundingSphere();this.group.add(new T.Mesh(g,m));
    }
    this.batches.clear();return this.group;
  }
}
export function seeded(seed:number) {return ()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;}
export function lit(hex:string,roughness=.72,metalness=.02) {
  return new T.MeshStandardMaterial({color:hex,roughness,metalness,side:T.DoubleSide,vertexColors:true});
}
export function plain(hex:string) {return new T.MeshBasicMaterial({color:hex,side:T.DoubleSide,vertexColors:true});}
export function canvas(w:number,h:number) {
  const el=document.createElement('canvas');el.width=w;el.height=h;
  return {el,ctx:el.getContext('2d')!};
}
export function map(el:HTMLCanvasElement,repeat=false) {
  const texture=new T.CanvasTexture(el);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  if(repeat)texture.wrapS=texture.wrapT=T.RepeatWrapping;
  return texture;
}
export function shade(hex:string,factor:number) {return colour.set(hex).multiplyScalar(factor).clone();}
