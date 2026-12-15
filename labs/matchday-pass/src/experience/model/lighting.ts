import * as T from 'three';
import { Builder, canvas, map, plain, seeded, up, v } from './geometry';
import type { Palette } from './materials';

// Camera-facing diffraction and light scatter. One depth-tested draw per deck,
// including the tiny hot cores. Concrete and seats can occlude each emitter.
export class LampBank {
  private centres:number[]=[];
  private settings:number[]=[];
  add(point:T.Vector3, diameter:number, power:number, warmth=0) {
    this.centres.push(...point.toArray());
    this.settings.push(diameter,power,warmth);
  }
  mount(group:T.Group) {
    const plane=new T.PlaneGeometry(1,1);
    const geo=new T.InstancedBufferGeometry();
    geo.index=plane.index;geo.setAttribute('position',plane.attributes.position);
    geo.setAttribute('centre',new T.InstancedBufferAttribute(new Float32Array(this.centres),3));
    geo.setAttribute('lamp',new T.InstancedBufferAttribute(new Float32Array(this.settings),3));
    geo.instanceCount=this.centres.length/3;
    const glow=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
      vertexShader:`
        attribute vec3 centre,lamp;
        varying vec2 p;
        varying vec2 intensity;
        void main(){
          vec4 c=modelViewMatrix*vec4(centre,1.);
          p=position.xy*2.;
          intensity=vec2(lamp.y*smoothstep(.15,1.5,-c.z),lamp.z);
          c.xy+=position.xy*lamp.x;
          gl_Position=projectionMatrix*c;
        }`,
      fragmentShader:`
        varying vec2 p,intensity;
        void main(){
          float r=length(p);
          float halo=exp(-5.9*r)*.52+exp(-22.*r)*.64;
          float streak=exp(-4.8*abs(p.x)-125.*abs(p.y));
          vec3 rgb=mix(vec3(.54,.75,1.),vec3(1.,.58,.24),intensity.y);
          gl_FragColor=vec4(rgb,intensity.x*(halo+streak*.46)*(1.-smoothstep(.65,1.,r)));
        }`
    });
    glow.forceSinglePass=true;
    const mesh=new T.Mesh(geo,glow);mesh.frustumCulled=false;mesh.renderOrder=3;group.add(mesh);
  }
}

// Glazed hospitality lounges have light falloff, recessed lamps and timber fins
// at the back of the room. The chairs, mullions and balustrade sit in front.
export function lounge() {
  const {el,ctx}=canvas(2048,256),random=seeded(7214);
  for(let n=0;n<8;n++){
    const x=n*256, tint=random();
    const light=ctx.createLinearGradient(0,0,0,256);
    light.addColorStop(0,'#201b20');light.addColorStop(.18,'#705144');
    light.addColorStop(.22,'#ffedbf');light.addColorStop(.25,'#f2ab67');
    light.addColorStop(.64,'#a76949');light.addColorStop(1,'#1f1922');
    ctx.fillStyle=light;ctx.fillRect(x,0,256,256);
    for(let j=0;j<2;j++){
      const u=x+j*128+64, pool=ctx.createRadialGradient(u,63,1,u,63,108);
      pool.addColorStop(0,'#fff9d8');pool.addColorStop(1,'rgba(255,176,95,0)');
      ctx.fillStyle=pool;ctx.fillRect(u-64,0,128,220);
      ctx.fillStyle='#fff6de';ctx.fillRect(u-10,19,20,4);
    }
    ctx.fillStyle='#1d1720aa';
    for(let i=0;i<8;i++)ctx.fillRect(x+6*i,60,3,196);
    if(tint>.52){ctx.fillStyle='#1a1c28';ctx.fillRect(x+116,87,89,54);ctx.fillStyle='#364962';ctx.fillRect(x+119,90,83,48);}
    ctx.fillStyle='rgba(4,9,22,'+(tint<.19?.77:tint*.19)+')';ctx.fillRect(x,0,256,256);
    ctx.fillStyle='#181623';ctx.fillRect(x,0,5,256);ctx.fillRect(x,166,256,10);
  }
  return new T.MeshBasicMaterial({map:map(el,true),vertexColors:true,side:T.DoubleSide,toneMapped:false});
}

export function floodlights(b:Builder,p:Palette,lamps:LampBank) {
  const lens=plain('#f2fbff');lens.toneMapped=false;
  return (centre:T.Vector3,normal:T.Vector3,size:number)=>{
    const side=v(normal.z,0,-normal.x),angle=Math.atan2(normal.x,normal.z);
    const at=(x:number,y:number,z:number)=>centre.clone().addScaledVector(side,x*size).addScaledVector(up,y*size).addScaledVector(normal,z*size);
    b.box(p.dark,centre,4.58*size,.94*size,.45*size,angle);
    for(let j=-4;j<=4;j++){
      b.box(p.steel,at(j*.5,0,-.23),.46*size,.85*size,.11*size,angle);
      for(const h of [-.21,.21])b.box(lens,at(j*.5,h,-.32),.38*size,.31*size,.12*size,angle);
      if(j%3===0)lamps.add(at(j*.5,-.18,-.46),6.7*size,.92);
    }
    lamps.add(at(0,-.39,-.51),36*size,.92);
  };
}
