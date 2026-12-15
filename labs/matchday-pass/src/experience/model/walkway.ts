import * as T from 'three';
import { canvas, map, seeded } from './geometry';

// Printed aluminium wall panels. The survey's north axis is mirrored in Three.
export function mural(north:boolean) {
  const {el,ctx}=canvas(3072,768),rng=seeded(north?21:57);
  const base=ctx.createLinearGradient(0,0,0,768);
  base.addColorStop(0,'#131e47');base.addColorStop(.15,'#184492');
  base.addColorStop(.6,'#132d68');base.addColorStop(1,'#080e24');
  ctx.fillStyle=base;ctx.fillRect(0,0,3072,768);
  const direction=north?1:-1;
  for(let j=-3;j<16;j++){
    const x=j*244;
    ctx.fillStyle=['#05183180','#eb123790','#c70432cf','#89062bda','#10265436','#0f388d98'][((j+6)%6)];
    ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+244,0);ctx.lineTo(x+244-direction*467,768);ctx.lineTo(x-direction*467,768);ctx.fill();
  }
  ctx.fillStyle='rgba(4,9,29,.26)';
  for(let x=0;x<3072;x+=9)ctx.fillRect(x,0,2,768);
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='900 505px Arial';ctx.fillStyle='#ffffff10';
  ctx.fillText('1899',1536,385,2970);
  ctx.font='1000 208px Arial';ctx.fillStyle='#f8f5e7';
  ctx.fillText(north?'F C   B A R C E L O N A':'M É S   Q U E   U N   C L U B',1536,367,2650);
  ctx.fillStyle='#ffce56';
  for(let k=-2;k<=2;k++)ctx.fillRect(1536+k*30-8,529,16,49);
  ctx.fillRect(350,549,1040,5);ctx.fillRect(1682,549,1040,5);
  const shade=ctx.createLinearGradient(0,0,0,768);
  shade.addColorStop(0,'#02050e9e');shade.addColorStop(.23,'#02051a00');shade.addColorStop(.68,'#0408110d');shade.addColorStop(1,'#010414ba');
  ctx.fillStyle=shade;ctx.fillRect(0,0,3072,768);
  for(let i=0;i<44000;i++){ctx.fillStyle=i%2?'#ffffff12':'#0000001a';ctx.fillRect(rng()*3072,rng()*768,2,2);}
  const print=map(el);if(!north){print.repeat.x=-1;print.offset.x=1;}
  return new T.MeshStandardMaterial({map:print,roughness:.78,side:T.DoubleSide,emissiveMap:print,emissive:'#777786'});
}

export function rubberTile() {
  const {el,ctx}=canvas(512,512),rng=seeded(503);
  ctx.fillStyle='#323543';ctx.fillRect(0,0,512,512);
  for(let i=0;i<20000;i++){
    ctx.fillStyle=['#1d2132','#464752','#4e5262','#252839','#343748'][i%5];
    ctx.fillRect(rng()*512,rng()*512,1+rng()*2,1+rng()*2);
  }
  ctx.fillStyle='#131826';ctx.fillRect(0,0,512,3);ctx.fillRect(0,0,3,512);
  ctx.fillStyle='#52505c';ctx.fillRect(0,3,512,1);ctx.fillRect(3,0,1,512);
  const tile=map(el,true);
  const floor=new T.MeshStandardMaterial({map:tile,bumpMap:tile,bumpScale:.002,roughness:.76,metalness:.12,side:T.DoubleSide,vertexColors:true});
  floor.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=min(vMapUv.x,5.-vMapUv.x);
      float zone=.5-.5*cos((vMapUv.y*1.07-1.45)*1.995);
      outgoingLight*=.24+.58*smoothstep(0.,1.7,edge)-.18*zone;
      #include <opaque_fragment>
    `);
  };
  return floor;
}
