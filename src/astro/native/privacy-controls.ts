import {browserChoice,choiceStatus,choiceEvent,storeChoice,type Choice} from '../../analytics-choice';
// The preferences are usable independently of any chatbot/React download. SSR
// and no-JS still render the original disabled, 'checking' state and explanation.
export function installPrivacyChoices(){
  const el=document.querySelector<HTMLElement>('#analytics .counts-settings');
  if(!el||el.dataset.privacyReady==='true')return;
  const state=el.querySelector<HTMLElement>('[role="status"] strong'),actions=el.querySelector<HTMLElement>('.counts-actions');
  const buttons=actions?.querySelectorAll('button');if(!state||!actions||buttons?.length!==2)return;
  el.dataset.privacyReady='true';
  // The SSR renderer can emit both text nodes and a comment after <strong>.
  // Retain the live region and label, replacing the whole status once.
  while(state.nextSibling)state.nextSibling.remove();
  const statusText=document.createTextNode('');state.after(statusText);
  const update=(choice:Choice)=>{
    statusText.data=' '+choiceStatus[choice];
    if(choice==='blocked'||choice==='unavailable'){actions.remove();return;}
    if(!actions.isConnected)state.parentElement?.after(actions);
    for(const [i,b] of Array.from(buttons).entries()){b.disabled=choice==='loading';b.setAttribute('aria-pressed',String(choice===(i===0?'on':'off')));}
  };
  const sync=()=>update(browserChoice());sync();
  buttons.forEach((b,i)=>b.addEventListener('click',()=>update(storeChoice(i===0))));
  window.addEventListener(choiceEvent,sync);window.addEventListener('storage',sync);window.addEventListener('pageshow',sync);
}
