import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowUp, ArrowUpRight, ArrowLeft, Minus, ArrowCounterClockwise, CalendarBlank, Check, CheckCircle, WarningCircle, DownloadSimple, Trash, ShieldCheck, Sparkle } from '@phosphor-icons/react';
import { studioContact } from '../shared/studio-locations';
import { BrandLogo } from './BrandLogo';
import { clearPendingBooking, conversationLifetime, conversationStorageKey as storageKey, readPendingBooking, savePendingBooking } from './assistant-storage';
import type { PendingBooking } from './assistant-storage';
import { chatPageContext } from './assistant-page-context';
import type { AssistantConfig, AssistantOffering, AssistantReply, ChatTurn, LeadInput, LeadReceipt, MeetingBookingView, MeetingSlot, Specialist } from '../shared/assistant';
import './assistant-panel.css';

type Message = {id:string; role:ChatTurn['role']; text:string; result?:AssistantReply};
class AssistantRequestError extends Error {
  constructor(public code:string,message:string){super(message);}
}
const specialistNames: Record<Specialist,string>={consultant:'Project consultant',designer:'Brand / UI designer',developer:'Website / app developer',marketing:'Marketing specialist',animation:'Animation specialist',ai:'AI solutions specialist'};
const starterPrompts=['I want to redesign my website','Help me compare packages','I need AI automation'];
const timeZoneChoices=[
  ['America/New_York','Eastern Time (US)'],['America/Toronto','Eastern Time (Canada)'],
  ['America/Chicago','Central Time (US & Canada)'],['America/Regina','Saskatchewan'],
  ['America/Denver','Mountain Time'],['America/Phoenix','Arizona'],
  ['America/Los_Angeles','Pacific Time'],['America/Anchorage','Alaska'],
  ['Pacific/Honolulu','Hawaii'],['America/Halifax','Atlantic Time (Canada)'],
  ['America/St_Johns','Newfoundland'],['Europe/London','United Kingdom'],
  ['Australia/Sydney','Australia — Sydney & Melbourne'],['Australia/Brisbane','Australia — Brisbane'],
  ['Australia/Adelaide','Australia — Adelaide'],['Australia/Perth','Australia — Perth'],
  ['Asia/Dubai','Gulf — UAE & Oman'],['Asia/Riyadh','Gulf — Saudi Arabia & Qatar'],['UTC','UTC'],
] as const;
function StudioContactLinks() {
  return <div className="nt-direct-contact" aria-label="Contact NasyrTech directly">
    <a href={`mailto:${studioContact.email}`}>{studioContact.email}</a>
    <a href={`tel:${studioContact.telephone}`}>{studioContact.phone}</a>
  </div>;
}

function deviceTimeZone() {
  try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch{return '';}
}
function timeZones() {
  try{return typeof Intl.supportedValuesOf==='function'?Intl.supportedValuesOf('timeZone'):[];}catch{return [];}
}
function localTime(timestamp:number,zone:string) {
  try {
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(timestamp).map(part=>[part.type,part.value]));
    return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
  }catch{return '';}
}
function slotLabel(timestamp:number,zone:string) {
  try{return new Intl.DateTimeFormat('en-US',{timeZone:zone,weekday:'short',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'shortOffset'}).format(timestamp);}
  catch{return 'Enter a valid time zone to view times';}
}
function safeMeetUrl(value:string|undefined) {
  if(!value)return '';
  try{const url=new URL(value);return url.protocol==='https:'&&url.hostname==='meet.google.com'&&!url.username&&!url.password&&!url.port?url.href:'';}catch{return '';}
}
function bookingMessage(value:MeetingBookingView) {
  if(value.state==='confirmed'){
    const conference=value.conference==='ready'&&safeMeetUrl(value.meetUrl)?'Your Google Meet link is ready.':value.conference==='pending'?'Your Google Meet link is being prepared.':'The Google Meet link needs follow-up.';
    return `Your meeting is on the calendar. ${conference} ${value.notifications==='requested'?'Invitations were requested, but email delivery is not verified.':'Invitation delivery has not been verified.'}`;
  }
  if(value.state==='cancelled')return 'This meeting was not booked, or its calendar event was cancelled. Check your project request before choosing another time.';
  if(['rejected','unavailable','expired','slot_unavailable'].includes(value.state))return 'Your project request is saved, but this time was not booked. You can start a new request for another time.';
  return 'Your project request is saved. The booking status is not yet confirmed; check its status before trying again.';
}
function needsBookingCheck(value:MeetingBookingView) {
  return ['held','submitting','uncertain'].includes(value.state) || (value.state==='confirmed'&&value.conference==='pending');
}
function restore(): {messages:Message[];savedAt:number|null} {
  try {
    const saved=JSON.parse(sessionStorage.getItem(storageKey)||'null');
    const age=Date.now()-saved?.savedAt;
    if(typeof saved?.savedAt==='number'&&Number.isFinite(saved.savedAt)&&age>=0&&age<conversationLifetime&&Array.isArray(saved.messages)) {
      return {messages:saved.messages.filter((m:Message)=>m&&['user','assistant'].includes(m.role)&&typeof m.text==='string').slice(-12),savedAt:saved.savedAt};
    }
  }catch{/* storage is optional */}
  return {messages:[],savedAt:null};
}
function restoredSelection(messages:Message[]) {
  const result=[...messages].reverse().find(message=>message.role==='assistant'&&message.result)?.result;
  const slug=result?.contextOffering??(Array.isArray(result?.offerings)&&result.offerings.length===1?result.offerings[0]?.slug:'');
  const offering=typeof slug==='string'&&/^[a-z0-9-]{1,80}$/.test(slug)?slug:'';
  const specialist=typeof result?.specialist==='string'&&Object.prototype.hasOwnProperty.call(specialistNames,result.specialist)?result.specialist:'consultant';
  return {offering,plan:'',specialist:specialist as Specialist};
}
function saveFile(name:string, value:unknown) {
  const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=name;a.click();window.setTimeout(()=>URL.revokeObjectURL(url),500);
}

