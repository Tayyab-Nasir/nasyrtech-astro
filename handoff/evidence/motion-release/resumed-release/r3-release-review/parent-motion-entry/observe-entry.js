// Only mutation to the page is ONE real layout scroll, as in the archived visual test. Never alter animations, playback, DOM, CSS or storage.
() => new Promise((resolve,reject)=>{
  const frames=[],changes=[],ids=new WeakMap(); let id=0,cue,prev,idx=0; const goals=[0,250,500];
  const clean=n=>typeof n==='number'&&Number.isFinite(n)?Math.round(n*100)/100:null;
  const node=e=>{if(!ids.has(e))ids.set(e,++id);return ids.get(e)};
  const timer=setTimeout(()=>reject(Error('no complete live entry frames')),7500);
  function read(mark){
    const el=document.querySelector('.use-case-stage'),detail=el?.querySelector('.use-case-detail'),orb=el?.querySelector('.use-case-orbit'),r=orb?.getBoundingClientRect();
    const rings=Array.from(orb?.querySelectorAll(':scope > i')||[]).map(e=>{
      const c=getComputedStyle(e),mat=new DOMMatrix(c.transform==='none'?undefined:c.transform),box=e.getBoundingClientRect(),rx=e.offsetWidth/2,ry=e.offsetHeight/2;
      const h=Math.hypot(mat.b*rx,mat.d*ry),cx=box.x+box.width/2,cy=box.y+box.height/2;
      const aa=e.getAnimations().filter(a=>a.animationName==='orbit-turn'),a=aa.length===1?aa[0]:null;
      return {node:node(e),style:c.animationName,direction:c.animationDirection,state:a?.playState||null,clock:clean(a?.currentTime),start:clean(a?.startTime),duration:clean(a?.effect?.getComputedTiming().duration),angle:clean(Math.atan2(mat.b,mat.a)*180/Math.PI),transform:c.transform,apex:h?[clean(cx-(mat.a*mat.b*rx*rx+mat.c*mat.d*ry*ry)/h),clean(cy-h)]:null};
    });
    const tops=rings.map(a=>a.apex).filter(Boolean).sort((a,b)=>a[1]-b[1]);const t=performance.now();
    return {mark,t:clean(t),dt:cue===undefined?null:clean(t-cue),rings,apex:tops[0]||null,top:clean(el?.getBoundingClientRect().top),y:scrollY,visible:!!r&&r.top>=0&&r.bottom<=innerHeight&&r.width>0&&r.height>0&&orb.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}),selected:el?.querySelector('button[aria-pressed=true] span')?.textContent.trim(),title:detail?.querySelector('h3')?.textContent.trim(),detailY:detail?new DOMMatrix(getComputedStyle(detail).transform==='none'?undefined:getComputedStyle(detail).transform).f:null,on:document.visibilityState==='visible'&&document.fonts.status==='loaded'&&document.querySelector('[data-motion]')?.dataset.motion==='on'&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&navigator.maxTouchPoints>0,viewport:[innerWidth,innerHeight,devicePixelRatio],surface:el?.closest('[data-astro-surface]')?.dataset.astroSurface||null};
  }
  function tick(){try{
    if(cue===undefined){if(performance.now()<3200){requestAnimationFrame(tick);return;}const f=read('pre');cue=performance.now();f.dt=clean(f.t-cue);frames.push(f);prev=f;
      const el=document.querySelector('.use-case-stage');if(!el)throw Error('entry section absent');scrollTo({top:Math.max(0,scrollY+el.getBoundingClientRect().top-72),behavior:'instant'});
    }else{
      const f=read('observe');for(let i=0;i<f.rings.length;i++){const a=prev.rings[i],b=f.rings[i];if(a&&(a.node!==b.node||a.start!==b.start||(a.clock!==null&&b.clock!==null&&a.clock>b.clock+100)))changes.push({dt:f.dt,ring:i,oldNode:a.node,newNode:b.node,oldStart:a.start,newStart:b.start,oldClock:a.clock,newClock:b.clock});}prev=f;
      if(f.dt>=goals[idx]){f.mark=String(goals[idx++]);frames.push(f);}
      if(idx===goals.length){clearTimeout(timer);resolve({cue:clean(cue),frames,changes,apexKind:'computed ellipse CSS geometry, not raster pixels'});return;}
    }requestAnimationFrame(tick);
  }catch(e){clearTimeout(timer);reject(e)}}requestAnimationFrame(tick);
})
