import React from 'react';
import { AbsoluteFill, Composition, Easing, interpolate, registerRoot, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

const blue = '#2447ff', paper = '#fcfcfa', night = '#0b1026';
const ease = Easing.bezier(.22, 1, .36, 1);
const progress = (frame: number, start: number, length = 24) => interpolate(frame, [start, start + length], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });

function Logo({ white = false }: { white?: boolean }) {
  return <svg width="380" height="64" viewBox="65 677 1410 265" aria-label="NasyrTech">
    <defs><filter id="logo-ink"><feFlood floodColor={white ? paper : blue}/><feComposite in2="SourceAlpha" operator="in"/></filter></defs>
    <image href={staticFile('images/nasyrtech-logo.png')} width="1536" height="1024" filter="url(#logo-ink)"/>
  </svg>;
}

function Workflow({ frame, white = false }: { frame: number; white?: boolean }) {
  const ink = white ? paper : night;
  const labels = ['Request', 'AI assistant', 'Human review', 'CRM update'];
  const descriptions = ['Capture the context', 'Draft a useful response', 'Approve the next step', 'Keep the team connected'];
  return <svg width="1740" height="350" viewBox="0 0 1740 350">
    <path d="M180 95 H1545" fill="none" stroke={ink} strokeOpacity=".2" strokeWidth="2"/>
    <path d="M180 95 H1545" fill="none" stroke={white ? paper : blue} strokeWidth="4" pathLength="1" strokeDasharray="1" strokeDashoffset={1-progress(frame,18,96)}/>
    {labels.map((label, i) => {
      const p = progress(frame, i * 22);
      const x = 180 + i * 455;
      return <g key={label} opacity={p} transform={`translate(${x} ${30 * (1-p)})`}>
        <circle cy="95" r="59" fill={white ? paper : i===1 ? blue : night}/>
        <g transform="translate(-25 70)" stroke={white ? blue : paper} fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          {i===0 ? <><rect x="3" y="5" width="44" height="32" rx="6"/><path d="M10 17h30M10 26h23M12 37v9l10-9"/></> : i===1 ? <><rect x="7" y="7" width="36" height="36" rx="9"/><path d="M17 0v7M33 0v7M17 43v7M33 43v7M0 17h7M43 17h7M0 33h7M43 33h7"/><path d="M17 25h16M25 17v16"/></> : i===2 ? <><circle cx="25" cy="14" r="9"/><path d="M6 46c0-18 38-18 38 0M18 37l6 6 12-14"/></> : <><rect x="4" y="7" width="42" height="36" rx="4"/><path d="M4 18h42M15 7v36M23 28h15M23 35h10"/></>}
        </g>
        <text y="215" textAnchor="middle" fill={ink} fontSize="32" fontWeight="600">{label}</text>
        <text y="263" textAnchor="middle" fill={ink} fontSize="23">{descriptions[i]}</text>
      </g>;
    })}
  </svg>;
}

function Explainer() {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const scene = Math.min(3, Math.floor(frame / (4.5 * fps)));
  const local = frame - scene * 4.5 * fps;
  const entry = progress(local, 0, .6 * fps);
  const dark = scene===0, saturated = scene===2;
  const foreground = dark || saturated ? paper : night;
  const headings = [['Less busywork.', 'More momentum.'], ['One request.', 'A clear next step.'], ['Connected.', 'With human control.'], ['Build a smarter', 'workflow.']];
  return <AbsoluteFill style={{ background: dark ? night : saturated ? blue : paper, fontFamily: 'Archivo', overflow: 'hidden' }}>
    <style>{`@font-face{font-family:Archivo;src:url('${staticFile('fonts/archivo-latin-wght-normal.woff2')}') format('woff2');font-weight:100 900}`}</style>
    <div style={{ width:1920, height:1080, transform:'scale(2)', transformOrigin:'top left', position:'relative', color:foreground }}>
      <div style={{ position:'absolute', left:90, top:58 }}><Logo white={dark||saturated}/></div>
      <div style={{ position:'absolute', right:90, top:77, fontSize:19 }}>Original motion concept / 2026</div>
      <div style={{ position:'absolute', left:90, top:220, overflow:'hidden' }}>
        {headings[scene].map((text, i)=><div key={text} style={{ overflow:'hidden' }}><div style={{ fontSize:scene===2?116:128, fontWeight:550, letterSpacing:'-.03em', lineHeight:1.09, transform:`translateY(${(1-progress(local,i*5,22))*115}%)` }}>{text}</div></div>)}
      </div>
      {scene===0 ? <div style={{ position:'absolute', left:96, bottom:210, fontSize:34, lineHeight:1.5, opacity:entry }}>Turn repeatable tasks into connected workflows.<br/>Keep people in control of the important decisions.</div> : scene===1 ? <div style={{ position:'absolute', left:96, right:110, top:575, display:'flex', gap:110, opacity:entry }}>
        <div style={{ width:720, borderTop:`2px solid ${blue}`, paddingTop:30, fontSize:34, lineHeight:1.5 }}>“Please help me book<br/>a product consultation.”<div style={{ fontSize:21, color:blue, marginTop:35 }}>Illustrative customer request</div></div>
        <div style={{ fontSize:31, lineHeight:1.5 }}><div style={{ transform:`translateY(${(1-progress(local,26))*30}px)`, opacity:progress(local,26) }}>Understand the request.</div><div style={{ opacity:progress(local,52) }}>Prepare the relevant information.</div><div style={{ opacity:progress(local,78) }}>Route the next step for approval.</div></div>
      </div> : scene===2 ? <div style={{ position:'absolute', left:90, top:580 }}><Workflow frame={local} white/></div> : <div style={{ position:'absolute', left:96, top:620, fontSize:34, lineHeight:1.5, opacity:entry }}>AI solutions. Thoughtful automation.<br/>Made around the way your business works.<div style={{ color:blue, marginTop:42 }}>NasyrTech</div></div>}
      <div style={{ position:'absolute', bottom:65, left:90, right:90, display:'flex', justifyContent:'space-between', fontSize:19, borderTop:`1px solid ${foreground}`, paddingTop:24 }}> <span>AI workflow explainer / Sound off</span><span>Concept demonstration. No live customer data.</span></div>
      {Array.from({length:12},(_,i)=>{const p=progress(local,i*1.5,13);return <div key={i} style={{ position:'absolute', top:0, left:i*160, width:161, height:1080, background:scene===2?night:blue, transform:`translateY(${-p*101}%)` }}/>;})}
    </div>
  </AbsoluteFill>;
}