function PackageCard({item,onChoose,selectedPlan,pending}:{item:AssistantOffering;onChoose:(item:AssistantOffering,plan:string)=>void;selectedPlan?:string;pending:boolean}) {
  const [active,setActive]=useState(()=>Math.max(0,item.plans.findIndex(plan=>plan.name===selectedPlan)));
  const comparison=useRef<HTMLDetailsElement>(null);
  const packageTabs=useRef<(HTMLButtonElement|null)[]>([]);
  const sharedNote=item.plans.every(option=>option.note===item.plans[0].note);
  function viewPlan(index:number) {
    setActive(index);
    if(comparison.current)comparison.current.open=false;
    requestAnimationFrame(()=>packageTabs.current[index]?.focus({preventScroll:true}));
  }
  const plan=item.plans[active];
  return <section className="nt-package" aria-label={`${item.title} packages`}>
    <a className="nt-package-title" href={item.href}>{item.title}<ArrowUpRight size={15}/></a>
    <div className="nt-package-tabs" role="group" aria-label={`Choose a ${item.title} package to compare`}>
      {item.plans.map((p,index)=><button key={p.name} ref={node=>{packageTabs.current[index]=node;}} onClick={()=>setActive(index)} aria-pressed={active===index}>{p.name}</button>)}
    </div>
    <div className="nt-package-detail">
      <p className="nt-price"><strong>${plan.price.toLocaleString('en-US')}</strong><span>USD · {plan.billing==='month'?'per month':plan.billing==='setup'?'one-time setup':'one-time project'}</span></p>
      <p className="nt-package-summary">{plan.summary}</p>
      <details ref={comparison} className="nt-compare" onToggle={event=>{const details=event.currentTarget;if(details.open)requestAnimationFrame(()=>details.querySelector('ol')?.scrollIntoView({block:'nearest',inline:'nearest'}));}}>
        <summary>Compare all three packages</summary>
        <p>Compare the published scope and inclusions for each option.</p>
        <ol className="nt-compare-list">{item.plans.map((option,index)=><li key={option.name}>
          <div className="nt-compare-heading"><strong>{option.name}</strong><b>${option.price.toLocaleString('en-US')}</b></div>
          <p>{option.summary} · {option.billing==='month'?'per month':option.billing==='setup'?'one-time setup':'one-time project'}</p>
          <ul className="nt-compare-features" aria-label={`${option.name} inclusions`}>{option.features.map(feature=><li key={feature}><Check size={13}/><span>{feature}</span></li>)}</ul>
          <p>{option.delivery} · {option.revisions}</p>
          {!sharedNote&&<p>{option.note}</p>}
          <button className="nt-compare-select" onClick={()=>viewPlan(index)}>View {option.name} package</button>
        </li>)}</ol>
        {sharedNote&&<p className="nt-compare-note">Applies to all packages: {item.plans[0].note}</p>}
      </details>
      <ul>{plan.features.map(feature=><li key={feature}><Check size={13}/><span>{feature}</span></li>)}</ul>
      <details><summary>Timing, revisions & exclusions</summary><p>{plan.delivery}. {plan.revisions}</p><p>{plan.note}</p></details>
      <div className="nt-package-actions"><button disabled={pending} onClick={()=>onChoose(item,plan.name)}>Discuss {plan.name}<ArrowUpRight size={15}/></button><a href={item.pricingHref}>Full comparison</a></div>
    </div>
  </section>;
}

