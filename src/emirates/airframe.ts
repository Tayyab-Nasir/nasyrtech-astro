import * as T from 'three';

const stations = [
  [-36.3, .06, .06, 1.15], [-35.8, .85, .59, 1.2], [-34.4, 1.78, 1.27, 1.38],
  [-31.8, 2.65, 2.30, 1.72], [-28.5, 3.26, 3.24, 1.92], [-24, 3.61, 3.85, 1.95],
  [-17, 3.62, 3.94, 1.96], [17, 3.61, 3.93, 1.97], [22, 3.49, 3.64, 2.05],
  [28, 2.80, 2.84, 2.27], [33, 1.60, 1.62, 2.48], [36.3, .10, .12, 2.65],
];
const mat = (color: T.ColorRepresentation, metalness = .12, roughness = .44) => new T.MeshStandardMaterial({ color, metalness, roughness });

function skinTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048; canvas.height = 512;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#f5f3ed'; c.fillRect(0, 0, 2048, 512);
  const z = (metres: number) => (metres + 36.3) / 72.6 * canvas.width;
  for (const side of [1, -1]) {
    c.save();
    if (side === -1) { c.translate(0, 512); c.scale(1, -1); }
    for (const row of [98, 141]) {
      for (let i = -27.3; i < 24.8; i += .76) {
        const x = z(i);
        if ([-24.2,-11.5,2.2,15.9,23.6].some(door => Math.abs(door-i) < .58)) continue;
        c.fillStyle = '#a8aeb0'; c.beginPath(); c.roundRect(x-2.5, row-3.2, 5.0, 6.4, 2); c.fill();
        c.fillStyle = '#34454e'; c.beginPath(); c.roundRect(x-1.7,row-2.4,3.5,4.8,1.4); c.fill();
      }
      for (const door of [-24.2, -11.5, 2.2, 15.9, 23.6]) {
        c.strokeStyle = '#92928d'; c.lineWidth = .95; c.beginPath(); c.roundRect(z(door)-8,row-7,16,19,3); c.stroke();
      }
    }
    c.fillStyle='#28353b'; c.beginPath(); c.moveTo(z(-34),112);c.lineTo(z(-32.6),97);c.lineTo(z(-30.6),96);c.lineTo(z(-30.1),100);c.lineTo(z(-31.8),107);c.closePath();c.fill();
    c.save(); c.translate(z(-15),131); if(side===1)c.scale(-1,1);else c.scale(1,-1);
    c.fillStyle='#997330';c.textAlign='center';c.font='italic bold 38px Georgia';c.fillText('Emirates',0,0);c.restore();
    c.fillStyle='#b02539';c.beginPath();c.moveTo(z(17),170);c.bezierCurveTo(z(24),147,z(22),74,z(29),49);
    c.lineTo(z(35),58);c.bezierCurveTo(z(29),94,z(28),174,z(19),178);c.closePath();c.fill();
    c.restore();
  }
  const tex=new T.CanvasTexture(canvas); tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}

