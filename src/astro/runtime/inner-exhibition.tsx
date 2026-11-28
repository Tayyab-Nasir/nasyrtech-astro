import { useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import type { GridFilter } from './inner-first-input';
import { PhysicsButton } from '../../PhysicsControl';
import PortfolioPiece, { type PortfolioEntry } from './inner-portfolio-piece';

// The SSR filter bar stays interactive throughout grid adoption. React owns only
// the grid, keeps PortfolioPiece's actual springs/reveal, and adopts the current filter.
export function PortfolioGrid({cards,filter}:{cards:PortfolioEntry[];filter:GridFilter}) {
  const [label,setLabel]=useState(filter.current);
  useLayoutEffect(()=>{
    filter.paint=next=>flushSync(()=>setLabel(next));
    return ()=>{delete filter.paint;};
  },[filter]);
  const visible=cards.filter(card=>label==='All work'||card.categories.includes(label));
  return <div className="portfolio-exhibition-grid">{visible.map((card,i)=><PortfolioPiece key={card.href} card={card} eager={i<2}/>)}</div>;
}

export default function PortfolioExhibition({cards,categories}:{cards:PortfolioEntry[];categories:string[]}) {
  const [filter,setFilter]=useState('All work');
  const visible=cards.filter(card=>filter==='All work'||card.categories.includes(filter));
  return <section className="section portfolio-exhibition" aria-label="NasyrTech portfolio"><div className="portfolio-filter-bar"><div className="portfolio-filters" aria-label="Filter projects">{categories.map(label=><PhysicsButton key={label} aria-pressed={filter===label} className={filter===label?'is-selected':''} onClick={()=>setFilter(label)}>{label}</PhysicsButton>)}</div><p role="status">{visible.length} {visible.length===1?'project':'projects'}</p></div>
      <div className="portfolio-exhibition-grid">{visible.map((card,i)=><PortfolioPiece key={card.href} card={card} eager={i<2}/>)}</div>
      <p className="concept-disclosure">Client work across websites, apps, games and animation, alongside original brand and AI concept studies.</p>
    </section>;
}
