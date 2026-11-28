import { useState } from 'react';
import { PhysicsButton } from '../../PhysicsControl';
import PortfolioPiece, { type PortfolioEntry } from './inner-portfolio-piece';

export default function PortfolioExhibition({cards,categories}:{cards:PortfolioEntry[];categories:string[]}) {
  const [filter,setFilter]=useState('All work');
  const visible=cards.filter(card=>filter==='All work'||card.categories.includes(filter));
  return <section className="section portfolio-exhibition" aria-label="NasyrTech portfolio"><div className="portfolio-filter-bar"><div className="portfolio-filters" aria-label="Filter projects">{categories.map(label=><PhysicsButton key={label} aria-pressed={filter===label} className={filter===label?'is-selected':''} onClick={()=>setFilter(label)}>{label}</PhysicsButton>)}</div><p role="status">{visible.length} {visible.length===1?'project':'projects'}</p></div>
      <div className="portfolio-exhibition-grid">{visible.map((card,i)=><PortfolioPiece key={card.href} card={card} eager={i<2}/>)}</div>
      <p className="concept-disclosure">Client work across websites, apps, games and animation, alongside original brand and AI concept studies.</p>
    </section>;
}
