import { enhance } from './surface';
import { getState, subscribe } from './state';
import { maintainConversationStorage, maintainPendingBookingStorage, readPendingBooking } from '../../assistant-storage';

export function bindAssistantEntry(shell: Element) {
  const slot=document.createElement('span');
  const entry=shell.querySelector<HTMLTemplateElement>('#assistant-entry');
  shell.insertBefore(slot,shell.querySelector(':scope > #site-menu'));
  function launch(open:boolean) {
    enhance(slot,async()=>{
      const [{default:React},{default:Launcher}]=await Promise.all([import('react'),import('../../AssistantLauncher')]);
      return ({intro})=>React.createElement(Launcher,{ready:!intro,initialOpen:open});
    },'now');
  }
  // A pending booking resumes its existing status reader even while minimized.
  if(!entry || readPendingBooking()){launch(false);return;}
  const host=entry.content.firstElementChild!.cloneNode(true) as HTMLElement;
  const greeting=shell.querySelector<HTMLTemplateElement>('#assistant-greeting');
  const events=new AbortController();
  const options={signal:events.signal};
  const stopConversation=maintainConversationStorage(),stopBooking=maintainPendingBookingStorage();
  let timer=0,active=false;
  function coversForm(){
    const rect=document.querySelector('#project-brief')?.getBoundingClientRect();
    return !!rect && rect.bottom>0 && rect.top<innerHeight;
  }
  function dismiss(){host.querySelector('.nt-greeting')?.remove();}
  function remember(){dismiss();try{sessionStorage.setItem('nt-assistant-greeting','seen');}catch{/* Optional storage. */}}
  function sync(){
    clearTimeout(timer);
    host.hidden=host.inert=getState().intro;
    if(host.hidden || active)return;
    if(!host.isConnected)slot.append(host);
    try{if(sessionStorage.getItem('nt-assistant-greeting')==='seen')return;}catch{/* Show without storage. */}
    timer=window.setTimeout(()=>{
      if(!host.querySelector('.nt-greeting') && greeting && !document.querySelector('dialog[open]') && !coversForm())
        host.prepend(greeting.content.cloneNode(true));
    },18000);
  }
  const unwatch=subscribe(sync);
  function clearOverForm(){if(host.querySelector('.nt-greeting')&&coversForm())dismiss();}
  window.addEventListener('scroll',clearOverForm,{passive:true,...options});
  document.addEventListener('focusin',clearOverForm,options);
  host.addEventListener('click',event=>{
    const button=event.target instanceof Element && event.target.closest('button');
    if(!button)return;
    if(button.matches('.nt-greeting-close')){remember();host.querySelector<HTMLButtonElement>('.nt-launcher')?.focus();return;}
    if(active)return;
    active=true;remember();clearTimeout(timer);unwatch();events.abort();stopConversation();stopBooking();
    launch(true);
  },options);
  sync();
}
