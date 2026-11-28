import { useState } from 'react';
import { Plus, Minus } from '@phosphor-icons/react';
import { AnimatedWords } from '../WordMotion';

export default function SpecificFaq({subject,items}:{subject:string;items:{title:string;copy:string}[]}) {
  const [open,setOpen]=useState<number|null>(0);
  return <section className="section specific-faq" data-inner-subject={subject}><div><h2><AnimatedWords text="A few useful"/><br/><span className="soft-word"><AnimatedWords text="answers."/></span></h2><p>About {subject}, the scope and where to start.</p></div><div>{items.map((item,i)=><article key={item.title}><h3><button aria-expanded={open===i} aria-controls={`specific-answer-${i}`} onClick={()=>setOpen(open===i?null:i)}>{item.title}{open===i?<Minus size={21}/>:<Plus size={21}/>}</button></h3><div id={`specific-answer-${i}`} className="specific-answer" hidden={open!==i}><p>{item.copy}</p></div></article>)}</div><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({'@context':'https:'+'//schema.org','@type':'FAQPage',mainEntity:items.map(i=>({'@type':'Question',name:i.title,acceptedAnswer:{'@type':'Answer',text:i.copy}}))}).replace(/</g,'\\u003c')}}/></section>;
}