function fuselage() {
  const pos: number[]=[],uv: number[]=[],index: number[]=[];
  const steps=80;
  const curve = new T.CatmullRomCurve3(stations.map(s=>new T.Vector3(s[0],s[1],s[2])),false,'catmullrom',.32);
  for(let i=0;i<=108;i++) {
    const t=i/108, p=curve.getPoint(t), fi=t*(stations.length-1), lower=Math.min(stations.length-2,Math.floor(fi));
    const center=T.MathUtils.lerp(stations[lower][3],stations[lower+1][3],fi-lower);
    for(let j=0;j<=steps;j++) {
      const a=2*Math.PI*j/steps;
      pos.push(p.y*Math.sin(a),center+p.z*Math.cos(a),p.x);uv.push((p.x+36.3)/72.6,1-j/steps);
      if(i<108 && j<steps){const k=i*(steps+1)+j;index.push(k,k+steps+1,k+1,k+1,k+steps+1,k+steps+2);}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g;
}

// Cross-sections follow the swept leading and trailing edges of each aerofoil.
function foil(sections: number[][], side: number) {
  const pos: number[]=[], ix: number[]=[];
  for(const [x,y,lead,trail,thick] of sections){
    pos.push(x*side,y,lead,x*side,y+thick,lead+(trail-lead)*.32,x*side,y,trail,x*side,y-thick*.38,lead+(trail-lead)*.3);
  }
  for(let i=0;i<sections.length-1;i++)for(let j=0;j<4;j++){
    const a=i*4+j,b=i*4+(j+1)%4;ix.push(a,a+4,b,b,a+4,b+4);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(side===1?ix:ix.reverse());g.computeVertexNormals();return g;
}

export function makeAirframe(){
  const group=new T.Group();
  const open={value:-38},rim={value:2.9};
  const skin=new T.MeshStandardMaterial({map:skinTexture(),roughness:.34,metalness:.22,side:T.DoubleSide});
  skin.onBeforeCompile=shader=>{
    shader.uniforms.uOpenZ=open;shader.uniforms.uRim=rim;
    shader.vertexShader='varying vec3 vHull;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHull=position;');
    shader.fragmentShader='varying vec3 vHull;uniform float uOpenZ;uniform float uRim;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vHull.z > -25.8 && vHull.z < min(24.3,uOpenZ) && vHull.y > uRim) discard;');
  };
  group.add(new T.Mesh(fuselage(),skin));
  const aluminum=mat('#cdd0cf',.45,.32), enamel=mat('#f4f3ed',.27,.26),rimMetal=mat('#b5bdbe',.79,.22),dark=mat('#26333a',.54,.39);
  aluminum.side=T.DoubleSide;
  const finPaint = document.createElement('canvas');finPaint.width=finPaint.height=256;
  const f=finPaint.getContext('2d')!;f.fillStyle='#f3f2eb';f.fillRect(0,0,256,256);
  for(const [color,offset] of [['#157359',-48],['#202b2b',6],['#b72839',63]] as const){
    f.fillStyle=color;f.beginPath();f.moveTo(offset,256);f.bezierCurveTo(offset+69,163,offset+63,119,offset+141,0);f.lineTo(offset+191,0);f.bezierCurveTo(offset+124,117,offset+142,162,offset+51,256);f.closePath();f.fill();
  }
  const finTex=new T.CanvasTexture(finPaint);finTex.colorSpace=T.SRGBColorSpace;
  const finGeo=new T.BufferGeometry();finGeo.setAttribute('position',new T.Float32BufferAttribute([0,4.4,18.6,0,15.2,30,0,15.35,33.3,0,3.8,32.9],3));
  finGeo.setAttribute('uv',new T.Float32BufferAttribute([0,0,.49,1,1,1,1,0],2));finGeo.setIndex([0,1,2,0,2,3]);finGeo.computeVertexNormals();
  group.add(new T.Mesh(finGeo,new T.MeshStandardMaterial({map:finTex,side:T.DoubleSide,roughness:.35})));
  const fanBlades=new T.BoxGeometry(.105,1.9,.07);
  const engineShell=new T.LatheGeometry([new T.Vector2(.67,-2.75),new T.Vector2(1.13,-2.24),new T.Vector2(1.26,-1.18),new T.Vector2(1.27,1.35),new T.Vector2(1.21,2.02),new T.Vector2(1.04,2.12),new T.Vector2(.98,1.64)],48);
  for(const side of [-1,1]){
    group.add(new T.Mesh(foil([[2.45,.34,-9.8,9.0,1.12],[8.8,.42,-7.2,8.8,.95],[17,.9,-3.9,8.9,.60],[29,2.35,3.5,11.8,.36],[39.0,4.14,9.2,12.1,.12],[39.7,4.8,10.55,11.9,.05]],side),aluminum));
    group.add(new T.Mesh(foil([[1.15,2.84,21.5,30.5,.48],[14.5,4.34,29.7,33.5,.13]],side),aluminum));
    for(const [x,y,z] of [[11.7,-1.64,-5.9],[23.4,-.37,.2]]){
      const engine=new T.Group(); engine.position.set(x*side,y,z);
      const nacelle=new T.Mesh(engineShell,enamel);nacelle.rotation.x=-Math.PI/2;engine.add(nacelle);
      const intake=new T.Mesh(new T.TorusGeometry(1.12,.09,12,48),rimMetal);intake.position.z=-2.05;engine.add(intake);
      const disc=new T.Mesh(new T.CircleGeometry(1.03,40),dark);disc.rotation.y=Math.PI;disc.position.z=-1.78;engine.add(disc);
      for(let j=0;j<9;j++){const blades=new T.Mesh(fanBlades,rimMetal);blades.position.z=-1.81;blades.rotation.z=j*Math.PI/9;engine.add(blades);}
      const spinner=new T.Mesh(new T.ConeGeometry(.31,.55,18),rimMetal);spinner.rotation.x=-Math.PI/2;spinner.position.z=-1.95;engine.add(spinner);
      const pylon=new T.Mesh(new T.BoxGeometry(.52,1.85,3.45),aluminum);pylon.position.set(0,1.4,1.1);pylon.rotation.x=-.3;engine.add(pylon);
      group.add(engine);
    }
  }
  return {group,open,rim};
}