export default function AssistantPanel({open,onMinimize,onUnread}:{open:boolean;onMinimize:()=>void;onUnread:()=>void}) {
  const [config,setConfig]=useState<AssistantConfig|null>(null);
  const [restored]=useState(restore);
  const [restoredBooking]=useState(readPendingBooking);
  const [wasResumed,setWasResumed]=useState(Boolean(restoredBooking));
  const [messages,setMessages]=useState<Message[]>(restored.messages);
  const persistedMessages=useRef(messages);
  const savedAt=useRef(restored.savedAt);
  const [input,setInput]=useState('');
  const [pending,setPending]=useState(false);
  const [error,setError]=useState('');
  const [requestChanged,setRequestChanged]=useState(false);
  const [priorBooking,setPriorBooking]=useState<PendingBooking|null>(null);
  const [mode,setMode]=useState<'chat'|'form'|'receipt'>(restoredBooking?'receipt':'chat');
  const [meeting,setMeeting]=useState(false);
  const [selection,setSelection]=useState(()=>restoredSelection(messages));
  const [receipt,setReceipt]=useState<LeadReceipt|null>(restoredBooking?{reference:restoredBooking.reference,status:'meeting_requested',message:'Your meeting request was saved. Check its status before trying to book another time.'}:null);
  const [submitted,setSubmitted]=useState<LeadInput|null>(null);
  const [retryReference,setRetryReference]=useState('');
  const [deleted,setDeleted]=useState(false);
  const [deviceZone]=useState(deviceTimeZone);
  const [timezone,setTimezone]=useState(deviceZone||'UTC');
  const [zoneChoice,setZoneChoice]=useState(deviceZone?'local':'UTC');
  const [slots,setSlots]=useState<MeetingSlot[]>([]);
  const [slotState,setSlotState]=useState<'idle'|'loading'|'ready'|'error'>('idle');
  const [slotError,setSlotError]=useState('');
  const [slotsTruncated,setSlotsTruncated]=useState(false);
  const [slotStart,setSlotStart]=useState('');
  const [manualTime,setManualTime]=useState(false);
  const [booking,setBooking]=useState<MeetingBookingView|null>(restoredBooking?{state:'uncertain'}:null);
  const [bookingChoice,setBookingChoice]=useState<{start:number;specialist:Specialist}|null>(restoredBooking?{start:restoredBooking.start,specialist:restoredBooking.specialist}:null);
  const scroll=useRef<HTMLDivElement>(null);
  const composer=useRef<HTMLTextAreaElement>(null);
  const formError=useRef<HTMLDivElement>(null);
  const formSubmit=useRef<HTMLButtonElement>(null);
  const openRef=useRef(open);
  const unreadRef=useRef(onUnread);
  unreadRef.current=onUnread;
  const formTitle=useRef<HTMLHeadingElement>(null);
  const receiptTitle=useRef<HTMLHeadingElement>(null);
  const formKey=useRef(crypto.randomUUID());
  const busy=useRef(false);
  const mounted=useRef(true);
  const automaticChecks=useRef({key:'',count:0});
  useEffect(()=>{
    openRef.current=open;
    if(!open)return;
    const timer=window.setTimeout(()=>mode==='chat'?composer.current?.focus({preventScroll:true}):mode==='form'?formTitle.current?.focus():receiptTitle.current?.focus(),80);
    return()=>clearTimeout(timer);
  },[open,mode]);
  useEffect(()=>{
    if(!open)return;
    const close=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!document.querySelector('dialog[open]')){event.preventDefault();onMinimize();}};
    document.addEventListener('keydown',close);
    return()=>document.removeEventListener('keydown',close);
  },[open,onMinimize]);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
  useEffect(()=>{
    try {
      if(messages!==persistedMessages.current) {
        persistedMessages.current=messages;
        if(messages.length) {
          savedAt.current=Date.now();
          sessionStorage.setItem(storageKey,JSON.stringify({savedAt:savedAt.current,messages:messages.slice(-12)}));
        } else {
          savedAt.current=null;
          sessionStorage.removeItem(storageKey);
        }
      } else if(savedAt.current===null) sessionStorage.removeItem(storageKey);
      const timestamp=savedAt.current;
      if(timestamp===null)return;
      const timer=window.setTimeout(()=>{
        try {
          const current=JSON.parse(sessionStorage.getItem(storageKey)||'null');
          if(current?.savedAt===timestamp)sessionStorage.removeItem(storageKey);
        }catch{/* storage is optional */}
      },Math.max(0,timestamp+conversationLifetime-Date.now()));
      return()=>window.clearTimeout(timer);
    }catch{/* storage is optional */}
  },[messages]);
  useEffect(()=>{if(mode==='chat'&&scroll.current)scroll.current.scrollTop=scroll.current.scrollHeight;},[messages,pending,mode]);
  useEffect(()=>{
    if(mode!=='form'||!error)return;
    const frame=requestAnimationFrame(()=>{
      if(requestChanged||priorBooking)formError.current?.querySelector('button')?.focus({preventScroll:true});
      formError.current?.scrollIntoView({block:'nearest'});
    });
    return()=>cancelAnimationFrame(frame);
  },[error,mode,requestChanged,priorBooking]);
  async function connect() {
    const response=await fetch('/api/assistant/config',{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000)});
    const data=await response.json();
    if(!response.ok)throw new Error(data.message||'The assistant could not connect. Please try again.');
    setConfig(data);return data as AssistantConfig;
  }
  useEffect(()=>{connect().catch(reason=>{if(mounted.current)setError(reason.message);});},[]);
  async function request(path:string,body?:unknown,method='POST') {
    let current=config||await connect();
    const send=()=>fetch(`/api/assistant/${path}`,{method,credentials:'same-origin',headers:{'Content-Type':'application/json','X-Assistant-CSRF':current.csrf},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(35000)});
    let response=await send();
    if(response.status===401){current=await connect();response=await send();}
    const data=await response.json();
    if(!response.ok)throw new AssistantRequestError(typeof data.error==='string'?data.error:'request_failed',data.message||'This request could not be completed. Please retry.');
    return data;
  }
  useEffect(()=>{
    if(deleted||mode!=='receipt'||!receipt||!bookingChoice||!booking||!needsBookingCheck(booking))return;
    const key=`${receipt.reference}:${bookingChoice.start}:${bookingChoice.specialist}`;
    if(automaticChecks.current.key!==key)automaticChecks.current={key,count:0};
    if(automaticChecks.current.count>=2)return;
    let active=true;let timer:number|undefined;
    const schedule=()=>{timer=window.setTimeout(check,automaticChecks.current.count===0?3000:5000);};
    const check=async()=>{
      if(!active)return;
      if(busy.current){timer=window.setTimeout(check,1000);return;}
      automaticChecks.current.count++;busy.current=true;setPending(true);
      let updated:MeetingBookingView|undefined;
      try{
        updated=await request('booking-status',{reference:receipt.reference,...bookingChoice}) as MeetingBookingView;
        if(active){
          setBooking(updated);
          if(!openRef.current && ((updated.state==='confirmed'&&updated.conference==='ready') || ['cancelled','rejected','unavailable','expired','slot_unavailable'].includes(updated.state)))unreadRef.current();
        }
      }catch{/* A manual status check remains available if a background read fails. */}
      finally{busy.current=false;if(mounted.current)setPending(false);}
      if(active && automaticChecks.current.count<2 && (!updated||needsBookingCheck(updated)))schedule();
    };
    schedule();
    return()=>{active=false;if(timer!==undefined)window.clearTimeout(timer);};
  },[deleted,mode,receipt?.reference,bookingChoice?.start,bookingChoice?.specialist,booking?.state,booking?.conference,config?.csrf]);
  useEffect(()=>{
    if(!open||!booking||!receipt)return;
    if((booking.state==='confirmed'&&booking.conference==='ready'&&safeMeetUrl(booking.meetUrl))
      ||['cancelled','rejected','unavailable','expired','slot_unavailable'].includes(booking.state))clearPendingBooking(receipt.reference);
  },[open,receipt?.reference,booking?.state,booking?.conference,booking?.meetUrl]);
  async function send(text:string,retry=false) {
    if(busy.current||!text.trim())return;
    busy.current=true;setPending(true);setError('');
    const next=retry?messages:[...messages,{id:crypto.randomUUID(),role:'user' as const,text:text.trim()}];
    setMessages(next);if(!retry)setInput('');
    try{
      const result=await request('chat',{messages:next.slice(-15).map(({role,text:content})=>({role,content})),page:chatPageContext(location.pathname,location.search)}) as AssistantReply;
      if(!mounted.current)return;
      // An AI reply proves the provider is configured. A guided fallback does
      // not: later messages may still be sent to the configured provider when it recovers.
      setConfig(previous=>previous&&result.mode==='ai'?{...previous,aiAvailable:true}:previous);
      setMessages([...next,{id:crypto.randomUUID(),role:'assistant',text:result.reply,result}]);
      setSelection(previous=>{const offering=result.contextOffering??(result.offerings.length===1?result.offerings[0]?.slug:'')??'';return {offering,plan:offering&&offering===previous.offering?previous.plan:'',specialist:result.specialist};});
      if(!openRef.current)onUnread();
    }catch(reason){if(mounted.current){setError(reason instanceof Error?reason.message:'Connection interrupted. Please try again.');if(!openRef.current)unreadRef.current();}}
    finally{busy.current=false;if(mounted.current)setPending(false);}
  }
  const handoff=(wantMeeting:boolean,item?:AssistantOffering,plan='')=>{
    // Do not let an in-flight chat reply change a request the visitor is reviewing.
    if(busy.current)return;
    setError('');setRequestChanged(false);setPriorBooking(null);setRetryReference('');setMeeting(wantMeeting);setMode('form');formKey.current=crypto.randomUUID();
    setSlots([]);setSlotStart('');setSlotState('idle');setSlotError('');setManualTime(false);setBooking(null);setBookingChoice(null);
    if(item)setSelection({offering:item.slug,plan,specialist:config?.offerings.find(offering=>offering.slug===item.slug)?.specialist||'consultant'});
    if(scroll.current)scroll.current.scrollTop=0;
  };
  const canBook=Boolean(config?.calendarConnected&&config.schedulingSpecialists?.includes(selection.specialist));
  const useSlots=meeting&&canBook&&!manualTime;
  async function loadSlots(){
    if(busy.current)return;
    busy.current=true;setPending(true);setSlotState('loading');setSlotStart('');setSlotError('');setError('');
    try{
      const result=await request('slots',{specialist:selection.specialist,days:14}) as {slots:MeetingSlot[];truncated:boolean};
      if(!Array.isArray(result.slots)||result.slots.length>500||result.slots.some(slot=>!Number.isSafeInteger(slot.start)||!Number.isSafeInteger(slot.end)||slot.start>=slot.end))throw new Error('Available times could not be loaded.');
      setSlots(result.slots);setSlotsTruncated(result.truncated===true);setSlotState('ready');
    }catch(reason){setSlots([]);setSlotState('error');setSlotError(reason instanceof Error?reason.message:'Available times could not be loaded.');}
    finally{busy.current=false;if(mounted.current){setPending(false);if(!openRef.current)unreadRef.current();}}
  }
  async function refreshBooking(){
    if(!receipt||!bookingChoice||busy.current)return;
    busy.current=true;setPending(true);setError('');
    try{const result=await request('booking-status',{reference:receipt.reference,...bookingChoice}) as MeetingBookingView;setBooking(result);if(!openRef.current)onUnread();}
    catch{setError('Booking status could not be checked. Your request remains saved; please try again later.');if(mounted.current&&!openRef.current)unreadRef.current();}
    finally{busy.current=false;setPending(false);}
  }
  function chooseAnotherTime(){
    if(!receipt||!booking||!['rejected','unavailable','expired','cancelled','slot_unavailable'].includes(booking.state))return;
    setRetryReference(receipt.reference);setSelection(submitted?{offering:submitted.offering,plan:submitted.plan,specialist:submitted.specialist}:{...selection,specialist:bookingChoice?.specialist||'consultant'});
    if(submitted){setTimezone(submitted.timezone);setZoneChoice(submitted.timezone===deviceZone?'local':timeZoneChoices.some(([zone])=>zone===submitted.timezone)?submitted.timezone:'other');}setError('');setRequestChanged(false);setMeeting(true);setMode('form');
    setSlots([]);setSlotStart('');setSlotState('idle');setSlotError('');setManualTime(false);formKey.current=crypto.randomUUID();
    if(scroll.current)scroll.current.scrollTop=0;
  }
  function returnToPriorBooking(){
    const prior=readPendingBooking();
    if(!prior){setPriorBooking(null);setError('The earlier booking check has expired. You can continue with a new request.');return;}
    setReceipt({reference:prior.reference,status:'meeting_requested',message:'Your meeting request was saved. Check its status before trying to book another time.'});
    setSubmitted(null);setBookingChoice({start:prior.start,specialist:prior.specialist});setBooking({state:'uncertain'});
    setWasResumed(true);setPriorBooking(null);setError('');setMode('receipt');
  }
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(busy.current||requestChanged)return;
    const form=new FormData(event.currentTarget);
    const selected=useSlots?Number(slotStart):NaN;
    const preferredTime=useSlots?localTime(selected,timezone):meeting?String(form.get('preferredTime')||''):'';
    if(useSlots&&(!slotStart||!slots.some(slot=>slot.start===selected)||!preferredTime)){setError('Choose an available time and a valid time zone.');return;}
    const prior=useSlots?readPendingBooking():null;
    if(prior){setPriorBooking(prior);setError('An earlier booking is still being checked. Check its status before booking another time.');return;}
    setPriorBooking(null);
    const accepted=form.get('consent')==='on';
    const lead={...Object.fromEntries(form.entries()),offering:selection.offering,plan:selection.plan,specialist:selection.specialist,timezone,consent:accepted,calendarConsent:useSlots&&form.get('calendarConsent')==='on',emailConsent:Boolean(config?.emailConnected)&&form.get('emailConsent')==='on',preferredTime,preferredInstant:useSlots?selected:null,idempotencyKey:formKey.current} as LeadInput;
    busy.current=true;setPending(true);setError('');
    try{
      const result=await request('leads',lead) as LeadReceipt;setReceipt(result);setSubmitted(lead);setDeleted(false);setWasResumed(false);
      if(useSlots){
        const choice={start:selected,specialist:selection.specialist};setBookingChoice(choice);
        savePendingBooking(result.reference,choice.start,choice.specialist);
        try{setBooking(await request('book',{reference:result.reference,...choice,confirm:true}) as MeetingBookingView);}
        catch{setBooking({state:'uncertain'});}
      }else{setBooking(null);setBookingChoice(null);}
      setRetryReference('');setMode('receipt');if(!openRef.current)onUnread();
    }
    catch(reason){
      if(reason instanceof AssistantRequestError&&reason.code==='request_changed')setRequestChanged(true);
      setError(reason instanceof AssistantRequestError?reason.message:'We could not confirm whether your request was saved. Retrying unchanged details on this form during the same session avoids a duplicate.');
      if(mounted.current&&!openRef.current)unreadRef.current();
    }
    finally{busy.current=false;setPending(false);}
  }
  const last=messages.at(-1);
  const latestReply=[...messages].reverse().find(message=>message.role==='assistant'&&message.result)?.result;
  const usingGuide=Boolean(config&&(!config.aiAvailable||latestReply?.mode==='guide'));
  const meetUrl=safeMeetUrl(booking?.meetUrl);
  return <section id="nt-assistant-panel" className="nt-panel" role="dialog" aria-label="NasyrTech studio assistant" hidden={!open} onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();onMinimize();}}}>
    <header className="nt-panel-header"><span className="nt-panel-mark"><BrandLogo symbolOnly tone="white"/></span><div><strong>NasyrTech</strong><p><span/> {config?usingGuide?'Studio guide':'AI studio assistant':'Studio assistant'}</p></div><button onClick={()=>{if(!pending){setWasResumed(false);setMessages([]);setMode('chat');setError('');setRequestChanged(false);setRetryReference('');setInput('');setSelection({offering:'',plan:'',specialist:'consultant'});setReceipt(null);setSubmitted(null);setDeleted(false);setMeeting(false);setBooking(null);setBookingChoice(null);setSlots([]);setSlotStart('');setSlotState('idle');setSlotError('');setManualTime(false);formKey.current=crypto.randomUUID();}}} disabled={pending} aria-label="New conversation" title="New conversation"><ArrowCounterClockwise size={19}/></button><button onClick={onMinimize} aria-label="Minimize assistant"><Minus size={21}/></button></header>
    <div className="nt-panel-nav"><span>{mode==='chat'?'YOUR IDEA. OUR NEXT CONVERSATION.':mode==='form'?'A LITTLE CONTEXT GOES A LONG WAY.':'YOUR NEXT STEP.'}</span></div>
    <div className="nt-panel-scroll" ref={scroll} data-native-scroll>
      {mode==='chat'&&usingGuide&&<div className="nt-setup-notice" role="status">{config?.aiAvailable?'AI replies are temporarily unavailable. Our guided service and package finder can still help.':config?.leadCapture?'AI replies are being connected. For now, use our guided service and package finder or send a project request.':'AI replies and project requests are being connected. Our guided service and package finder can still help.'}</div>}
      {mode==='chat'?<>
        {!messages.length&&<div className="nt-welcome"><span className="nt-eyebrow">CREATIVE THINKING. CLEAR DIRECTION.</span><h2>Good questions.<br/><span>Better next steps.</span></h2><p>I'm NasyrTech's {config&&!usingGuide?'AI assistant':'studio guide'}. Tell me what you're working on. I'll help you explore services and compare packages{config?.leadCapture?', or reach the right specialist':''}.</p><div className="nt-starters">{starterPrompts.map(text=><button disabled={pending} key={text} onClick={()=>send(text)}>{text}<ArrowUpRight size={17}/></button>)}</div><span className="nt-welcome-foot"><Sparkle size={14}/> Branding, digital, motion & AI. Connected.</span></div>}
        <div className="nt-messages" aria-label="Conversation">{messages.map(message=><article className={`nt-message nt-message-${message.role}`} key={message.id}><span className="nt-message-author">{message.role==='user'?'YOU':message.result?.mode==='guide'?'NASYRTECH · GUIDE':'NASYRTECH · AI'}</span><p>{message.text}</p>{message.result?.offerings.map(item=><PackageCard key={item.slug} item={item} pending={pending} selectedPlan={selection.offering===item.slug?selection.plan:undefined} onChoose={(offering,plan)=>handoff(false,offering,plan)}/>)}{message.result?.sources&&<div className="nt-sources">{message.result.sources.map(source=><a key={source.href} href={source.href}>{source.title}<ArrowUpRight size={12}/></a>)}</div>}</article>)}</div>
        {pending&&<div className="nt-thinking" role="status"><i/><i/><i/><span>Finding the right direction…</span></div>}
        {last?.result&&!pending&&<div className="nt-followups">{last.result.suggestions.map(text=><button key={text} onClick={()=>send(text)}>{text}<ArrowUpRight size={13}/></button>)}{['meeting','handoff'].includes(last.result.nextStep)&&<button className="nt-followup-primary" disabled={pending} onClick={()=>handoff(last.result?.nextStep==='meeting')}><CalendarBlank size={16}/>{last.result.nextStep==='meeting'?'Request a discussion':'Start a project'}</button>}</div>}
        {error&&<div className="nt-error" role="alert"><p>{error}</p>{last?.role==='user'?<button disabled={pending} onClick={()=>send(last.text,true)}>Retry message</button>:<button onClick={()=>{setError('');connect().catch(reason=>setError(reason.message));}}>Reconnect</button>}<a href="/contact/">Open contact page<ArrowUpRight size={13}/></a></div>}
      </>:mode==='form'?<>
        <button className="nt-back" disabled={pending} onClick={()=>{setMode(retryReference?'receipt':'chat');setRetryReference('');setError('');}}><ArrowLeft size={16}/>{retryReference?'Back to saved request':'Back to conversation'}</button>
        <div className="nt-form-intro"><h2 tabIndex={-1} ref={formTitle}>{meeting?'Meet the right mind.':'Make the first connection.'}</h2><p>{config&&!config.leadCapture?'Project and meeting requests are being connected.':useSlots?'Share your project and choose an available time for your conversation.':meeting?'Share your project and preferred time. The team will need to confirm the appointment.':'Tell us a little about you and what you would like to build.'}</p></div>
        <StudioContactLinks/>
        {retryReference&&<div className="nt-form-note nt-retry-note" role="status"><WarningCircle size={16}/><p>Your earlier request {retryReference} stays saved. Submitting this form creates a new request for another time; a meeting is confirmed only after booking succeeds.</p></div>}
        {!config?<div className="nt-form-note" role="status"><p>{error||'Connecting the studio assistant…'}</p></div>:!config.leadCapture?<div className="nt-form-note" role="status"><ShieldCheck size={16}/><p>Please use the email address or phone number above to reach the studio directly.</p></div>:<form className="nt-lead-form" onSubmit={submit}>
          <div className="nt-field-row"><label>First name<input name="firstName" autoComplete="given-name" defaultValue={retryReference?submitted?.firstName:undefined} required maxLength={80}/></label><label>Last name<input name="lastName" autoComplete="family-name" defaultValue={retryReference?submitted?.lastName:undefined} required maxLength={80}/></label></div>
          <label>Email address<input type="email" name="email" autoComplete="email" defaultValue={retryReference?submitted?.email:undefined} required maxLength={254} placeholder="you@company.com"/></label>
          <label>Phone number<input type="tel" name="phone" autoComplete="tel" defaultValue={retryReference?submitted?.phone:undefined} required maxLength={40} placeholder="Include your country code"/></label>
          <label>Company <span>(optional)</span><input name="company" autoComplete="organization" defaultValue={retryReference?submitted?.company:undefined} maxLength={140}/></label>
          <label>Current website <span>(optional)</span><input type="url" name="website" autoComplete="url" defaultValue={retryReference?submitted?.website:undefined} placeholder="https://your-website.com" maxLength={300}/></label>
          <label>What can we help with?<select disabled={pending} value={selection.offering} onChange={event=>{const selected=config?.offerings.find(item=>item.slug===event.target.value);setSelection({offering:event.target.value,plan:'',specialist:selected?.specialist||'consultant'});setSlots([]);setSlotStart('');setSlotState('idle');}}><option value="">Help me decide</option>{config?.offerings.map(item=><option value={item.slug} key={item.slug}>{item.title}</option>)}</select></label>
          {selection.plan&&<p className="nt-selected-package"><CheckCircle size={17}/>{selection.plan} package selected<button type="button" onClick={()=>setSelection({...selection,plan:''})}>Clear</button></p>}
          <label>Who would you like to speak with?<select disabled={pending} value={selection.specialist} onChange={event=>{setSelection({...selection,specialist:event.target.value as Specialist});setSlots([]);setSlotStart('');setSlotState('idle');}}>{Object.entries(specialistNames).map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label>
          <label>A little about your project<textarea name="brief" required minLength={12} maxLength={2500} rows={4} placeholder="Your goal, what needs to change, and any timeline or budget…" defaultValue={retryReference?submitted?.brief:messages.filter(item=>item.role==='user').slice(-3).map(item=>item.text).join('\n').slice(0,2500)}/></label>
          <label className="nt-checkbox"><input type="checkbox" disabled={pending} checked={meeting} onChange={event=>{setMeeting(event.target.checked);setSlots([]);setSlotStart('');setSlotState('idle');}}/><span>I'd like a meeting</span></label>
          <label>Your time zone<select value={zoneChoice} onChange={event=>{const choice=event.target.value;setZoneChoice(choice);setTimezone(choice==='local'?deviceZone:choice==='other'?'':choice);}}>{deviceZone&&<option value="local">My device's time zone</option>}{timeZoneChoices.map(([zone,label])=><option key={zone} value={zone}>{label}</option>)}<option value="other">Other time zone…</option></select><small>Meeting times use the time zone you choose.</small></label>
          {zoneChoice==='other'&&<label>Enter your time zone<input required value={timezone} onChange={event=>setTimezone(event.target.value)} list="nt-timezones" maxLength={80} placeholder="For example, Europe/Paris"/><datalist id="nt-timezones">{timeZones().map(zone=><option key={zone} value={zone}/>)}</datalist></label>}
          {useSlots?<div className="nt-slots">
            <div className="nt-slots-head"><strong>Choose an available time</strong><button type="button" onClick={loadSlots} disabled={pending}>{slotState==='loading'?'Checking…':slotState==='idle'?'Check availability':'Refresh times'}</button></div>
            <p>Times are shown in your time zone, including the UTC offset.</p>
            {slotState==='ready'&&slots.length>0&&<label>Available times<select aria-label="Available times" required value={slotStart} onChange={event=>setSlotStart(event.target.value)}><option value="">Select a time</option>{slots.map(slot=><option key={slot.start} value={slot.start}>{slotLabel(slot.start,timezone)}</option>)}</select></label>}
            {slotState==='ready'&&slotsTruncated&&<p>Showing the earliest available times.</p>}
            {slotState==='ready'&&!slots.length&&<p role="status">No times are available in the next two weeks.</p>}
            {slotState==='error'&&<p role="alert">{slotError}</p>}
            <button type="button" className="nt-slots-link" onClick={()=>{setManualTime(true);setSlotStart('');}}>Request a time instead</button>
          </div>:meeting&&<label>Preferred date & time<input type="datetime-local" name="preferredTime" required/><small>This is a preference, not a reserved slot.</small>{canBook&&<button type="button" className="nt-slots-link" onClick={()=>setManualTime(false)}>Choose an available time instead</button>}</label>}
          <label className="nt-trap" aria-hidden="true">Leave this empty<input name="websiteTrap" tabIndex={-1} autoComplete="off"/></label>
          <label className="nt-checkbox nt-consent"><input type="checkbox" name="consent" required/><span>I agree to send these details to NasyrTech for a follow-up about my project or meeting request.</span></label>
          {useSlots&&<label className="nt-checkbox nt-consent"><input type="checkbox" name="calendarConsent" required/><span>I agree to share my email, selected service and specialist with Google Calendar to request meeting invitations.</span></label>}
          {config?.emailConnected&&<label className="nt-checkbox nt-consent" key={useSlots?'booking-email':meeting?'meeting-request-email':'project-email'}><input type="checkbox" name="emailConsent" required/><span>{useSlots?'I agree to receive meeting notifications by email and have my contact and project details sent to the studio by email.':meeting?'I agree to receive a copy of my meeting request and have my contact and project details sent to the studio by email.':'I agree to receive an email acknowledgement and have my contact and project details sent to the studio by email.'}</span></label>}
          <p className="nt-privacy-link">Read our <a href="/privacy-policy/" target="_blank" rel="noopener noreferrer">Privacy Policy<span className="sr-only"> (opens in a new tab)</span></a>.</p>
          {config&&!config.emailConnected&&<div className="nt-form-note" role="status"><WarningCircle size={16}/><p>Email notifications are temporarily unavailable. Please also email <a href="mailto:contact@nasyrtech.com">contact@nasyrtech.com</a> so our team receives your request.</p></div>}
          <div className="nt-form-note"><ShieldCheck size={16}/><p>{useSlots?'Selecting Book meeting submits your project request and attempts to reserve this time. Invitations are requested through Google Calendar.':'Your request will be saved; no appointment or email delivery is confirmed here.'}</p></div>
          {error&&<div ref={formError} className="nt-error" role="alert"><p>{error}</p>{requestChanged&&<button type="button" onClick={()=>{formKey.current=crypto.randomUUID();setRequestChanged(false);setError('');requestAnimationFrame(()=>formSubmit.current?.focus());}}>Keep these details for a new request</button>}{priorBooking&&<button type="button" onClick={returnToPriorBooking}>Check earlier booking</button>}</div>}
          <button ref={formSubmit} type="submit" className="nt-primary" disabled={pending||requestChanged||!config?.leadCapture||(useSlots&&!slotStart)}>{pending?'Saving your request…':useSlots?'Book meeting':meeting?'Send meeting request':'Send project enquiry'}<ArrowUpRight size={18}/></button>
        </form>}
      </>:<div className="nt-receipt">
        <span className="nt-receipt-icon">{!deleted&&booking?.state==='cancelled'?<WarningCircle size={40} weight="light"/>:<CheckCircle size={40} weight="light"/>}</span><span className="nt-eyebrow">{deleted?'REQUEST REMOVED':booking?.state==='cancelled'?'MEETING UPDATE':'REQUEST SAVED'}</span>
        <h2 tabIndex={-1} ref={receiptTitle}>{deleted?'You’re in control.':booking?.state==='cancelled'?'Let’s take another look.':'A good start.'}</h2>
        {wasResumed&&!deleted&&<p>We restored a recent booking check in this tab. Check its status before requesting another time.</p>}
        <p>{deleted?'Your submitted request was removed from our enquiry records.':booking?bookingMessage(booking):receipt?.message}</p>
        {!deleted&&<StudioContactLinks/>}
        {!deleted&&config&&!config.emailConnected&&<p>Email notifications are temporarily unavailable. Please also email <a href="mailto:contact@nasyrtech.com">contact@nasyrtech.com</a> so our team receives your request.</p>}
        {!deleted&&<>
          {meetUrl&&booking?.state==='confirmed'&&<a className="nt-meet-link" href={meetUrl} target="_blank" rel="noopener noreferrer">Open Google Meet<ArrowUpRight size={15}/></a>}
          {bookingChoice&&booking&&['held','submitting','uncertain','confirmed','not_found'].includes(booking.state)&&!(booking.conference==='ready'&&meetUrl)&&<button className="nt-slots-link nt-status-check" disabled={pending} onClick={refreshBooking}>{pending?'Checking…':'Check booking status'}</button>}
          {bookingChoice&&booking&&['rejected','unavailable','expired','cancelled','slot_unavailable'].includes(booking.state)&&<button className="nt-retry-action" disabled={pending} onClick={chooseAnotherTime}>Choose another time<ArrowUpRight size={15}/></button>}
          <code>{receipt?.reference}</code><button className="nt-primary" onClick={()=>saveFile('nasyrtech-project-request.json',{receipt,request:submitted,booking})}><DownloadSimple size={17}/>{submitted?'Download your request':'Download booking status'}</button>
          {(bookingChoice||submitted?.emailConsent)&&<p className="nt-removal-note">{bookingChoice?<>Removing enquiry details stops a booking still waiting to be submitted. It does not cancel a calendar event that may have been created{config?.emailConnected?' or recall a notification already being sent':''}.</>:'Removing enquiry details cancels pending notifications, but cannot recall an email already being sent.'}</p>}
          <button className="nt-delete" disabled={pending} onClick={async()=>{if(busy.current||!receipt)return;busy.current=true;setPending(true);setError('');try{await request(`leads/${receipt.reference}`,undefined,'DELETE');clearPendingBooking(receipt.reference);setWasResumed(false);setDeleted(true);setSubmitted(null);receiptTitle.current?.focus();}catch(reason){setError(reason instanceof Error?reason.message:'Could not remove this request.');}finally{busy.current=false;if(mounted.current)setPending(false);}}}><Trash size={14}/>Remove this request</button>
        </>}
        {error&&<p className="nt-error" role="alert">{error}</p>}<button className="nt-back" onClick={()=>{setMode('chat');setError('');}}>Back to conversation<ArrowUpRight size={15}/></button>
      </div>}
    </div>
    {mode==='chat'&&<><div className="nt-handoff-bar"><button disabled={pending} onClick={()=>handoff(false)}>Start a project<ArrowUpRight size={13}/></button><button disabled={pending} onClick={()=>handoff(true)}><CalendarBlank size={14}/>Request a meeting</button></div><form className="nt-composer" onSubmit={event=>{event.preventDefault();send(input);}}><label className="nt-sr-only" htmlFor="nt-chat-message">Message NasyrTech assistant</label><textarea ref={composer} id="nt-chat-message" placeholder="What's on your mind?" value={input} onChange={event=>setInput(event.target.value)} maxLength={1600} rows={2} onKeyDown={event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.nativeEvent.isComposing){event.preventDefault();send(input);}}}/><button type="submit" disabled={pending||!input.trim()} aria-label="Send message"><ArrowUp size={21}/></button></form></>}
    <footer className="nt-panel-foot"><span>{config&&!usingGuide?'AI guidance. Human expertise.':'Clear direction. Human expertise.'}</span></footer>
    <div className="nt-sr-only" role="status" aria-live="polite">{!open?'':pending?'Working on your request.':mode==='receipt'?deleted?'Request removed.':booking?bookingMessage(booking):receipt?.message||'Request saved.':last?.role==='assistant'?last.text:''}</div>
  </section>;
}
