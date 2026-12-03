import { projectLinkFor, redesignFromLocation } from './project-navigation';
import type { Market } from '../market-index';
declare const PRICING_MARKETS: string[];
function projectLinkFromLocation(path:string){
 const slug=new URLSearchParams(location.search).get('market');
 // On /pricing/ only the redesign journey can be a campaign origin.
 return projectLinkFor(path,slug && PRICING_MARKETS.includes(slug)?{slug} as Market:undefined,'/pricing/',redesignFromLocation());
}
import { isPricingTab, pricingGroupFor, pricingTabSlug } from '../pricing-groups';
import { comparisonFeatures, standardPackageFeatures } from '../package-guarantees';
import { requestedPricingSlug, type PricingIndex } from './pricing-intent';

type Plan = [string,string,string,string,string,string,string[]];
declare const PRICING_SHELL:string, PRICING_FRAMES:[string,string][], PRICING_ROWS:Record<string,[number,string,string,string,string,Plan[]]>;
const entry=document.currentScript!.parentElement!;
let index:PricingIndex, complete=false, adopted=false;
const verified=new Map<string,HTMLElement>(), bases=new WeakMap<HTMLAnchorElement,string>();
const remember=(e:Event)=>{const {slug,panel}=(e as CustomEvent).detail;verified.set(slug,panel);};
entry.addEventListener('pricing:verified',remember);
function groups(){return index ??= JSON.parse(JSON.parse(entry.querySelector('astro-island')!.getAttribute('opts')!).value).index;}
function html(markup:string){const t=document.createElement('template');t.innerHTML=markup;return t.content.firstElementChild as HTMLElement;}
const clone=(e:Element)=>e.cloneNode(true) as HTMLElement;
function rows(panel:Element,slug:string,expanded:boolean){
 const plans=PRICING_ROWS[slug][5];
 panel.querySelectorAll('.pricing-plan ul').forEach((ul,i)=>{
   const sample=ul.firstElementChild!;
   const features=comparisonFeatures([...plans[i][6], ...standardPackageFeatures],expanded);
   ul.replaceChildren(...features.map(feature=>{const li=clone(sample);li.querySelector('span')!.textContent=feature;return li;}));
 });
 const b=panel.querySelector('.pricing-compare-toggle')!;b.firstChild!.nodeValue=expanded?'Show the essentials':'Compare all inclusions';b.setAttribute('aria-expanded',String(expanded));
}
function panelFor(shell:HTMLElement,slug:string){
 const saved=verified.get(slug);if(saved)return clone(saved);
 const [group,title,intro,path,note,plans]=PRICING_ROWS[slug];
 const [frame,icon]=PRICING_FRAMES[group],panel=html(frame),plan=shell.querySelector('#pricing-plan-panel')!;panel.append(plan);
 plan.setAttribute('aria-labelledby','pricing-service-'+slug);
 for(const tab of panel.querySelectorAll<HTMLButtonElement>('[role=tab]')){const on=tab.id==='pricing-service-'+pricingTabSlug(slug);tab.tabIndex=on?0:-1;tab.setAttribute('aria-selected',String(on));}
 const q=(selector:string)=>plan.querySelector(selector)!;
 const scopeGroup=pricingGroupFor(slug), scopes=q('.pricing-scope-options') as HTMLElement;
 scopes.hidden=!scopeGroup;
 scopes.querySelector('div')!.replaceChildren(...(scopeGroup?.scopes ?? []).map(([id,label])=>{
   const button=document.createElement('button');
   button.type='button'; button.id=(id===pricingTabSlug(slug)?'pricing-option-':'pricing-service-')+id;
   button.dataset.pricingScope=id; button.setAttribute('aria-pressed',String(id===slug)); button.textContent=label;
   return button;
 }));
 q('.pricing-selected-service svg').replaceWith(html(icon));q('.pricing-selected-service p').textContent=intro;q('.pricing-selected-service a').setAttribute('href',path);
 q('h3 .sr-only').textContent=title;
 const word=q('h3 .roll-word'),letter=word.firstElementChild!;
 const words=title.split(' ');word.parentElement!.replaceChildren(...words.map((text,i)=>{const node=word.cloneNode(false) as Element;for(const ch of text){const glyph=clone(letter);for(const span of glyph.querySelectorAll('.roll-glyph > span'))span.textContent=ch;node.append(glyph);}if(i+1<words.length)node.append(' ');return node;}));
 q('.pricing-scope-note p').textContent=note;
 plan.querySelectorAll('.pricing-plan').forEach((card,i)=>{const [summary,price,billing,delivery,revisions,href]=plans[i];for(const [sel,text] of [['.pricing-fit',summary],['.pricing-quote strong',price],['.pricing-quote span',billing],['.pricing-plan-details span:first-child',delivery],['.pricing-plan-details span:last-child',revisions]])card.querySelector(sel)!.textContent=text;card.querySelector('a')!.setAttribute('href',href);});
 rows(panel,slug,false);return panel;
}
function decorate(root:Element){for(const a of root.querySelectorAll<HTMLAnchorElement>('a[href^="/"]')){const base=bases.get(a)??a.getAttribute('href')!;bases.set(a,base);a.setAttribute('href',projectLinkFromLocation(base));}}
function selectTabs(section:Element,group:number){section.querySelectorAll<HTMLButtonElement>('.pricing-category-tabs button').forEach((b,i)=>{b.tabIndex=i===group?0:-1;b.setAttribute('aria-selected',String(i===group));});}
// First Compare can replace its whole section. Match the captured owner, never the action alone.
function replacementFocus(section:Element,owner:Element|null){
 if(!owner || !section.contains(owner))return;
 const link=owner.matches('a[href]'),key=link?'href':'id',value=owner.getAttribute(key);
 const selector=link&&value?'a[href]':owner.id?'[id]':owner.matches('.pricing-compare-toggle')?'.pricing-compare-toggle':'';
 if(!selector)return;
 const locate=(scope:Element)=>{
   const matches=[...scope.querySelectorAll<HTMLElement>(selector)].filter(el=>el.tagName===owner.tagName && el.getAttribute(key)===value);
   return matches.length===1?matches[0]:undefined;
 };
 if(locate(section)===owner)return locate;
}
function offer(slug:string,restoreId=true){
 const section=entry.querySelector('#packages')!,group=PRICING_ROWS[slug][0];
 const early=!complete&&!adopted, current=section.querySelector('#pricing-service-panel');
 const focused=document.activeElement,focus=section.contains(focused)?focused?.id:'';
 if(early || !current || current.querySelector('#pricing-plan-panel')?.getAttribute('aria-labelledby')!=='pricing-service-'+slug){
   const shell=html(PRICING_SHELL),old=shell.querySelector('#pricing-service-panel')!,panel=panelFor(shell,slug);decorate(panel);
   if(early){old.replaceWith(panel);selectTabs(shell,group);section.replaceWith(shell);adopted=true;} // The parser finishes in the detached old section, never in the new live one.
   else {current!.replaceWith(panel);selectTabs(section,group);}
   if(restoreId && focus && !focused?.isConnected)document.getElementById(focus)?.focus({preventScroll:true});
 }else{if(entry.dataset.pricingExpanded==='true')rows(current,slug,false);decorate(current);selectTabs(section,group);}
 entry.dataset.pricingSeed=slug;entry.dataset.pricingExpanded='false';
}
function context(){const p=entry.querySelector('#pricing-service-panel');if(p)decorate(p);}
function initialize(){complete=true;if(location.search&&!adopted&&!entry.dataset.pricingChoice)offer(requestedPricingSlug(groups(),new URLSearchParams(location.search)));entry.inert=false;entry.style.removeProperty('visibility');}
Object.assign(entry,{pricingInitialize:initialize});if(location.search){entry.inert=true;entry.style.visibility='hidden';}
function capture(event:MouseEvent|KeyboardEvent){
 const button=(event.target as Element)?.closest<HTMLButtonElement>('#packages button[role="tab"],#packages button[data-pricing-scope],#packages .pricing-compare-toggle');
 if(!button||button.disabled||event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
 const cat=button.id.startsWith('pricing-category-'),tab=button.getAttribute('role')==='tab',scope=button.dataset.pricingScope;let id=button.id;
 if('key' in event){if(!tab)return;const ids=cat?groups().map((_,i)=>'pricing-category-'+i):groups().find(g=>g.offers.includes(id.slice('pricing-service-'.length)))?.offers.filter(isPricingTab).map(s=>'pricing-service-'+s);if(!ids)return;
   const at=ids.indexOf(id),n=ids.length,next=event.key==='ArrowRight'?(at+1)%n:event.key==='ArrowLeft'?(at+n-1)%n:event.key==='Home'?0:event.key==='End'?n-1:-1;if(next<0)return;id=ids[next];
 }else if(event.button!==0)return;
 event.preventDefault();event.stopPropagation();
 if(!tab && !scope){
   const slug=entry.dataset.pricingSeed||groups()[0].offers[0],owner=document.activeElement;
   let locate:ReturnType<typeof replacementFocus>;
   if(!complete&&!adopted){
     if(button.closest('#pricing-plan-panel')?.getAttribute('aria-labelledby')==='pricing-service-'+slug)locate=replacementFocus(button.closest('#packages')!,owner);
     offer(slug,false);
   }
   const expanded=entry.dataset.pricingExpanded!=='true';
   rows(entry,slug,expanded);entry.dataset.pricingExpanded=String(expanded);
   // Restore only after the rows/ARIA are current, and only if removal left no other owner.
   if(locate && owner && !owner.isConnected && document.activeElement===document.body)locate(entry.querySelector('#packages')!)?.focus({preventScroll:true});
   return;
 }
 const slug=scope ?? (cat?groups()[Number(id.slice('pricing-category-'.length))].offers[0]:id.slice('pricing-service-'.length)),group=groups()[PRICING_ROWS[slug][0]];
 offer(slug);if('key' in event){const b=document.getElementById(id);b?.focus();b?.scrollIntoView?.({block:'nearest',inline:'nearest',behavior:'smooth'});}
 history.replaceState(null,'',projectLinkFromLocation('/pricing/?'+new URLSearchParams({category:group.category,service:slug})+'#packages'));entry.dataset.pricingChoice=slug;entry.dispatchEvent(new Event('pricing:choice'));
}
entry.addEventListener('click',capture,true);entry.addEventListener('keydown',capture,true);
window.addEventListener('project-market-change',context);window.addEventListener('popstate',context);
entry.addEventListener('pricing:ready',()=>{entry.removeEventListener('click',capture,true);entry.removeEventListener('keydown',capture,true);entry.removeEventListener('pricing:verified',remember);window.removeEventListener('project-market-change',context);window.removeEventListener('popstate',context);verified.clear();},{once:true});
