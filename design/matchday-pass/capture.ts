import * as T from 'three';
import { createVenue } from '../../labs/matchday-pass/src/experience/model/venue';
import type { StandId } from '../../labs/matchday-pass/src/experience/model/geometry';
import { flightPose, roofBlend } from '../../labs/matchday-pass/src/experience/model/flight-pose';

const stadium=createVenue();
const gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:false,powerPreference:'high-performance'});
gl.setPixelRatio(1);gl.outputColorSpace=T.SRGBColorSpace;gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.12;
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;gl.shadowMap.autoUpdate=false;
gl.setSize(800,450);document.body.appendChild(gl.domElement);
const camera=new T.PerspectiveCamera(50,16/9,.035,650);
await stadium.ready;
let shadowCutaway:boolean|undefined;
function setMode(mode:'overview'|'seats'|'view'|'tunnel',stand?:StandId,seat?:string) {
  stadium.setMode(mode,stand,seat);
  const cutaway=mode==='overview';
  if(shadowCutaway!==cutaway){shadowCutaway=cutaway;gl.shadowMap.needsUpdate=true;}
}
function imageSize(w:number,h:number) {
  if (gl.domElement.width!==w || gl.domElement.height!==h) gl.setSize(w,h,false);
  camera.aspect=w/h;
}
const poster=(name:string,w:number,h:number)=>{
  const aspect=w/h;
  imageSize(w,h);
  const [type,stand,seat]=name.split('/');
  const side=stand as StandId;
  let pose=stadium.overviewPose(aspect);
  if(type==='bank') {setMode('seats',side);pose=stadium.bankPose(side,aspect);}
  else if(type==='eye') {
    setMode('view',side,seat);
    pose={position:stadium.seats[side][seat].eye,target:new T.Vector3(0,.76,0),up:new T.Vector3(0,1,0),fov:aspect<.85?68:60};
  } else if(type==='walk') {
    setMode('tunnel');pose=stadium.tunnelPose(Number(stand),aspect);
  } else {setMode('overview');if(type==='overview-hover')stadium.highlightSection(stand);}
  camera.fov=pose.fov;camera.position.copy(pose.position);camera.up.copy(pose.up);camera.lookAt(pose.target);camera.updateProjectionMatrix();
  gl.render(stadium.scene,camera);
  return gl.domElement.toDataURL('image/jpeg',.975);
};
const composite=document.createElement('canvas');
const pixels=composite.getContext('2d',{alpha:false})!;
function flightFrame(t:number,w:number,h:number) {
  imageSize(w,h);
  const pose=flightPose(stadium,t,w/h), blend=roofBlend(t);
  camera.position.copy(pose.position);camera.up.copy(pose.up);camera.lookAt(pose.target);
  camera.fov=pose.fov;camera.updateProjectionMatrix();
  setMode(blend===1?'overview':'tunnel');gl.render(stadium.scene,camera);
  if (blend===0 || blend===1) return gl.domElement.toDataURL('image/jpeg',.95);
  // Expose the seats continuously while keeping the pitch, chairs and camera identical.
  if(composite.width!==w || composite.height!==h){composite.width=w;composite.height=h;}
  pixels.globalAlpha=1;pixels.drawImage(gl.domElement,0,0);
  setMode('overview');gl.render(stadium.scene,camera);
  pixels.globalAlpha=blend;pixels.drawImage(gl.domElement,0,0);pixels.globalAlpha=1;
  return composite.toDataURL('image/jpeg',.95);
}
Object.assign(window,{poster,flightFrame,seatCount:stadium.seatCount,stats:()=>gl.info.render});
