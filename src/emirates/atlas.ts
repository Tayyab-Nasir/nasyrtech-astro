import { byCabin, cabins, deckLabel, money, seatById, seatsIn, type Cabin, type Deck, type Seat } from './inventory';
import type { View, World } from './world';
import { boardingFilm } from './boarding-film';

const el=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E;
const buttons=(selector:string)=>Array.from(document.querySelectorAll<HTMLButtonElement>(selector));
const visible=(id:string,show:boolean)=>{el(id).hidden=!show;};
const setText=(id:string,value:string)=>{el(id).textContent=value;};
const stage=el('stage'),journey=el('journey'),opening=el('opening'),hero=opening.querySelector<HTMLElement>('.opening-copy')!,photo=opening.querySelector('img')!,strip=opening.querySelector<HTMLElement>('.flight-strip')!;
const booking=el<HTMLDialogElement>('booking-dialog'),flightDetails=el<HTMLDialogElement>('flight-dialog');
const media=matchMedia('(prefers-reduced-motion: reduce)');
const film=boardingFilm(el('boarding-film'));
const read=(key:string)=>{try{return sessionStorage.getItem('ek-atlas:'+key);}catch{return null;}};
const write=(key:string,value:string)=>{try{sessionStorage.setItem('ek-atlas:'+key,value);}catch{/* The flow also works in memory. */}};
let override=new URLSearchParams(location.search).get('motion') ?? read('motion');
let full=override==='full'||(override!=='reduce'&&!media.matches),deck:Deck='upper',mapStyle:'model'|'plan'='model',world:World|undefined,loading=false,failed=false;
let progress=0,confirmed=read('confirmed'),lastMode='',tick=0,scrollFrame=0,boardDestination=false;
type Route={kind:'boarding'}|{kind:'cabin';cabin:Cabin}|{kind:'seat'|'review'|'pass';seat:Seat};
let route:Route={kind:'boarding'};

