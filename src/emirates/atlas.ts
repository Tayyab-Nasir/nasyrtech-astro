import { byCabin, deckLabel, money, seatById, seatsIn, type Cabin, type Deck, type Seat } from './inventory';
import type { View, World } from './world';
import { createSeatPanorama } from './seat-panorama';
import { boardingFilm } from './boarding-film';
import { cabinsReady, handoverEnd, handoverStart, portraitFilmMedia } from './boarding-framing';

const el=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E;
const buttons=(selector:string)=>Array.from(document.querySelectorAll<HTMLButtonElement>(selector));
const visible=(id:string,show:boolean)=>{el(id).hidden=!show;};
const setText=(id:string,value:string)=>{el(id).textContent=value;};
const stage=el('stage'),journey=el('journey'),opening=el('opening'),hero=opening.querySelector<HTMLElement>('.opening-copy')!;
const booking=el<HTMLDialogElement>('booking-dialog'),flightDetails=el<HTMLDialogElement>('flight-dialog');
const media=matchMedia('(prefers-reduced-motion: reduce)');
const film=boardingFilm(el('boarding-film'));
const flightBeat=el('flight-beat'),phaseLabel=el('boarding-phase');
const read=(key:string)=>{try{return sessionStorage.getItem('ek-atlas:'+key);}catch{return null;}};
const write=(key:string,value:string)=>{try{sessionStorage.setItem('ek-atlas:'+key,value);}catch{/* The flow also works in memory. */}};
let override=new URLSearchParams(location.search).get('motion') ?? read('motion');
let full=override==='full'||(override!=='reduce'&&!media.matches),deck:Deck='upper',mapStyle:'model'|'plan'='model',world:World|undefined,loading=false,failed=false;
let progress=0,confirmed=read('confirmed'),tick=0,scrollFrame=0,boardDestination=false;
type Route={kind:'boarding'}|{kind:'cabin';cabin:Cabin}|{kind:'seat'|'review'|'pass';seat:Seat;panorama:boolean};
let perspective=false,lastView:View|undefined,basicView:ReturnType<typeof createSeatPanorama>|undefined;
let route:Route={kind:'boarding'};
const detailsToggle=el<HTMLButtonElement>('seat-details-toggle');
let detailsOpen=false;

