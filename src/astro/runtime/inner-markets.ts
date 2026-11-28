import { marketChange } from '../project-navigation';

// ServiceMarketExamples keeps its links natively navigable. Rank the selected
// city first, then one per country; alphabetize the remaining disclosed links.
export function installMarketExamples(main: HTMLElement) {
  const section=main.querySelector<HTMLElement>('[data-inner-market-order]');if(!section)return;
  const order: [string,string][]=JSON.parse(section.dataset.innerMarketOrder!);
  const first=section.querySelector(':scope > ul'),more=section.querySelector('details ul');if(!first)return;
  const items=new Map([...section.querySelectorAll<HTMLLIElement>('li')].map(li=>[new URL(li.querySelector('a')!.href).pathname.split('/').filter(Boolean).at(-1),li]));
  const sync=()=>{
    const city=new URLSearchParams(location.search).get('market');
    const preferred=order.find(([slug])=>slug===city);
    const ranked=preferred?[preferred,...order.filter(item=>item!==preferred)]:order;
    const countries=new Set<string>();const onePerCountry=ranked.filter(([,country])=>{if(countries.has(country))return false;countries.add(country);return true;});
    const featured=[...new Set([...onePerCountry,...ranked])].slice(0,3);
    for(const [slug] of featured)first.append(items.get(slug)!);
    const label=(slug:string)=>items.get(slug)?.querySelector('span')?.textContent??'';
    for(const [slug] of order.filter(item=>!featured.includes(item)).sort((a,b)=>label(a[0]).localeCompare(label(b[0]),'en')))more?.append(items.get(slug)!);
  };
  sync();addEventListener('popstate',sync);addEventListener(marketChange,sync);
}