function PortraitExplainer() {
  const frame=useCurrentFrame(),{fps}=useVideoConfig();
  const scene=Math.min(3,Math.floor(frame/(4.5*fps))),local=frame-scene*4.5*fps;
  const dark=scene===0,saturated=scene===2,ink=dark||saturated?paper:night;
  const headings=[['Less busywork.','More momentum.'],['One request.','A clear next step.'],['Connected.','Human control.'],['Build a smarter','workflow.']];
  return <AbsoluteFill style={{background:dark?night:saturated?blue:paper,fontFamily:'Archivo',overflow:'hidden'}}>
    <style>{`@font-face{font-family:Archivo;src:url('${staticFile('fonts/archivo-latin-wght-normal.woff2')}') format('woff2');font-weight:100 900}`}</style>
    <div style={{width:1080,height:1920,position:'relative',transform:'scale(2)',transformOrigin:'top left',color:ink}}>
      <div style={{position:'absolute',top:80,left:60}}><Logo white={dark||saturated}/></div>
      <div style={{position:'absolute',top:280,left:60,right:60}}>{headings[scene].map((text,i)=><div key={text} style={{overflow:'hidden'}}><div style={{fontSize:106,fontWeight:550,letterSpacing:'-.03em',lineHeight:1.13,transform:`translateY(${(1-progress(local,i*5,22))*115}%)`}}>{text}</div></div>)}</div>
      {scene===2?<svg width="960" height="1090" viewBox="0 0 960 1090" style={{position:'absolute',left:60,top:650}}>
        <path d="M85 85V880" stroke={paper} strokeOpacity=".3" fill="none" strokeWidth="3"/>
        <path d="M85 85V880" stroke={paper} fill="none" strokeWidth="5" pathLength="1" strokeDasharray="1" strokeDashoffset={1-progress(local,18,96)}/>
        {['Request','AI assistant','Human review','CRM update'].map((label,i)=>{const y=85+i*255,p=progress(local,i*22);return <g key={label} opacity={p} transform={`translate(0 ${30*(1-p)})`}><circle cx="85" cy={y} r="62" fill={paper}/><text x="85" y={y+20} textAnchor="middle" fill={blue} fontSize="60" fontWeight="550">{i+1}</text><text x="205" y={y-6} fill={paper} fontSize="70" fontWeight="550">{label}</text><text x="205" y={y+78} fill={paper} fontSize="56">{['Capture the request','Draft a useful reply','Approve the next step','Keep records aligned'][i]}</text></g>})}
      </svg>:<div style={{position:'absolute',top:780,left:65,right:65,fontSize:56,lineHeight:1.45,opacity:progress(local,18)}}>
        {scene===0?<>Turn repeatable tasks into<br/>connected workflows.<br/><br/>Keep people in control<br/>of important decisions.</>:scene===1?<><div style={{borderTop:`3px solid ${blue}`,paddingTop:35}}>“Help me book<br/>a product consultation.”</div><div style={{marginTop:100,opacity:progress(local,28)}}>Understand the request.</div><div style={{marginTop:38,opacity:progress(local,54)}}>Prepare a useful reply.</div><div style={{marginTop:38,opacity:progress(local,80)}}>Route it for approval.</div></>:<>AI solutions.<br/>Thoughtful automation.<br/><br/>Made around the way<br/>your business works.</>}
      </div>}
      <div style={{position:'absolute',bottom:85,left:60,right:60,borderTop:`2px solid ${ink}`,paddingTop:30,fontSize:42,lineHeight:1.4}}>Original NasyrTech motion concept.<br/>Illustrative workflow / Sound off.</div>
      {Array.from({length:6},(_,i)=>{const p=progress(local,i*2,13);return <div key={i} style={{position:'absolute',left:i*180,top:0,width:181,height:1920,background:saturated?night:blue,transform:`translateY(${-p*101}%)`}}/>})}
    </div>
  </AbsoluteFill>;
}

registerRoot(()=> <><Composition id="NasyrTechAIExplainer" component={Explainer} width={3840} height={2160} fps={30} durationInFrames={540}/><Composition id="NasyrTechAIExplainerMobile" component={PortraitExplainer} width={2160} height={3840} fps={30} durationInFrames={540}/></>);