let lastPaint=0,homeDelay=0;
function motionLabel(){
  document.documentElement.dataset.motion=full?'full':'reduce';
  const b=buttons('[data-motion-toggle]')[0];b.setAttribute('aria-pressed',String(full));b.setAttribute('aria-label',full?'Motion on':'Motion off');b.querySelector('[data-motion-label]')!.textContent=full?'Motion on':'Motion off';
}
function press(selector:string,attribute:string,value:string){
  for(const b of buttons(selector))b.setAttribute('aria-pressed',String(b.getAttribute(attribute)===value));
}
function endY(){return journey.offsetTop+journey.offsetHeight-stage.offsetHeight;}
function jumpEnd(){window.scrollTo({top:endY(),behavior:'instant'});}
function stopScroll(){
  cancelAnimationFrame(scrollFrame);clearTimeout(homeDelay);scrollFrame=0;homeDelay=0;boardDestination=false;
}
function travel(toCabins:boolean,animate:boolean){
  stopScroll();route={kind:'boarding'};const start=scrollY,dest=toCabins?endY():0;
  const finish=()=>{stopScroll();window.scrollTo({top:dest,behavior:'instant'});paint(true);
    (toCabins?el('overview-panel').querySelector<HTMLElement>('h2'):document.querySelector<HTMLElement>('.identity'))?.focus({preventScroll:true});};
  if(!animate||!full||Math.abs(dest-start)<8){finish();return;}
  boardDestination=toCabins;const began=performance.now(),duration=850+650*Math.min(1,Math.abs(dest-start)/Math.max(1,endY()));
  function move(now:number){
    const t=Math.min(1,(now-began)/duration),value=t*t*t*(t*(t*6-15)+10);
    window.scrollTo({top:start+(dest-start)*value,behavior:'instant'});
    if(t<1)scrollFrame=requestAnimationFrame(move);else finish();
  }
  scrollFrame=requestAnimationFrame(move);
}
function returnHome(){
  const previous=route.kind;stopScroll();nav('');route={kind:'boarding'};render(false);paint(true);
  const depart=()=>{setDeck('upper');travel(false,true);};
  if(full&&world&&previous!=='boarding')homeDelay=window.setTimeout(depart,previous==='cabin'?1300:1740);
  else depart();
}
function nav(hash:string,replace=false,panorama=false){
  if(location.hash!==hash){
    const url=location.pathname+location.search+hash,state=panorama?{seatPanorama:true}:null;
    if(replace)history.replaceState(state,'',url);else history.pushState(state,'',url);
  }
}
function go(hash:string,focus=true){nav(hash);readRoute(focus);}
function selectCabin(cabin:Cabin){go('#cabin/'+cabin.id);}
function selectSeat(seat:Seat){if(seat.available)go('#seat/'+seat.id);}
function setDeck(d:Deck){
  deck=d;press('[data-deck]','data-deck',d);
  for(const b of buttons('[data-ondeck]'))b.dataset.currentDeck=String(b.dataset.ondeck===d);
  if(failed)drawDiagram();
}
function stateView():View{
  if(route.kind==='boarding')return {kind:'boarding',progress:full?progress:progress>=.52?1:0,deck};
  if(route.kind==='cabin')return {kind:'cabin',cabin:route.cabin};
  return {kind:'seat',seat:route.seat,inspect:!route.panorama};
}
function updateWorld(move=false){
  if(!world)return;
  const on=(route.kind==='boarding'&&progress>=handoverStart)||(route.kind==='cabin'&&mapStyle==='model')||!['boarding','cabin'].includes(route.kind);
  world.show(on);if(on){const view=stateView();world.setView(view,full&&(move||(view.kind==='boarding'&&lastView!==undefined&&(lastView.kind!=='boarding'||lastView.deck!==view.deck))));lastView=view;}
}
function fallback(){
  failed=true;world=undefined;el('renderer').replaceChildren();stage.style.setProperty('--handover','1');el('markers').replaceChildren();
  const modelButton=buttons('[data-style=model]')[0];modelButton.disabled=true;modelButton.title='3D rendering is unavailable in this browser';
  basicView=createSeatPanorama(el('renderer'),id=>{
    if(route.kind==='boarding'||route.kind==='cabin'||route.seat.id!==id)return;
    visible('seat-grid',false);visible('world-caption',true);perspectiveChanged(true);
  });
  mapStyle='plan';drawDiagram();render(false);paint();
}
async function loadWorld(){
  if(loading||world||failed)return;loading=true;
  try{
    const {createWorld}=await import('./world');world=await createWorld(el('renderer'),el('markers'),selectCabin,selectSeat,fallback,perspectiveChanged);updateWorld(false);
    if(route.kind!=='boarding')render(false);
  }catch{fallback();}finally{loading=false;}
}
function drawDiagram(){
  const area=el('renderer');if(!failed||route.kind!=='boarding')return;
  const pic=document.createElement('picture'),source=document.createElement('source'),img=document.createElement('img');
  source.media=portraitFilmMedia;source.srcset='/images/emirates-seat-experience/'+deck+'-phone.webp';
  img.src='/images/emirates-seat-experience/'+deck+'-wide.webp';img.alt=deckLabel(deck)+' cutaway of the A380 flying over clouds';img.className='diagram';
  pic.append(source,img);area.replaceChildren(pic);
}

