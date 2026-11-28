import React from 'react';
import {AbsoluteFill, Composition, Easing, interpolate, registerRoot, staticFile, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/fonts';

loadFont({family:'Archivo',url:staticFile('fonts/archivo-latin-wght-normal.woff2'),weight:'100 900'});
const blue='#2447ff',night='#0b1026',paper='#fcfcfa',muted='#b6bfe0';
const stages=[['Enquiry','A synthetic message'],['Intent','Website project'],['Draft','Useful next question'],['Review','A person approves'],['CRM handoff','Keep context connected']];
const ease=Easing.bezier(.22,1,.36,1);
function ConversationWorkflow(){
 const f=useCurrentFrame();
 const arrival=(from:number)=>interpolate(f,[from,from+22],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:ease});
 const stage=Math.min(4,Math.max(0,Math.floor((f-70)/65)));
 const replies=[['A sample enquiry','I need a website for my new business.'],['A useful question','What should the website help people do?'],['Human review','Scope and commitments stay with a person.']];
 return <AbsoluteFill style={{background:night,color:paper,fontFamily:'Archivo',overflow:'hidden'}}>
  <div style={{width:1920,height:1080,transform:'scale(2)',transformOrigin:'top left',position:'relative'}}>
   <div style={{position:'absolute',top:60,left:100,right:100,display:'flex',justifyContent:'space-between',fontSize:23,letterSpacing:'.07em',color:muted}}><span style={{color:paper,fontWeight:650}}>NASYRTECH</span><span>CONVERSATION WORKFLOW / ORIGINAL CONCEPT</span></div>
   <div style={{position:'absolute',left:100,right:100,top:116,height:1,background:'#485273'}}/>
   <div style={{position:'absolute',left:100,top:165,width:890,transform:`translateY(${(1-arrival(4))*50}px)`,opacity:arrival(4)}}><h1 style={{fontSize:96,lineHeight:1.02,fontWeight:650,letterSpacing:'-.045em',margin:0}}>A conversation.<br/>A clearer next step.</h1><p style={{fontSize:29,lineHeight:1.45,color:muted,maxWidth:700,marginTop:30}}>From first question to human review.<br/>Keep the context. Make the handoff useful.</p></div>
   <div style={{position:'absolute',left:100,top:475,width:780,height:450,background:paper,color:'#161616',borderRadius:18,padding:35,transform:`translateY(${(1-arrival(25))*50}px)`,opacity:arrival(25)}}>
    <div style={{fontSize:20,letterSpacing:'.1em',color:'#596279',marginBottom:30}}>WHATSAPP WORKFLOW / SAMPLE CONVERSATION</div>
    {replies.map(([label,copy],i)=>{const enter=arrival(55+i*88);return <div key={label} style={{marginBottom:22,opacity:enter,transform:`translateY(${(1-enter)*25}px)`,background:i===1?'#2447ff':'#eef0f6',color:i===1?paper:'#161616',padding:'19px 24px',borderRadius:12,maxWidth:i===1?650:690,marginLeft:i===1?45:0}}><div style={{fontSize:17,color:i===1?'#fcfcfa':'#596279',marginBottom:8}}>{label}</div><div style={{fontSize:26,lineHeight:1.3}}>{copy}</div></div>;})}
   </div>
   <div style={{position:'absolute',left:1040,top:180,width:780}}>
    {stages.map(([label,copy],i)=>{const enter=arrival(30+i*9),active=i<=stage;return <div key={label} style={{position:'relative',display:'flex',alignItems:'center',gap:25,height:133,marginBottom:20,padding:26,borderRadius:12,border:`1px solid ${active?blue:'#647197'}`,background:active?blue:'#151d38',transform:`translateY(${(1-enter)*40}px)`,opacity:enter}}><span style={{fontSize:25,color:paper,width:45}}>{String(i+1).padStart(2,'0')}</span><div><h2 style={{fontSize:34,lineHeight:1,fontWeight:550,letterSpacing:'-.025em',margin:'0 0 13px'}}>{label}</h2><p style={{fontSize:24,color:active?paper:muted,margin:0}}>{copy}</p></div>{i===3&&<span style={{marginLeft:'auto',fontSize:19,color:paper}}>HUMAN<br/>CHECKPOINT</span>}</div>;})}
   </div>
   <div style={{position:'absolute',left:100,right:100,bottom:67,display:'flex',justifyContent:'space-between',alignItems:'end'}}><span style={{fontSize:29,fontWeight:550,opacity:arrival(335),transform:`translateY(${(1-arrival(335))*20}px)`}}>Helpful systems. Human decisions.</span><span style={{fontSize:21,color:muted,lineHeight:1.4,textAlign:'right'}}>Synthetic example. No real messages.<br/>No connected account or live automation.</span></div>
   <div style={{position:'absolute',left:0,bottom:0,width:1920,height:7,background:blue,transform:`scaleX(${f/449})`,transformOrigin:'left'}}/>
  </div>
 </AbsoluteFill>;
}
registerRoot(()=> <Composition id="NasyrConversation" component={ConversationWorkflow} width={3840} height={2160} fps={30} durationInFrames={450}/>);
