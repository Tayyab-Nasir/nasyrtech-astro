import { loadContactConfig, submitContactRequest } from '../../contact-request';
import { requestedWorksheet } from '../../workflow-worksheet';
import { marketChange, marketFromQuery } from '../project-navigation';
import { campaignBriefLine, campaignName, campaignSourceFor, launchCampaign, redesignCampaign, type CampaignTag } from '../../../shared/workflow-campaign';
import type { LeadInput } from '../../../shared/assistant';
import { readEnquiryConsent } from '../../../shared/enquiry-consent';
import type { EnquiryCatalog } from '../enquiry-catalog.server';

type Offer = EnquiryCatalog['offers'][number];
function clone(id:string) {
  return (document.getElementById(id) as HTMLTemplateElement).content.cloneNode(true) as DocumentFragment;
}
async function requestedOffer(slug:string|null):Promise<Offer|undefined> {
  if(!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length>100)return;
  const response=await fetch('/assets/enquiry-options/'+slug+'.json',{signal:AbortSignal.timeout(15000)});
  if(response.status===404)return;
  if(!response.ok)throw Error('Package lookup unavailable');
  const item:Offer=await response.json();
  if(item.slug!==slug || !Array.isArray(item.plans))throw Error('Invalid package details');
  return item;
}
export function bindEnquiry(form:HTMLFormElement) {
  const query=new URLSearchParams(location.search);
  const submit=form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const submitRow=submit.parentElement!;
  const fields=form.querySelector('.field-grid')!;
  const privacy=form.querySelector('.contact-privacy')!;
  const consent=form.querySelector<HTMLInputElement>('[name="consent"]')!.parentElement!;
  const message=form.elements.namedItem('message') as HTMLTextAreaElement;
  const status=form.querySelector<HTMLElement>('.form-status')!;
  const boxes=[...form.querySelectorAll<HTMLInputElement>('[name="services"]')];
  const selected=new Set<string>();
  let config:'checking'|'ready'|'unavailable'='checking',email=false,pending=false,receipt='';
  let item:Offer|undefined,campaign:CampaignTag|undefined,includeCampaign=true;
  let attempt:{signature:string;key:string}|undefined;
  const selectedPackage=()=>item&&selected.has(boxes[item.parent]?.value)?item:undefined;
  const plan=()=>item?.plans.find(p=>p.name===query.get('package'));
  function buttonState(){
    submit.disabled=pending||!!receipt||config!=='ready';
    submit.firstChild!.textContent=pending?'Sending…':receipt?'Enquiry received':config==='checking'?'Preparing form…':'Send my enquiry';
    form.setAttribute('aria-busy',String(pending||config==='checking'));
  }
  function restart(label:string,reset:()=>void){
    const button=document.createElement('button');button.type='button';button.className='contact-restart';button.textContent=label;
    button.dataset.enquiryReset='';button.addEventListener('click',()=>{button.remove();reset();});status.before(button);
  }
  function error(text=''){
    form.querySelector('[role="alert"]')?.remove();form.querySelector('[data-enquiry-reset]')?.remove();
    if(!text)return;
    const p=document.createElement('p');p.className='form-error';p.setAttribute('role','alert');p.textContent=text;submitRow.before(p);
    if(attempt)restart('Start a new enquiry',()=>{attempt=undefined;error();});
  }
  function market(){
    form.querySelector('.brief-market')?.remove();
    const where=marketFromQuery();if(!where)return;
    const block=clone('brief-market');block.querySelector('strong')!.textContent=where.city+', '+where.country;
    block.querySelector('button')!.addEventListener('click',()=>{
      const url=new URL(location.href);url.searchParams.delete('market');history.replaceState(history.state,'',url);dispatchEvent(new Event(marketChange));
    });
    form.prepend(block);
  }
  function selection(){
    form.querySelector('.brief-package-selection')?.remove();
    const previous=form.querySelector<HTMLInputElement>('[name="campaignConsent"]');
    if(previous){includeCampaign=previous.checked;previous.parentElement?.remove();}
    const offer=selectedPackage();if(!offer)return;
    const block=clone('brief-package'),chosen=plan(),summary=block.querySelector('p')!;
    block.querySelector('strong')!.textContent=offer.title;
    if(chosen){
      summary.textContent=chosen.name+' / '+chosen.price;
      const detail=document.createElement('p'),note=document.createElement('small');
      detail.textContent=chosen.summary;note.textContent='No payment is taken. This package will be included in your enquiry.';
      summary.after(detail,note);
    }else summary.textContent='Choose a package on our pricing page or describe your project below.';
    fields.before(block);
    if(campaign){
      const source=clone('brief-campaign');source.querySelector('input')!.checked=includeCampaign;
      const topic=campaign.name===launchCampaign.name?'product launch checklist':campaign.name===redesignCampaign.name?'website redesign':'worksheet';
      source.querySelector('span')!.textContent='Include the '+topic+' link from '+campaign.source+' as the source of this enquiry.';
      consent.before(source);
    }
  }
  for(const box of boxes){
    if(box.dataset.service===query.get('service'))box.checked=true;
    if(box.checked)selected.add(box.value);
    box.addEventListener('change',()=>{if(box.checked)selected.add(box.value);else selected.delete(box.value);error();selection();});
  }
  const slug=query.get('offering');
  if(slug==='workflow-automation'&&!message.value)message.value=requestedWorksheet(query)??'';
  market();window.addEventListener('popstate',market);window.addEventListener(marketChange,market);
  const notices:Element[]=[];
  async function connect(){
    notices.splice(0).forEach(el=>el.remove());config='checking';buttonState();
    try{
      const [settings,offer]=await Promise.all([loadContactConfig(),requestedOffer(slug)]);
      email=settings.emailConnected;item=offer;
      const name=slug===launchCampaign.offering?launchCampaign.name:slug===redesignCampaign.offering?redesignCampaign.name:slug==='workflow-automation'?campaignName:undefined;
      const source=name&&campaignSourceFor(query,name);
      if(name&&source)campaign={name,source};
      selection();config='ready';
      const notice=clone(email?'brief-email':'brief-offline');notices.push(...notice.children);
      if(email)privacy.before(notice);else submitRow.before(notice);
    }catch{
      config='unavailable';const warning=clone('brief-failed');notices.push(...warning.children);
      warning.querySelector('button')!.addEventListener('click',connect);submitRow.before(warning);
    }
    buttonState();
  }
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(pending||receipt||config!=='ready')return;
    if(!selected.size){error('Choose at least one service so your brief has a clear starting point.');return;}
    const data=new FormData(form),value=(name:string)=>String(data.get(name)||'');
    const offer=selectedPackage(),where=marketFromQuery();
    const campaignLine=offer&&campaign&&data.get('campaignConsent')==='on'?'\n'+campaignBriefLine(campaign):'';
    const values={
      firstName:value('firstName'),lastName:value('lastName'),email:value('email'),phone:value('phone'),company:value('company'),website:'',
      offering:offer?.slug||'',plan:offer?plan()?.name||'':'',specialist:'consultant' as const,
      brief:(where?'Project market: '+where.city+', '+where.country+'\n':'')+'Services: '+[...selected].join(', ')+'\nBudget: '+value('budget')+campaignLine+'\n\n'+value('message'),
      timezone:'UTC',preferredTime:'',preferredInstant:null,...readEnquiryConsent(data),calendarConsent:false,
      emailConsent:email&&value('emailConsent')==='on',websiteTrap:'',
    };
    const signature=JSON.stringify(values);
    if(attempt && attempt.signature!==signature){error('An earlier attempt may have been saved. Retry the same details, or start a new enquiry before changing them.');return;}
    attempt??={signature,key:crypto.randomUUID()};
    const lead:LeadInput={...values,idempotencyKey:attempt.key};
    pending=true;error();buttonState();
    try{
      const result=await submitContactRequest(lead);receipt=result.reference;
      status.textContent='Your enquiry was saved for the NasyrTech team. Reference: '+receipt+'. Email delivery is not confirmed.';
      restart('Send another enquiry',()=>{attempt=undefined;receipt='';status.textContent='';buttonState();});
    }catch(e){error(e instanceof Error?e.message:'We could not confirm whether your enquiry was saved. Please retry the same details.');}
    finally{pending=false;buttonState();}
  });
  void connect();
}
