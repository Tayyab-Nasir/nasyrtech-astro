import React from 'react';
import { AbsoluteFill, Composition, Easing, Img, Sequence, interpolate, registerRoot, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

const blue='#2447ff', paper='#fcfcfa', night='#0b1026';
const shots=[
  {image:'vora',word:'Distinct.',detail:'Brand worlds with a point of view.'},
  {image:'orbit',word:'Useful.',detail:'Digital experiences, thoughtfully made.'},
  {image:'pulse',word:'Connected.',detail:'Technology with a clear purpose.'},
  {image:'kinetic',word:'In motion.',detail:'Ideas. Identity. Impact.'},
];
const ease=Easing.bezier(.22,1,.36,1);
function Shot({image,word,detail,index}:{image:string;word:string;detail:string;index:number}){
 const frame=useCurrentFrame(),{fps}=useVideoConfig();
 const enter=interpolate(frame,[0,.65*fps],[0,1],{extrapolateRight:'clamp',easing:ease});
 const zoom=interpolate(frame,[0,3*fps],[1.12,1.02],{extrapolateRight:'clamp'});
 return <AbsoluteFill style={{overflow:'hidden',background:night}}>
  <Img src={staticFile(`images/generated/${image}-3840.webp`)} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',transform:`scale(${zoom})`}}/>
  <AbsoluteFill style={{background:'linear-gradient(0deg,rgba(5,11,34,.9),transparent 63%)'}}/>
  <div style={{position:'absolute',left:180,right:180,bottom:240,display:'flex',justifyContent:'space-between',alignItems:'end',gap:160,color:paper}}>
   <div style={{overflow:'hidden'}}><div style={{fontSize:310,fontWeight:550,lineHeight:1.05,letterSpacing:'-.04em',transform:`translateY(${(1-enter)*115}%)`}}>{word}</div></div>
   <div style={{fontSize:54,lineHeight:1.4,maxWidth:650,opacity:enter,transform:`translateY(${(1-enter)*55}px)`}}>{detail}</div>
  </div>
  <div style={{position:'absolute',top:100,left:140,fontSize:34,letterSpacing:2,color:paper}}>NASYRTECH / ORIGINAL CONCEPTS</div>
  <div style={{position:'absolute',top:100,right:140,color:paper,fontSize:34}}>0{index+1} / 04</div>
  {Array.from({length:96},(_,i)=>{const row=Math.floor(i/12),col=i%12,delay=(row+col)*.016*fps;const scale=interpolate(frame,[delay,delay+.38*fps],[1,0],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:ease});return <div key={i} style={{position:'absolute',left:col*320,top:row*270,width:321,height:271,background:blue,transform:`scale(${scale})`}}/>;})}
 </AbsoluteFill>;
}
function StudioReel(){const frame=useCurrentFrame();return <AbsoluteFill style={{fontFamily:'Archivo',background:night}}>
 <style>{`@font-face{font-family:Archivo;src:url('${staticFile('fonts/archivo-latin-wght-normal.woff2')}') format('woff2');font-weight:100 900}`}</style>
 {shots.map((s,i)=><Sequence key={s.image} from={i*90} durationInFrames={90}><Shot {...s} index={i}/></Sequence>)}
 <div style={{position:'absolute',left:0,bottom:0,height:12,width:`${frame/359*100}%`,background:blue}}/>
 </AbsoluteFill>}
registerRoot(()=> <Composition id="NasyrTechStudio" component={StudioReel} width={3840} height={2160} fps={30} durationInFrames={360}/>);