function renderGrid(cabin:Cabin,selected?:Seat){
  const root=el('seat-grid');root.replaceChildren();
  const shell=document.createElement('div');shell.className='plan-shell';shell.setAttribute('role','group');shell.setAttribute('aria-label',cabin.name+' seat map');
  const heading=document.createElement('div');heading.className='plan-heading';heading.textContent='↑ Front of aircraft';shell.append(heading);
  const count=cabin.x.length,aisles=count===4?[0,2]:count===8?[1,5]:[2,6];
  const cols=['18px'];for(let i=0;i<count;i++){cols.push('auto');if(aisles.includes(i))cols.push('clamp(5px,.8vw,12px)');}
  shell.style.setProperty('--layout',cols.join(' '));
  const seats=seatsIn(cabin.id);
  cabin.rows.forEach((row,idx)=>{
    const line=document.createElement('div');line.className='plan-row';const label=document.createElement('span');label.textContent=String(row);line.append(label);
    cabin.columns[idx%cabin.columns.length].forEach((letter,col)=>{
      const s=seats.find(item=>item.id===row+letter),b=document.createElement('button');b.className='plan-seat';b.textContent=letter;
      if(s){
        b.dataset.seat=s.id;b.disabled=!s.available;b.setAttribute('aria-label','Seat '+s.id+', '+s.position+', '+(s.available?'available, '+money(cabin.fee):'occupied'));
        if(selected?.id===s.id){b.setAttribute('aria-current','true');b.classList.add('current');}
        b.title=s.id+' · '+(s.available?s.position:'Occupied');b.addEventListener('click',()=>selectSeat(s));
      }else{b.hidden=false;b.classList.add('empty');b.disabled=true;b.setAttribute('aria-hidden','true');}
      line.append(b);if(aisles.includes(col))line.append(document.createElement('span'));
    });shell.append(line);
  });root.append(shell);
}
function bookingContent(s:Seat,done:boolean){
  setText('ticket-kicker',done?'Sample boarding pass':'Seat review');
  el('booking-heading').innerHTML=done?'Seat <em>confirmed.</em>':'Your <em>selection.</em>';
  for(const [id,t] of [['pass-cabin',s.cabin.name],['pass-seat',s.id],['pass-position',s.position],['pass-fee',money(s.cabin.fee)]])setText(id,t);
  setText('pass-note',done?'Demo pass · Not valid for travel. Your selection is saved for this tab.':'Confirming creates a sample boarding pass on this device. No payment is taken.');
  buttons('[data-confirm]')[0].hidden=done;buttons('[data-print]')[0].hidden=!done;buttons('[data-done]')[0].hidden=!done;
  if(flightDetails.open)flightDetails.close();
  if(!booking.open)booking.showModal();
  if(done)buttons('[data-print]')[0].focus({preventScroll:true});
}
function caption(text:string){
  el('world-caption').lastElementChild!.textContent=text;
}
function showSeatDetails(open:boolean){
  detailsOpen=open;
  detailsToggle.setAttribute('aria-expanded',String(open));
  el('console').hidden=!open;
  if(!open)el('seat-panel').querySelector('details')!.open=false;
}
function perspectiveChanged(pano:boolean,unavailable=false){
  perspective=pano;
  if(route.kind==='seat'||route.kind==='review'||route.kind==='pass'){
    if(unavailable&&route.panorama){
      route.panorama=false;
      if(route.kind==='seat')nav('#seat/'+route.seat.id,true);
      else history.replaceState(null,'',location.href);
      setText('announcement','Cabin panorama unavailable. Showing the 3D view from seat '+route.seat.id+'.');
    }
    buttons('[data-perspective]')[0].textContent=route.panorama?'3D seat':'Cabin panorama';
    caption('Seat '+route.seat.id+(pano?' · 360° panorama':route.panorama?' · Loading panorama':' · 3D passenger view'));
    setText('seat-detail',pano?'Illustrative '+route.seat.position.toLowerCase()+' view in '+route.seat.cabin.name+'.':route.seat.cabin.feature+'. Drag to look around from seat '+route.seat.id+'.');
  }
}
function render(focus:boolean){
  const c=route.kind==='cabin'?route.cabin:route.kind!=='boarding'?route.seat.cabin:undefined;
  const selected=route.kind!=='boarding'&&route.kind!=='cabin'?route.seat:undefined;
  const kind=route.kind==='boarding'?'overview':route.kind==='cabin'?'cabin':'seat';
  if(failed&&!selected)basicView?.clear();
  if(c)setDeck(c.deck);
  visible('overview-panel',kind==='overview');visible('selection-panel',kind==='cabin');visible('seat-panel',kind==='seat');visible('seat-command',kind==='seat');
  const plan=kind==='cabin'&&mapStyle==='plan'||kind==='seat'&&failed;
  visible('boarding-film',kind==='overview'&&!failed);
  visible('seat-grid',plan);visible('seat-view-switch',kind==='seat'&&!failed&&Boolean(world));press('[data-style]','data-style',mapStyle);
  if(c){
    setText('deck-title',deckLabel(c.deck)+' · Rows '+c.rows[0]+'–'+c.rows.at(-1));
    setText('cabin-name',c.name);setText('cabin-desc',seatsIn(c.id).filter(s=>s.available).length+' seats available · '+money(c.fee));setText('cabin-layout',c.layout);
    caption(plan?'Seat map':!world?'Loading 3D cabin':'3D cabin · Select a seat');
    if(plan)renderGrid(c,selected);
  }else caption(failed?'Aircraft cutaway':'Cutaway · '+deckLabel(deck));
  if(selected){
    setText('seat-cabin',selected.cabin.name);setText('seat-id',selected.id);setText('seat-position',selected.position);setText('seat-deck',deckLabel(selected.cabin.deck));setText('seat-fee',money(selected.cabin.fee));
    const inches=(m:number)=>Math.round(m/0.0254*2)/2+' in';
    setText('seat-width',inches(selected.cabin.width));setText('seat-pitch',inches(selected.cabin.pitch));
    setText('seat-detail',failed?selected.cabin.feature+'. Your seat is highlighted on the cabin map.':selected.cabin.feature+'. Drag the view to look around from this seat.');
    if(failed)caption('Seat '+selected.id+' · Map');else if(world)perspectiveChanged(perspective);else caption('Loading seat '+selected.id);
    setText('dock-seat','Seat '+selected.id);setText('dock-fee',money(selected.cabin.fee));
    detailsToggle.setAttribute('aria-label','Seat details for '+selected.id);
    setText('book-caption',confirmed===selected.id?'View boarding pass':'Get this seat');
  }
  if(route.kind==='review'||route.kind==='pass')bookingContent(route.seat,route.kind==='pass');else if(booking.open)booking.close();
  if(route.kind!=='boarding'){
    opening.hidden=true;opening.inert=true;flightBeat.hidden=true;el('console').hidden=kind==='seat'&&!detailsOpen;el('console').inert=false;visible('journey-foot',true);visible('world-caption',!plan);stage.dataset.mode=kind;
    updateWorld(true);if(!world&&!failed)void loadWorld();
    if(focus&&!booking.open)(kind==='cabin'?el('cabin-name'):el('renderer').querySelector('canvas')??detailsToggle).focus({preventScroll:true});
    if(focus)setText('announcement',selected?'Seat '+selected.id+', '+selected.position+', '+money(selected.cabin.fee)+'.':c!.name+' seat selection.');
  }
  if(failed&&selected)void basicView?.show(selected);
}
function requestPaint(){if(!tick)tick=requestAnimationFrame(()=>paint());}
function paint(snap=false){
  cancelAnimationFrame(tick);tick=0;
  const target=Math.max(0,Math.min(1,-journey.getBoundingClientRect().top/Math.max(1,journey.offsetHeight-stage.offsetHeight)));
  if(route.kind!=='boarding'){
    if(target>.90||booking.open||flightDetails.open)return;
    route={kind:'boarding'};nav('',true);render(false);
  }
  const now=performance.now(),dt=lastPaint?Math.max(1,Math.min(48,now-lastPaint)):16;lastPaint=now;
  if(snap||!full||scrollFrame||Math.abs(target-progress)<.0007)progress=target;
  else progress+=(target-progress)*(-Math.expm1(-dt/90));
  const end=progress>=(full?cabinsReady:.86),showIntro=full?progress<.19:!end;
  visible('boarding-film',!failed||!end);film.scrub(progress,full&&progress>.007);
  const t=full?progress:0;
  opening.hidden=!showIntro;opening.inert=!showIntro||(full&&progress>.14);
  opening.style.opacity=String(1-Math.max(0,Math.min(1,(t-.025)/.165)));
  hero.style.transform='translateY('+(-Math.min(t/.19,1)*18)+'px)';
  const beatOpacity=Math.max(0,Math.min(1,(t-.15)/.065,(cabinsReady-t)/.055));
  flightBeat.hidden=beatOpacity===0;flightBeat.inert=beatOpacity<.15;
  if(!flightBeat.hidden){
    flightBeat.style.opacity=String(beatOpacity);flightBeat.style.setProperty('--board-progress',String(t));
    const phase=t<.235?'Exterior flyby':t<.82?'Opening the upper deck':'Upper deck revealed';
    if(phaseLabel.textContent!==phase)phaseLabel.textContent=phase;
  }
  visible('console',end);el('console').inert=!end;visible('journey-foot',end);visible('world-caption',end);visible('seat-view-switch',false);visible('seat-grid',false);
  stage.style.setProperty('--handover',String(full?Math.max(0,Math.min(1,(progress-handoverStart)/(handoverEnd-handoverStart))):1));
  stage.dataset.mode=end?'overview':showIntro?'intro':'boarding';stage.dataset.progress=progress.toFixed(3);
  caption(failed?'Aircraft cutaway':deckLabel(deck)+' · Drag to rotate');updateWorld(false);
  if(progress>.015&&!world&&!failed)void loadWorld();
  if(Math.abs(target-progress)>.00001)requestPaint();
}
function readRoute(focus=false){
  stopScroll();const [kind,param,view]=location.hash.slice(1).split('/');
  const seat=seatById.get((param??'').toUpperCase()),c=byCabin(param??'');
  if(detailsOpen&&(kind!=='seat'||route.kind!=='seat'||route.seat!==seat))showSeatDetails(false);
  if(kind==='cabin'&&c){route={kind:'cabin',cabin:c};}
  else if((kind==='seat'||kind==='review'||kind==='pass')&&seat?.available){
    const next=kind==='pass'&&confirmed!==seat.id?'review':kind;
    const panorama=kind==='seat'?view==='panorama':history.state?.seatPanorama===true;
    route={kind:next,seat,panorama};if(next!==kind)nav('#'+next+'/'+seat.id,true,panorama);
  }else{
    route={kind:'boarding'};
    if(kind==='cabins'){setDeck(param==='main'?'main':'upper');jumpEnd();}
    else{if(kind)nav('',true);window.scrollTo({top:0,behavior:'instant'});}
    render(false);paint(true);return;
  }
  jumpEnd();render(focus);
}
function resetToCabins(){
  go(deck==='main'?'#cabins/main':'#cabins');
  el('overview-panel').querySelector('h2')?.focus({preventScroll:true});
}
history.scrollRestoration='manual';
for(const link of document.querySelectorAll<HTMLElement>('[data-board]')){
  const prepare=()=>{void loadWorld();if(full)film.prepare();};
  link.addEventListener('pointerenter',prepare,{once:true});link.addEventListener('focus',prepare,{once:true});
  link.addEventListener('click',e=>{e.preventDefault();nav('#cabins');setDeck('upper');render(false);void loadWorld();travel(true,true);});
}
function prepareScroll(){
  if(full&&route.kind==='boarding'&&progress<handoverStart)film.prepare();
}
window.addEventListener('wheel',prepareScroll,{once:true,passive:true});
window.addEventListener('touchstart',prepareScroll,{once:true,passive:true});
buttons('[data-deck]').forEach(b=>b.onclick=()=>{const d=b.dataset.deck as Deck;nav(d==='upper'?'#cabins':'#cabins/main');setDeck(d);paint();});
buttons('[data-cabin]').forEach(b=>b.onclick=()=>selectCabin(byCabin(b.dataset.cabin!)!));
buttons('[data-try]').forEach(b=>b.onclick=()=>{b.closest('details')!.open=false;selectCabin(byCabin(b.dataset.try!)!);});
buttons('[data-back-cabins]')[0].onclick=resetToCabins;
buttons('[data-back-seats]')[0].onclick=()=>{if(route.kind==='seat')selectCabin(route.seat.cabin);};
buttons('[data-style]').forEach(b=>b.onclick=()=>{mapStyle=b.dataset.style==='plan'?'plan':'model';render(false);});
buttons('[data-home]')[0].onclick=returnHome;
buttons('[data-perspective]')[0].onclick=()=>{
  if(route.kind!=='seat'||!world)return;
  nav('#seat/'+route.seat.id+(route.panorama?'':'/panorama'),true);
  readRoute();
};
detailsToggle.onclick=()=>{
  if(route.kind!=='seat')return;
  showSeatDetails(!detailsOpen);
  if(detailsOpen)el('seat-panel').querySelector('h2')?.focus({preventScroll:true});
};
el('renderer').addEventListener('pointerdown',()=>{if(detailsOpen)showSeatDetails(false);});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&detailsOpen&&!booking.open&&!flightDetails.open){showSeatDetails(false);detailsToggle.focus({preventScroll:true});}
});
function openBooking(kind:'review'|'pass'){
  if(route.kind!=='seat'&&route.kind!=='review')return;
  if(kind==='pass'){confirmed=route.seat.id;write('confirmed',confirmed);}
  nav('#'+kind+'/'+route.seat.id,false,route.panorama);readRoute(true);
}
buttons('[data-book]')[0].onclick=()=>openBooking('pass');
buttons('[data-done]')[0].onclick=()=>dismiss(booking);
buttons('[data-flight-open]')[0].onclick=()=>flightDetails.showModal();
buttons('[data-review]')[0].onclick=()=>openBooking('review');
buttons('[data-confirm]')[0].onclick=()=>openBooking('pass');
buttons('[data-print]')[0].onclick=()=>window.print();
buttons('[data-edit]')[0].onclick=()=>{if(route.kind==='review'||route.kind==='pass')selectCabin(route.seat.cabin);};
function dismiss(dialog:HTMLDialogElement){
  if(dialog===booking&&(route.kind==='pass'||route.kind==='review')){nav('#seat/'+route.seat.id+(route.panorama?'/panorama':''),true);readRoute();buttons('[data-book]')[0].focus({preventScroll:true});}
  else dialog.close();
}
document.querySelectorAll<HTMLDialogElement>('dialog').forEach(d=>{
  d.querySelector<HTMLButtonElement>('[data-dismiss]')!.onclick=()=>dismiss(d);
  d.addEventListener('cancel',e=>{e.preventDefault();dismiss(d);});
  d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss(d);});
});
function changeMotion(enabled:boolean){
  const atCabins=stage.dataset.mode==='overview'||boardDestination||route.kind!=='boarding';
  const previous=progress;stopScroll();full=enabled;motionLabel();
  if(atCabins)jumpEnd();else if(previous>0)window.scrollTo({top:endY()*previous,behavior:'instant'});
  if(route.kind==='boarding')paint(true);else {if(!enabled)world?.snap();updateWorld(false);}
}
buttons('[data-motion-toggle]')[0].onclick=()=>{override=full?'reduce':'full';write('motion',override);changeMotion(!full);};
media.addEventListener('change',()=>{if(!override)changeMotion(!media.matches);});
window.addEventListener('popstate',()=>readRoute());window.addEventListener('hashchange',()=>{if(!booking.open)readRoute();});
window.addEventListener('scroll',requestPaint,{passive:true});
for(const name of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(name,()=>{if(scrollFrame||homeDelay)stopScroll();},{passive:true});
motionLabel();readRoute();
window.addEventListener('resize',()=>{if(route.kind!=='boarding')jumpEnd();requestPaint();});
if('requestIdleCallback' in window)window.requestIdleCallback(()=>void loadWorld(),{timeout:1800});else setTimeout(()=>void loadWorld(),600);
