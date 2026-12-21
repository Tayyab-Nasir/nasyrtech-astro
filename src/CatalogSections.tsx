import { useState } from 'react';
import { ArrowUpRight, PenNib, Code, DeviceMobile, Megaphone, FilmStrip, GameController, Circuitry, MagnifyingGlass, Plus } from '@phosphor-icons/react';
import { services } from './content';
import { AnimatedWords } from './MotionExperience';
import { offerings, offeringPath } from './service-offerings';
import { PixelReveal } from './PixelReveal';
import ServicesBento from './ServicesBento';
import { useProjectLink } from './project-market-links';

export const icons=[PenNib,Code,DeviceMobile,Megaphone,FilmStrip,GameController,Circuitry];

export const projectsByFamily=[['cdrc','forme'],['beautyline','gap'],['fastestvpn','zoox'],['gap','cdrc'],['microsoft-onenote','animation-philips'],['boddle','cobra-kai'],['whatsapp-workflow','email-outreach']];

export const startingPoints=[
  'Your business story, audience, existing brand files and the applications you need. For print work, include the supplier’s dimensions and production requirements.',
  'Your business goals, sitemap or product collection, brand assets and existing platform details. We also review how your team will edit the content after launch.',
  'The core user journey, required features, current systems and target devices. Existing prototypes, API documentation and release priorities help shape the first scope.',
  'Your offer, priority markets, current channels and campaign objectives. Access to relevant performance data helps establish a useful baseline before planning activity.',
  'Your audience, message, product references, intended placements and preferred visual direction. Duration, aspect ratios, language and sound requirements shape the production plan.',
  'Your audience, target platform, core mechanic and visual references. Existing game assets or prototypes help us define the next useful production stage.',
  'The workflow you want to improve, representative examples, current systems and approved data access. We identify the task owner and practical evaluation criteria together.',
];

export const gameInterfaceStory = {
  answer: 'NasyrTech designs game menus, heads-up displays (HUDs) and player feedback for teams preparing a playable build. You get editable Figma files and interface assets for your developers. Start with one player decision so your team can agree what the screen should communicate and what to test in the build.',
  intro: 'We design the screens a player uses to start, make a choice, and understand what the game did in response. You receive editable Figma source and interface assets for your development team. Engine implementation and gameplay art are scoped separately.',
  startingPoint: 'Share a current screen or sketch, the decision it needs to support, the target device and input, and what the game should remember after that action. A short recording of the existing flow helps if you have one.',
  steps: [
    {title:'Map the player decision',copy:'Choose a specific flow and identify what the player needs to know before acting. Agree the target screen size and input with your team.'},
    {title:'Design the screen states',copy:'Design the menu, HUD or feedback states in the chosen scope. Label what stays visible, changes, or receives focus when the player acts.'},
    {title:'Review against the brief',copy:'Check the screens against the agreed player flow in your package’s review rounds. Complete and Connected include a clickable flow for that review.'},
    {title:'Hand off the Figma files',copy:'Share editable Figma source, interface assets and the state notes your development team needs to implement the flow.'},
  ],
  faqs: [
    {title:'Can we start with one flow before redesigning the full game UI?',copy:'Yes. Pick one decision, such as leaving a level, and agree what the player should see, what input they use and what happens if they cancel. The Focused package covers six interface screens with editable Figma files and export assets. Use the pilot scorecard to agree the checks for your first playable build.'},
    {title:'How do you handle different input methods?',copy:'We agree the target device and input before designing. The Connected package includes controller and touch adaptations. If you need keyboard navigation, share your focus order and key conventions when you brief the work.'},
    {title:'Does Game UI/UX include building the screens in my engine?',copy:'Game UI/UX covers the interface design and handoff. Your development team receives editable Figma source and export assets. Engine implementation and gameplay art can be scoped as separate work.'},
  ],
};

export function Questions({items,label}:{items:{title:string;copy:string}[];label:string}) {
  return <section className="section catalog-faq"><div><h2><AnimatedWords text="Good questions."/><br/><span className="soft-word"><AnimatedWords text="Clear answers."/></span></h2><p>{label}</p></div><div>{items.map((item,i)=><details key={item.title} open={i===0}><summary>{item.title}<Plus size={22}/></summary><p>{item.copy}</p></details>)}</div><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({'@context':'https://schema.org','@type':'FAQPage',mainEntity:items.map(item=>({'@type':'Question',name:item.title,acceptedAnswer:{'@type':'Answer',text:item.copy}}))}).replace(/</g,'\\u003c')}}/></section>;
}

export function OfferingDirectory({parent}:{parent?:number}) {
  const projectLink=useProjectLink();
  const [family,setFamily]=useState(parent??-1),[query,setQuery]=useState('');
  const filtered=offerings.filter(item=>(family===-1||item.parent===family)&&`${item.title} ${item.intro}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="section offering-directory" data-inner-search={JSON.stringify(Object.fromEntries(offerings.filter(item=>parent===undefined||item.parent===parent).map(item=>[item.slug,item.intro])))} id="service-directory" aria-labelledby="offering-directory-title"><div className="section-intro"><h2 id="offering-directory-title"><AnimatedWords text="Every service."/><br/><span className="soft-word"><AnimatedWords text="A clear direction."/></span></h2><p>Find the exact expertise your project needs.<br/>Explore the scope, process and possibilities.</p></div>
    <div className="catalog-directory-controls">{parent===undefined&&<div className="catalog-family-filters" aria-label="Filter service categories">{[{title:'All services',index:-1},...services.map((s,index)=>({title:s.title,index}))].map(item=><button key={item.index} aria-pressed={family===item.index} onClick={()=>setFamily(item.index)}>{item.title}</button>)}</div>}<label className="catalog-search"><MagnifyingGlass size={21}/><span className="sr-only">Find a service</span><input type="search" placeholder="Find a service" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
    <p className="catalog-result-count" role="status">{filtered.length} {filtered.length===1?'service':'services'}</p>{parent===undefined?<ServicesBento items={filtered}/>:<div className="offering-directory-grid">{services.map((service,index)=>{const visible=filtered.filter(item=>item.parent===index);const Icon=icons[index];return visible.length>0?<div key={service.id}><h3><Icon size={22}/>{service.title}</h3>{visible.map(item=><a className="offering-directory-link pixel-target" href={projectLink(offeringPath(item))} key={item.slug}><span>{item.title}</span><ArrowUpRight size={19}/><PixelReveal compact label="Find your focus."/></a>)}</div>:null;})}</div>}{!filtered.length&&<p className="catalog-empty">No matching service. Try a broader term or <a href={projectLink("/contact/")}>plan a custom project</a>.</p>}
  </section>;
}
