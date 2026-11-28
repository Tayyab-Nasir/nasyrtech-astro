import { useState } from 'react';
import { useSiteMotion } from '../../src/astro/MotionPreference';
import { enhance } from '../../src/astro/runtime/surface';
import { initState,toggleMotion } from '../../src/astro/runtime/state';
let clicks=0,label='';let releaseLoad!:()=>void;
export const calls=()=>clicks, last=()=>label, release=()=>releaseLoad(), pause=()=>toggleMotion();
function Fixture(){const [draft,setDraft]=useState('');const motion=useSiteMotion();const record=(name:string)=>{clicks++;label=name;};return <section id="tools" data-effective-motion={motion?'on':'off'}><button aria-label="First" onClick={()=>record('First')}>First</button><button aria-label="Second" onClick={()=>record('Second')}>Second</button><input aria-label="Draft" value={draft} onChange={e=>setDraft(e.target.value)}/><a href="#answer">Answer</a></section>;}
export function start(){initState();enhance('#tools',async()=>{await new Promise<void>(r=>{releaseLoad=r});return ()=> <Fixture/>;},'intent');}
