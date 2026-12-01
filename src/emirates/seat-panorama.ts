import { initialHeading, panoramaUrl, type Seat } from './inventory';

// Browsers without WebGL can still inspect a seat using the same spherical image.
export function createSeatPanorama(host:HTMLElement,onReady:(id:string)=>void) {
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false})!;
  canvas.tabIndex=0;canvas.className='seat-panorama';
  let seatId='',generation=0,yaw=0,pitch=-.10,frame=0,texture:ImageData|undefined;
  let pixels:ImageData|undefined,rays:Float32Array|undefined,drag:{x:number;y:number;yaw:number;pitch:number}|undefined;
  const pi=Math.PI;let headTurn=0,intendedYaw:number|undefined;
  function paint(){
    frame=0;if(!texture||!canvas.isConnected)return;
    const maxWidth=drag?520:880;
    const w=Math.max(1,Math.min(host.clientWidth,maxWidth)),h=Math.max(1,Math.round(w*host.clientHeight/Math.max(1,host.clientWidth)));
    if(!pixels||w!==canvas.width||h!==canvas.height){
      canvas.width=w;canvas.height=h;pixels=ctx.createImageData(w,h);rays=new Float32Array(w*h*3);
      const tan=Math.tan(40*pi/180);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const dx=(2*(x+.5)/w-1)*w/h*tan,dy=(1-2*(y+.5)/h)*tan,inv=1/Math.sqrt(dx*dx+dy*dy+1),i=(x+y*w)*3;
        rays[i]=dx*inv;rays[i+1]=dy*inv;rays[i+2]=-inv;
      }
    }
    const source=texture.data,dest=pixels.data,tw=texture.width,th=texture.height,cx=Math.cos(pitch),sx=Math.sin(pitch),cy=Math.cos(yaw),sy=Math.sin(yaw);
    const dirs=rays!;
    for(let i=0,k=0;i<dirs.length;i+=3,k+=4){
      const x=dirs[i],y=dirs[i+1],z=dirs[i+2],py=y*cx-z*sx,pz=y*sx+z*cx;
      const u=(.5+Math.atan2(x*cy-pz*sy,-x*sy-pz*cy)/(2*pi))*tw;
      const v=Math.max(0,Math.min(th-1,(.5-Math.asin(Math.max(-1,Math.min(1,py)))/pi)*th));
      const ix=Math.floor(u)%tw,iy=Math.floor(v),next=(ix+1)%tw;
      const a=(iy*tw+ix)*4,b=(iy*tw+next)*4,dy=iy+1<th?tw*4:0,fx=u-Math.floor(u),fy=v-iy;
      for(let c=0;c<3;c++)dest[k+c]=(source[a+c]*(1-fx)+source[b+c]*fx)*(1-fy)+(source[a+dy+c]*(1-fx)+source[b+dy+c]*fx)*fy;
      dest[k+3]=255;
    }
    ctx.putImageData(pixels,0,0);
  }
  function request(){if(!frame&&texture)frame=requestAnimationFrame(paint);}
  function stopTurn(){cancelAnimationFrame(headTurn);headTurn=0;intendedYaw=undefined;}
  function look(dir:string,animate=true){
    const sy=yaw,sp=pitch,toY=dir==='reset'?yaw+Math.atan2(-Math.sin(yaw),Math.cos(yaw)):(intendedYaw??yaw)+(dir==='left'?-1:1)*pi/4;
    const toP=dir==='reset'?-.04:pitch;stopTurn();
    if(!animate){yaw=toY;pitch=toP;request();return;}
    intendedYaw=toY;const start=performance.now();
    function move(now:number){
      const t=Math.min(1,(now-start)/360),f=t*t*(3-2*t);yaw=sy+(toY-sy)*f;pitch=sp+(toP-sp)*f;request();
      if(t<1)headTurn=requestAnimationFrame(move);else stopTurn();
    }
    headTurn=requestAnimationFrame(move);
  }
  canvas.addEventListener('pointerdown',e=>{if(e.isPrimary){stopTurn();drag={x:e.clientX,y:e.clientY,yaw,pitch};canvas.setPointerCapture(e.pointerId);}});
  canvas.addEventListener('pointermove',e=>{
    if(!drag||!e.isPrimary)return;
    yaw=drag.yaw+(drag.x-e.clientX)*.006;pitch=Math.max(-1.24,Math.min(1.17,drag.pitch+(e.clientY-drag.y)*.005));request();
  });
  const release=()=>{drag=undefined;request();};
  canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
  canvas.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();stopTurn();if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=e.key==='ArrowLeft'?-.24:.24;
    else pitch=Math.max(-1.24,Math.min(1.17,pitch+(e.key==='ArrowUp'?.16:-.16)));request();
  });
  new ResizeObserver(request).observe(host);
  return {look,clear(){
    if(!seatId)return;stopTurn();seatId='';generation++;texture=undefined;drag=undefined;canvas.remove();delete host.dataset.panoramaSeat;
  },async show(seat:Seat){
    if(seatId===seat.id){if(texture)onReady(seat.id);return;}
    stopTurn();const version=++generation;seatId=seat.id;texture=undefined;
    try{
      const photo=new Image();photo.src=panoramaUrl(seat);await photo.decode();
      if(version!==generation)return;
      const buffer=document.createElement('canvas');buffer.width=photo.naturalWidth;buffer.height=photo.naturalHeight;
      const reader=buffer.getContext('2d',{willReadFrequently:true})!;reader.drawImage(photo,0,0);
      texture=reader.getImageData(0,0,buffer.width,buffer.height);buffer.width=buffer.height=1;
      yaw=initialHeading(seat);pitch=-.105;
      canvas.setAttribute('aria-label','360° view from seat '+seat.id+'. Drag or use arrow keys to look around.');
      host.replaceChildren(canvas);paint();host.dataset.panoramaSeat=seat.id;host.dataset.seatView='panorama';onReady(seat.id);
    }catch{if(version===generation)seatId='';}
  }};
}
