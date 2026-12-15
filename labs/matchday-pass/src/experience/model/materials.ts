import * as T from 'three';
import { canvas, lit, map, plain, seeded, v } from './geometry';

const random=seeded(42907);
function grain(size:number,tone:number,scatter:number) {
  const {el,ctx}=canvas(size,size), img=ctx.createImageData(size,size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=(x+y*size)*4;
    const shade=tone+(random()-.5)*scatter+3*Math.sin(x*.13+y*.06)+2*Math.cos(y*.39-x*.031);
    img.data[i]=shade;img.data[i+1]=shade;img.data[i+2]=shade;img.data[i+3]=255;
  }
  ctx.putImageData(img,0,0);return map(el,true);
}
export function materials() {
  const beton=grain(128,215,27), rubberGrain=grain(128,185,18);
  const concrete=lit('#9c9da2',.92),treads=lit('#a7a6a0',.94),riser=lit('#78777b',.91);
  riser.emissive.set('#1a1924');riser.emissiveIntensity=.38;
  concrete.map=treads.map=riser.map=beton;
  const steel=lit('#45505a',.50,.32),warmSteel=lit('#94948f',.48,.30),dark=lit('#2a323b',.65,.18);
  const guard=lit('#aeb7b4',.32,.72), green=lit('#101c37',.42,.11),cream=lit('#e9dcc1',.6);
  const rubber=lit('#252936',.92);rubber.map=rubberGrain;
  const roof=lit('#728199',.61,.32),soffit=lit('#525b5a',.8,.22),glass=lit('#334675',.29,.38),housing=lit('#29303a',.6,.18);
  roof.emissive.set('#31405b');roof.emissiveIntensity=.36;
  soffit.emissive.set('#393a31');soffit.emissiveIntensity=.43;
  glass.transparent=true;glass.opacity=.19;glass.depthWrite=false;const amber=plain('#edbc70'), practical=plain('#fff3d9'),sign=signTexture();
  return {concrete,treads,riser,steel,warmSteel,dark,guard,green,cream,rubber,roof,soffit,glass,housing,amber,practical,sign};
}
export type Palette=ReturnType<typeof materials>;
function signTexture() {
  const {el,ctx}=canvas(1536,96);
  const band=ctx.createLinearGradient(0,0,1536,0);
  band.addColorStop(0,'#101942');band.addColorStop(.3,'#153591');band.addColorStop(.61,'#131941');
  band.addColorStop(.95,'#8e0d35');band.addColorStop(1,'#101942');
  ctx.fillStyle=band;ctx.fillRect(0,0,1536,96);
  for(let i=0;i<6;i++){
    ctx.fillStyle=i%2?'#fff1':'#0003';ctx.beginPath();ctx.moveTo(1030+i*32,96);
    ctx.lineTo(1090+i*32,0);ctx.lineTo(1119+i*32,0);ctx.lineTo(1059+i*32,96);ctx.fill();
  }
  ctx.fillStyle='#6078fd';ctx.fillRect(0,1,1536,2);
  ctx.textBaseline='middle';ctx.font='800 48px Arial, sans-serif';ctx.fillStyle='#ffffff';
  ctx.fillText('MATCHDAY   ·   BARCELONA',40,50,473);ctx.fillStyle='#c39860';ctx.fillRect(580,30,4,34);
  ctx.fillStyle='#ffffff';ctx.font='600 31px Arial, sans-serif';ctx.fillText('BARCELONA     /     REAL MADRID',646,51,344);
  ctx.textAlign='right';ctx.font='700 30px Arial, sans-serif';ctx.fillStyle='#f1d694';ctx.fillText('CAMP   NOU',1489,51);
  ctx.fillStyle='#03062440';for(let i=0;i<96;i+=3)ctx.fillRect(0,i,1536,1);
  const tile=map(el,true);tile.repeat.x=-1;
  const m=new T.MeshBasicMaterial({map:tile,side:T.DoubleSide,vertexColors:true});return m;
}
export function fieldTexture() {
  const {el,ctx}=canvas(960,1400),img=ctx.createImageData(el.width,el.height);
  for(let j=0;j<el.height;j++)for(let i=0;i<el.width;i++) {
    const x=(i/el.width-.5)*80,z=(j/el.height-.5)*116;
    const inPlay=Math.abs(x)<34 && Math.abs(z)<52.5;
    const stripe=(Math.floor((z+52.5)/5.25)%2===0?1:-1)*6.1+(Math.floor((x+34)/6.8)%2===0?2.5:-2.5);
    const fine=(random()-.5)*11.9+1.3*Math.sin(x*16+z*.11);
    const hue=4.4*Math.sin(x*.19+.6*Math.sin(z*.12))+1.8*Math.cos(z*.53+x*.28)+2.3*Math.cos(x*2.7)*Math.cos(z*.85)+2.1*Math.sin(z*3+x*.24)*Math.cos(x*1.8-z);
    const wear=12*Math.exp(-((Math.abs(z)-50.6)**2*.08+x*x*.08));
    const footprints=8*Math.exp(-((x+22)**2/270+(z-29)**2/345))+7*Math.exp(-((x-23)**2/330+(z+28)**2/380));
    const tone=(inPlay?stripe:-11)+hue+fine+footprints; const n=(j*el.width+i)*4;
    img.data[n]=62+tone*1.09+wear;img.data[n+1]=113+tone*.98-wear*.2;img.data[n+2]=29+tone*.57;img.data[n+3]=255;
  }
  ctx.putImageData(img,0,0);
  return map(el);
}
export function sky(scene:T.Scene) {
  scene.background=new T.Color('#344954');scene.fog=new T.FogExp2('#334a74',.00195);
  scene.add(new T.HemisphereLight('#dfebff','#524553',.51));
  const sun=new T.DirectionalLight('#fff4e5',1.42);sun.position.set(-18,82,12);sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-117;sun.shadow.camera.right=117;sun.shadow.camera.top=137;sun.shadow.camera.bottom=-137;sun.shadow.camera.near=.4;sun.shadow.camera.far=299;sun.shadow.bias=-.0003;sun.shadow.normalBias=.055;sun.shadow.radius=3;scene.add(sun);
  const cold=new T.DirectionalLight('#c4daff',1.12);cold.position.set(40,55,-52);scene.add(cold);
  const cross=new T.DirectionalLight('#eff6ff',.81);cross.position.set(-42,30,-45);scene.add(cross);
  const panorama=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
    vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 dir;
      float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.54);}
      float n(vec2 p){vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){vec3 d=normalize(dir);float y=max(0.,d.y), h=max(dot(normalize(vec2(-.8,-.35)),d.xz),0.);
        vec3 horizon=mix(vec3(.27,.36,.42),vec3(.65,.53,.41),h*h*.83);
        vec3 c=mix(horizon,vec3(.095,.19,.37),smoothstep(-.07,.53,y));c=mix(c,vec3(.015,.027,.089),smoothstep(.29,.91,y));
        vec2 p=d.xz*vec2(1.5,2.3)/(.11+y)+vec2(3.,8.);
        float cloud=.55*n(p)+.26*n(p*2.07)+.13*n(p*4.19)+.06*n(p*8.1);
        c+=vec3(.19,.20,.25)*smoothstep(.36,.79,cloud)*(1.-y);gl_FragColor=vec4(c,1.);
      }`});
  const dome=new T.Mesh(new T.SphereGeometry(440,32,14),panorama);dome.renderOrder=-3;scene.add(dome);
  return dome;
}
export function label(text:string, sub='', base='#0d1b35', accent='#eaeed9') {
  const {el,ctx}=canvas(640,144);ctx.fillStyle=base;ctx.fillRect(0,0,640,144);
  ctx.fillStyle=accent;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font=sub?'bold 60px Arial':'bold 71px Arial';ctx.fillText(text,320,sub?58:76,604);
  if(sub){ctx.font='bold 21px Arial';ctx.fillStyle='#cad5c1';ctx.fillText(sub,320,110,600);}
  const lettering=map(el);lettering.repeat.x=-1;lettering.offset.x=1;
  return new T.MeshBasicMaterial({map:lettering,side:T.FrontSide});
}
export function placeLabel(group:T.Group, material:T.Material,p:T.Vector3,normal:T.Vector3,width:number,height:number) {
  const item=new T.Mesh(new T.PlaneGeometry(width,height),material);item.position.copy(p);
  item.lookAt(p.clone().add(normal));group.add(item);return item;
}