function motionLabel(){
  document.documentElement.dataset.motion=full?'full':'reduce';
  const b=buttons('[data-motion-toggle]')[0];b.setAttribute('aria-pressed',String(full));b.querySelector('[data-motion-label]')!.textContent=full?'Motion on':'Motion off';
}
function press(selector:string,attribute:string,value:string){
  for(const b of buttons(selector))b.setAttribute('aria-pressed',String(b.getAttribute(attribute)===value));
}
function endY(){return journey.offsetTop+journey.offsetHeight-stage.offsetHeight-parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header'));}
function jumpEnd(){window.scrollTo({top:endY(),behavior:'instant'});}
function stopScroll(){if(scrollFrame)cancelAnimationFrame(scrollFrame);scrollFrame=0;boardDestination=false;}
function board(animate:boolean){
  stopScroll();route={kind:'boarding'};const start=scrollY,dest=endY();
  if(!animate||!full||Math.abs(dest-start)<8){jumpEnd();paint();return;}
  boardDestination=true;const began=performance.now();
  function move(now:number){
    const t=Math.min(1,(now-began)/1500),value=t*t*(3-2*t);
    window.scrollTo({top:start+(dest-start)*value,behavior:'instant'});
    if(t<1){scrollFrame=requestAnimationFrame(move);}else{stopScroll();paint();el('overview-panel').querySelector('h2')?.focus({preventScroll:true});}
  }
  scrollFrame=requestAnimationFrame(move);
}
function nav(hash:string,replace=false){
  if(location.hash!==hash){if(replace)history.replaceState(null,'',location.pathname+location.search+hash);else history.pushState(null,'',location.pathname+location.search+hash);}
}
function go(hash:string,focus=true){nav(hash);readRoute(focus);}
function selectCabin(cabin:Cabin){go('#cabin/'+cabin.id);}
function selectSeat(seat:Seat){if(seat.available)go('#seat/'+seat.id);}
function setDeck(d:Deck){
  deck=d;press('[data-deck]','data-deck',d);
  for(const b of buttons('[data-ondeck]'))b.hidden=b.dataset.ondeck!==d;
  if(failed)drawDiagram();
}
function stateView():View{
  if(route.kind==='boarding')return {kind:'boarding',progress:full?progress:progress>=.52?1:0,deck};
  if(route.kind==='cabin')return {kind:'cabin',cabin:route.cabin};
  return {kind:'seat',seat:route.seat};
}
function updateWorld(move=false){
  if(!world)return;
  const on=(route.kind==='boarding'&&progress>=.86)||(route.kind==='cabin'&&mapStyle==='model')||!['boarding','cabin'].includes(route.kind);
  world.show(on);if(on)world.setView(stateView(),move&&full);
}
function fallback(){
  failed=true;world=undefined;el('renderer').replaceChildren();el('markers').replaceChildren();
  const modelButton=buttons('[data-style=model]')[0];modelButton.disabled=true;modelButton.title='3D rendering is unavailable in this browser';
  mapStyle='plan';drawDiagram();render(false);paint();
}
async function loadWorld(){
  if(loading||world||failed)return;loading=true;
  try{
    const {createWorld}=await import('./world');world=createWorld(el('renderer'),el('markers'),selectCabin,selectSeat,fallback);updateWorld(false);
    if(route.kind!=='boarding')render(false);
  }catch{fallback();}finally{loading=false;}
}
function drawDiagram(){
  const area=el('renderer');if(!failed||route.kind!=='boarding')return;
  const canvas=document.createElement('canvas');canvas.className='diagram';canvas.width=920;canvas.height=550;canvas.setAttribute('aria-label',deckLabel(deck)+' aircraft diagram');
  const c=canvas.getContext('2d');if(!c)return;
  c.translate(465,276);c.scale(1.06,1.06);c.fillStyle='#d7d0bf';c.strokeStyle='#a99d86';c.lineWidth=2;
  for(const s of [-1,1]){c.save();c.scale(1,s);c.beginPath();c.moveTo(-59,20);c.lineTo(-145,207);c.lineTo(-126,212);c.lineTo(78,25);c.closePath();c.fill();c.stroke();
    c.beginPath();c.moveTo(-247,10);c.lineTo(-306,79);c.lineTo(-282,82);c.lineTo(-188,15);c.closePath();c.fill();c.stroke();
    for(const [x,y]of [[-52,99],[-98,155]]){c.fillStyle='#e8e1d3';c.fillRect(x,y,35,12);c.strokeRect(x,y,35,12);}c.restore();}
  c.fillStyle='#f7f2e7';c.beginPath();c.moveTo(-327,0);c.bezierCurveTo(-284,-24,-234,-34,-170,-34);c.lineTo(232,-34);c.bezierCurveTo(296,-34,339,-11,344,0);c.bezierCurveTo(339,11,296,34,232,34);c.lineTo(-170,34);c.bezierCurveTo(-234,34,-284,24,-327,0);c.fill();c.stroke();
  for(const [i,cabin] of cabins.filter(k=>k.deck===deck).entries()){
    c.fillStyle=cabin.color;
    for(let x=0;x<14;x++)for(let y=0;y<4;y++)c.fillRect((i? -202:67)+x*10,-22+y*12,6,8);
  }
  area.replaceChildren(canvas);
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
  buttons('[data-confirm]')[0].hidden=done;buttons('[data-print]')[0].hidden=!done;
  if(flightDetails.open)flightDetails.close();
  if(!booking.open)booking.showModal();
  if(done)buttons('[data-print]')[0].focus({preventScroll:true});
}
function caption(text:string){
  el('world-caption').lastElementChild!.textContent=text;
}
function render(focus:boolean){
  const c=route.kind==='cabin'?route.cabin:route.kind!=='boarding'?route.seat.cabin:undefined;
  const selected=route.kind!=='boarding'&&route.kind!=='cabin'?route.seat:undefined;
  const kind=route.kind==='boarding'?'overview':route.kind==='cabin'?'cabin':'seat';
  if(c)setDeck(c.deck);
  visible('overview-panel',kind==='overview');visible('selection-panel',kind==='cabin');visible('seat-panel',kind==='seat');
  const plan=kind==='cabin'&&mapStyle==='plan'||kind==='seat'&&failed;
  visible('boarding-film',kind==='overview'&&!failed);
  visible('seat-grid',plan);visible('look-tools',kind==='seat'&&!failed&&Boolean(world));press('[data-style]','data-style',mapStyle);
  if(c){
    setText('deck-title',deckLabel(c.deck)+' · Rows '+c.rows[0]+'–'+c.rows.at(-1));
    setText('cabin-name',c.name);setText('cabin-desc',c.detail+' Select an available seat.');setText('cabin-layout',c.layout);setText('cabin-fee',money(c.fee));
    caption(plan?'Seat map':!world?'Loading 3D cabin':'3D cabin · Select a seat');
    if(plan)renderGrid(c,selected);
  }else caption(failed?'Aircraft diagram':'Cutaway · '+deckLabel(deck));
  if(selected){
    setText('seat-cabin',selected.cabin.name);setText('seat-id',selected.id);setText('seat-position',selected.position);setText('seat-deck',deckLabel(selected.cabin.deck));setText('seat-fee',money(selected.cabin.fee));
    setText('seat-detail',failed?selected.cabin.feature+'. Your seat is highlighted on the cabin map.':selected.cabin.feature+'. Drag the view to look around from this seat.');
    caption(failed?'Seat '+selected.id+' · Map':'Seat '+selected.id+' · 360° view');
  }
  if(route.kind==='review'||route.kind==='pass')bookingContent(route.seat,route.kind==='pass');else if(booking.open)booking.close();
  if(route.kind!=='boarding'){
    opening.hidden=true;opening.inert=true;el('console').hidden=false;el('console').inert=false;visible('journey-foot',true);visible('world-caption',!plan);el('flight-beat').style.opacity='0';stage.dataset.mode=kind;
    updateWorld(kind!==lastMode);if(!world&&!failed)void loadWorld();
    if(focus&&!booking.open)(kind==='cabin'?el('cabin-name'):el('seat-panel').querySelector<HTMLElement>('h2'))?.focus({preventScroll:true});
    if(focus)setText('announcement',selected?'Seat '+selected.id+', '+selected.position+', '+money(selected.cabin.fee)+'.':c!.name+' seat selection.');
  }
  lastMode=kind;
}
function paint(){
  tick=0;const header=document.querySelector('header')!.getBoundingClientRect().height;
  progress=Math.max(0,Math.min(1,(header-journey.getBoundingClientRect().top)/Math.max(1,journey.offsetHeight-stage.offsetHeight)));
  if(route.kind!=='boarding'){
    if(progress>.90||booking.open||flightDetails.open)return;
    route={kind:'boarding'};nav('',true);render(false);
  }
  const end=progress>=.86,showIntro=full?progress<.44:!end;
  visible('boarding-film',!failed||!end);film.scrub(progress,full&&progress>.007);
  const t=full?progress:0;
  opening.hidden=!showIntro;opening.inert=!showIntro||(full&&progress>.10);
  opening.style.opacity=String(full?1-Math.max(0,Math.min(1,(t-.095)/.34)):1);
  photo.style.transform='scale('+(1+.75*t)+') translateX('+(-t*6)+'%)';
  hero.style.opacity=strip.style.opacity=String(Math.max(0,1-t*5.2));
  const beat=full?Math.max(0,1-Math.abs(progress-.58)/.25):0;el('flight-beat').style.opacity=String(beat);
  visible('console',end);el('console').inert=!end;visible('journey-foot',end);visible('world-caption',end);visible('look-tools',false);visible('seat-grid',false);
  stage.dataset.mode=end?'overview':showIntro?'intro':'boarding';stage.dataset.progress=progress.toFixed(3);
  caption(failed?'Aircraft diagram':deckLabel(deck)+' · Drag to rotate');updateWorld(false);
  if(progress>.015&&!world&&!failed)void loadWorld();
}
function readRoute(focus=false){
  stopScroll();const [kind,param]=location.hash.slice(1).split('/');
  const seat=seatById.get((param??'').toUpperCase()),c=byCabin(param??'');
  if(kind==='cabin'&&c){route={kind:'cabin',cabin:c};}
  else if((kind==='seat'||kind==='review'||kind==='pass')&&seat?.available){
    const next=kind==='pass'&&confirmed!==seat.id?'review':kind;route={kind:next,seat};if(next!==kind)nav('#'+next+'/'+seat.id,true);
  }else{
    route={kind:'boarding'};
    if(kind==='cabins'){setDeck(param==='main'?'main':'upper');jumpEnd();}
    else{if(kind)nav('',true);window.scrollTo({top:0,behavior:'instant'});}
    render(false);paint();return;
  }
  jumpEnd();render(focus);
}
function resetToCabins(){
  go(deck==='main'?'#cabins/main':'#cabins');
  el('overview-panel').querySelector('h2')?.focus({preventScroll:true});
}
history.scrollRestoration='manual';
for(const link of document.querySelectorAll<HTMLElement>('[data-board]')){
  link.addEventListener('pointerenter',()=>void loadWorld(),{once:true});link.addEventListener('focus',()=>void loadWorld(),{once:true});
  link.addEventListener('click',e=>{e.preventDefault();nav('#cabins');setDeck('upper');render(false);void loadWorld();board(true);});
}
buttons('[data-deck]').forEach(b=>b.onclick=()=>{const d=b.dataset.deck as Deck;nav(d==='upper'?'#cabins':'#cabins/main');setDeck(d);paint();});
buttons('[data-cabin]').forEach(b=>b.onclick=()=>selectCabin(byCabin(b.dataset.cabin!)!));
buttons('[data-back-cabins]')[0].onclick=resetToCabins;
buttons('[data-back-seats]')[0].onclick=()=>{if(route.kind==='seat')selectCabin(route.seat.cabin);};
buttons('[data-style]').forEach(b=>b.onclick=()=>{mapStyle=b.dataset.style==='plan'?'plan':'model';render(false);});
buttons('[data-home]')[0].onclick=()=>{go('');document.querySelector<HTMLElement>('.identity')?.focus({preventScroll:true});};
buttons('[data-turn]').forEach(b=>b.onclick=()=>world?.look(b.dataset.turn!));
buttons('[data-flight-open]')[0].onclick=()=>flightDetails.showModal();
buttons('[data-review]')[0].onclick=()=>{if(route.kind==='seat')go('#review/'+route.seat.id);};
buttons('[data-confirm]')[0].onclick=()=>{if(route.kind==='review'){confirmed=route.seat.id;write('confirmed',confirmed);go('#pass/'+confirmed);}};
buttons('[data-print]')[0].onclick=()=>window.print();
buttons('[data-edit]')[0].onclick=()=>{if(route.kind==='review'||route.kind==='pass')selectCabin(route.seat.cabin);};
function dismiss(dialog:HTMLDialogElement){
  if(dialog===booking&&(route.kind==='pass'||route.kind==='review')){nav('#seat/'+route.seat.id,true);readRoute();buttons('[data-review]')[0].focus({preventScroll:true});}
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
  if(route.kind==='boarding')paint();else updateWorld(false);
}
buttons('[data-motion-toggle]')[0].onclick=()=>{override=full?'reduce':'full';write('motion',override);changeMotion(!full);};
media.addEventListener('change',()=>{if(!override)changeMotion(!media.matches);});
window.addEventListener('popstate',()=>readRoute());window.addEventListener('hashchange',()=>{if(!booking.open)readRoute();});
window.addEventListener('scroll',()=>{if(!tick)tick=requestAnimationFrame(paint);},{passive:true});
for(const name of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(name,()=>{if(scrollFrame)stopScroll();},{passive:true});
motionLabel();readRoute();
window.addEventListener('resize',()=>{if(route.kind!=='boarding')jumpEnd();if(!tick)tick=requestAnimationFrame(paint);});
if('requestIdleCallback' in window)window.requestIdleCallback(()=>void loadWorld(),{timeout:1800});else setTimeout(()=>void loadWorld(),600);
