import * as T from 'three';
import { cabins, type Deck } from './inventory';

/** The row plates sit on the sloping underside of the stowage bins. Both
 * aisles and all of the printed row numbers share one texture and one draw. */
function rowPlates(deck:Deck) {
  const rows=cabins.filter(c=>c.deck===deck).flatMap(c=>c.rows.flatMap((row,i)=>
    [-1,1].map(side=>({row,side,z:c.z+i*c.pitch,
      letters:c.columns[i%c.columns.length].filter((_,index)=>Math.sign(c.x[index])===side).join(' ')}))));
  const tileWidth=256,tileHeight=64,cols=4,lines=Math.ceil(rows.length/cols);
  const canvas=document.createElement('canvas');canvas.width=cols*tileWidth;canvas.height=lines*tileHeight;
  const ctx=canvas.getContext('2d')!,positions:number[]=[],uvs:number[]=[],indices:number[]=[];
  rows.forEach(({row,side,z,letters},i)=>{
    const x=(i%cols)*tileWidth,y=Math.floor(i/cols)*tileHeight;
    ctx.fillStyle=deck==='upper'?'#59564e':'#66716e';ctx.fillRect(x,y,tileWidth,tileHeight);
    ctx.fillStyle='#eedbb7';ctx.fillRect(x+4,y+6,3,52);
    ctx.fillStyle='#fff8e9';ctx.font='600 44px Arial';ctx.textBaseline='middle';
    ctx.fillText(String(row),x+16,y+34);
    ctx.fillStyle='#c9d0c6';ctx.font='600 20px Arial';ctx.fillText(letters,x+89,y+34);
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const up=(v-.5)*.071;
      positions.push(side*(1.757-.58*up),2.055+.81*up,z+side*(u-.5)*.282);
      uvs.push((x+1+(tileWidth-2)*u)/canvas.width,1-(y+1+(tileHeight-2)*(1-v))/canvas.height);
    }
    const j=i*4;indices.push(j,j+1,j+2,j,j+2,j+3);
  });
  const face=new T.BufferGeometry();
  face.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  face.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  face.setIndex(indices);face.computeVertexNormals();
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.Mesh(face,new T.MeshStandardMaterial({map,roughness:.56}));
}

function curtain(side:number,upper:boolean) {
  const pos:number[]=[],colors:number[]=[],uv:number[]=[],indices:number[]=[];
  const dye=new T.Color(upper?'#887368':'#777a78'),tie=new T.Color(upper?'#ab957b':'#9c998c');
  const along=34,high=28;
  for(let j=0;j<=high;j++)for(let i=0;i<=along;i++){
    const u=i/along,v=j/high;
    const waist=Math.exp(-(((v-.464)/.16)**2)),width=.34-.228*waist+.041*v;
    const fold=Math.cos(Math.PI*2*(u*6.35+.09*v+.065*Math.sin(v*3.5+u*4)));
    const gathered=(.029+.013*v)*(1-.66*waist);
    const x=side*(1.83+(u-.50)*width+.035*waist);
    const y=.14+1.91*v+.018*fold*(1-v)**4;
    pos.push(x,y,-9.02+fold*gathered+.025*Math.sin(v*4.3+u*2));
    uv.push(u*.5,v*2);
    const c=(j===13?tie:dye).clone().multiplyScalar(.68+.31*(fold+1)/2);
    colors.push(c.r,c.g,c.b);
    if(i<along&&j<high){const k=j*(along+1)+i;indices.push(k,k+1,k+along+1,k+1,k+along+2,k+along+1);}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();return geo;
}

function advisoryLens() {
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=80;
  const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='#313832';ctx.fillRect(0,0,256,80);
  ctx.strokeStyle='#f3cf89';ctx.lineWidth=6;ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(20,55);ctx.lineTo(46,38);ctx.lineTo(60,49);ctx.lineTo(86,30);ctx.lineTo(93,35);ctx.lineTo(111,21);ctx.stroke();
  ctx.strokeRect(49,34,20,15);
  ctx.lineWidth=2;ctx.strokeStyle='#788078';ctx.beginPath();ctx.moveTo(132,13);ctx.lineTo(132,67);ctx.stroke();
  ctx.strokeStyle='#f3cf89';ctx.lineWidth=4;ctx.strokeRect(169,44,38,7);
  ctx.beginPath();ctx.moveTo(210,36);ctx.bezierCurveTo(222,25,202,22,211,13);ctx.stroke();
  ctx.strokeStyle='#e6aa81';ctx.beginPath();ctx.arc(191,41,31,0,Math.PI*2);ctx.moveTo(169,18);ctx.lineTo(213,62);ctx.stroke();
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshBasicMaterial({map,toneMapped:false});
}

/** These furnishings belong to the closed cabin alone. The cutaway and its
 * baked exterior flight keep their original roof and sightlines. */
export function cabinFittings(deck:Deck) {
  const fittings=new T.Group();fittings.add(rowPlates(deck));
  const upper=deck==='upper';
  const fabric=new T.MeshStandardMaterial({vertexColors:true,roughness:.98,side:T.DoubleSide});
  const rail=new T.CylinderGeometry(.009,.009,1.10,10),metal=new T.MeshStandardMaterial({color:'#9d9689',metalness:.62,roughness:.32});
  const lens=advisoryLens(),sign=new T.PlaneGeometry(.235,.072);
  for(const side of [-1,1]){
    const pleats=new T.Mesh(curtain(side,upper),fabric);
    pleats.castShadow=true;pleats.receiveShadow=true;fittings.add(pleats);
    const track=new T.Mesh(rail,metal);track.rotation.z=Math.PI*.5;track.position.set(side*1.48,2.055,-9.02);fittings.add(track);
    for(const z of [upper?-23.05:-22,23.8]){
      const plate=new T.Mesh(sign,lens);plate.rotation.y=z<0?0:Math.PI;
      plate.position.set(side*(upper?1.45:1.36),2.073,z+(z<0?.095:-.095));fittings.add(plate);
    }
  }
  return fittings;
}
