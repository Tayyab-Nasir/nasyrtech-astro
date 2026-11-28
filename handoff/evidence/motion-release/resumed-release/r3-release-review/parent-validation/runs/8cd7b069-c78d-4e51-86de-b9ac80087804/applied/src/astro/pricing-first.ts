import { inflateSync, strFromU8 } from 'three/examples/jsm/libs/fflate.module.js';
import { projectLinkFor, redesignFromLocation } from './project-navigation';
import type { Market } from '../market-index';
declare const PRICING_MARKETS: string[];
function projectLinkFromLocation(path:string){
 const slug=new URLSearchParams(location.search).get('market');
 // On /pricing/ only the redesign journey can be a campaign origin.
 return projectLinkFor(path,slug && PRICING_MARKETS.includes(slug)?{slug} as Market:undefined,'/pricing/',redesignFromLocation());
}
import { requestedPricingSlug, type PricingIndex } from './pricing-intent';

declare const PRICING_TABLE: string;
const entry=document.currentScript!.parentElement!;
let index: PricingIndex, table: [Array<string|number[]>,number[]], compare=false;
const verified=new Map<string,HTMLElement>();
const remember=(e:Event)=>{const {slug,panel}=(e as CustomEvent).detail;verified.set(slug,panel);};
entry.addEventListener('pricing:verified',remember);
function groups(){return index ??= JSON.parse(JSON.parse(entry.querySelector('astro-island')!.getAttribute('opts')!).value).index;}
function unpack(slug:string){
 const saved=verified.get(slug);if(saved)return saved.cloneNode(true) as HTMLElement;
 table ??= JSON.parse(strFromU8(inflateSync(Uint8Array.from(atob(PRICING_TABLE),c=>c.charCodeAt(0)))));
 function expand(id:number):string{const atom=table[0][id];return typeof atom==='string'?atom:atom.map(expand).join('');}
 const template=document.createElement('template');template.innerHTML=expand(table[1][groups().flatMap(g=>g.offers).indexOf(slug)]);
 return template.content.firstElementChild as HTMLElement;
}
function offer(slug:string){
 const current=entry.querySelector<HTMLElement>('#pricing-service-panel')!, group=groups().findIndex(g=>g.offers.includes(slug));
 const same=current.querySelector('#pricing-plan-panel')!.getAttribute('aria-labelledby')==='pricing-service-'+slug;
 const next=same?current:unpack(slug);
 for(const a of next.querySelectorAll('a[href^="/"]'))a.setAttribute('href',projectLinkFromLocation(a.getAttribute('href')!));
 if(!same){const focus=current.contains(document.activeElement)?document.activeElement?.id:'';current.replaceWith(next);if(focus)document.getElementById(focus)?.focus({preventScroll:true});}
 for(const [i,tab] of [...entry.querySelectorAll<HTMLButtonElement>('.pricing-category-tabs button')].entries()){
   tab.setAttribute('aria-selected',String(i===group));tab.tabIndex=i===group?0:-1;
 }
 entry.dataset.pricingSeed=slug;
}
function initialize(){
 if(!location.search||entry.dataset.pricingSeed)return;
 offer(requestedPricingSlug(groups(),new URLSearchParams(location.search)));
 entry.inert=false;entry.style.removeProperty('visibility');
}
Object.assign(entry,{pricingInitialize:initialize});
if(location.search){entry.inert=true;entry.style.visibility='hidden';}
function capture(event:MouseEvent|KeyboardEvent){
 let button=(event.target as Element)?.closest<HTMLButtonElement>('#packages button[role="tab"],#packages .pricing-compare-toggle');
 if(!button||entry.inert||button.disabled||event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
 if('key' in event){
   if(button.getAttribute('role')!=='tab')return;
   const list=button.parentElement!;
   switch(event.key){
    case 'ArrowLeft':button=(button.previousElementSibling||list.lastElementChild) as HTMLButtonElement;break;
    case 'ArrowRight':button=(button.nextElementSibling||list.firstElementChild) as HTMLButtonElement;break;
    case 'Home':button=list.firstElementChild as HTMLButtonElement;break;
    case 'End':button=list.lastElementChild as HTMLButtonElement;break;
    default:return; // Enter/Space generate one native click.
   }
   button.focus();button.scrollIntoView?.({block:'nearest',inline:'nearest',behavior:'smooth'});
 } else if(event.button!==0)return;
 event.preventDefault();event.stopPropagation();
 if(button.getAttribute('role')!=='tab'){compare=!compare;return;}
 const slug=button.id.startsWith('pricing-category-')?groups()[Number(button.id.slice('pricing-category-'.length))].offers[0]:button.id.slice('pricing-service-'.length);
 const group=groups().find(g=>g.offers.includes(slug))!;
 const path='/pricing/?'+new URLSearchParams({category:group.category,service:slug})+'#packages';
 compare=false;offer(slug);history.replaceState(null,'',projectLinkFromLocation(path));
 entry.dataset.pricingChoice=slug;entry.dispatchEvent(new Event('pricing:choice'));
}
entry.addEventListener('click',capture,true);entry.addEventListener('keydown',capture,true);
entry.addEventListener('pricing:ready',()=>{
 entry.removeEventListener('click',capture,true);entry.removeEventListener('keydown',capture,true);
 entry.removeEventListener('pricing:verified',remember);verified.clear();
 if(compare)entry.querySelector<HTMLButtonElement>('.pricing-compare-toggle')?.click();
},{once:true});
