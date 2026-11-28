import { projectLinkFromLocation } from '../project-navigation';
import { getState, subscribe } from './state';

// Keep the original, crawlable service links and DOM order. Only the current
// directory's otherwise-unprinted search descriptions are sent by CatalogPages.
export function installDirectory(main: HTMLElement) {
  const root=main.querySelector<HTMLElement>('.offering-directory');if(!root)return;
  const input=root.querySelector<HTMLInputElement>('.catalog-search input')!,status=root.querySelector<HTMLElement>('.catalog-result-count')!;
  const filters=[...root.querySelectorAll<HTMLButtonElement>('.catalog-family-filters button')];
  const grid=root.querySelector<HTMLElement>('.service-bento-grid,.offering-directory-grid')!;
  const hints:Record<string,string>=JSON.parse(root.dataset.innerSearch!);
  const groups=[...grid.children].map((el,i)=>{
    const group=el as HTMLElement,bento=group.classList.contains('service-bento-card');
    const parent=bento?group.querySelector<HTMLElement>('.service-bento-links')!:group;
    const links=[...parent.querySelectorAll<HTMLAnchorElement>('.service-bento-link,.offering-directory-link')].map(link=>{
      const slug=new URL(link.href).pathname.split('/').filter(Boolean).at(-1)!;
      const title=link.querySelector('.sr-only')?.textContent??link.querySelector('span')?.textContent??'';
      return {link,search:`${title} ${hints[slug]??''}`.toLowerCase()};
    });
    return {group,parent,links,index:i,count:group.querySelector<HTMLElement>('.service-bento-count')};
  });
  let family=-1,empty: HTMLParagraphElement | undefined;
  const update=()=>{
    const term=input.value.trim().toLowerCase();let count=0;
    for(const g of groups){
      let shown=0;
      for(const {link,search} of g.links){
        if((family===-1||g.index===family)&&search.includes(term)){++shown;g.parent.append(link);}else link.remove();
      }
      count+=shown;
      if(shown){grid.append(g.group);if(g.count)g.count.replaceChildren(`${shown} connected ${shown===1?'service':'services'}`,...g.count.children);}
      else g.group.remove();
    }
    filters.forEach((b,i)=>b.setAttribute('aria-pressed',String(family===i-1)));
    status.textContent=`${count} ${count===1?'service':'services'}`;
    if(!count&&!empty){empty=document.createElement('p');empty.className='catalog-empty';const a=document.createElement('a');a.href=projectLinkFromLocation('/contact/');a.textContent='plan a custom project';empty.append('No matching service. Try a broader term or ',a,'.');grid.after(empty);}
    if(count&&empty){empty.remove();empty=undefined;}
  };
  input.addEventListener('input',update);filters.forEach((b,i)=>b.addEventListener('click',()=>{family=i-1;update();}));
  if(input.value)update();

  // The original bento introduces each qualifying family once at 12% visibility.
  const played=new WeakSet<Element>(),animations=new Set<Animation>();
  const observe=new IntersectionObserver(entries=>entries.forEach(e=>{
    if(e.intersectionRatio<.12||!getState().motion||getState().intro||played.has(e.target))return;
    played.add(e.target);observe.unobserve(e.target);
    const a=e.target.animate([{transform:'translateY(24px)'},{transform:'translateY(0)'}],{duration:650,easing:'cubic-bezier(.22,1,.36,1)'});
    animations.add(a);a.onfinish=()=>animations.delete(a);
  }),{threshold:.12});
  const sync=()=>{if(!getState().motion||getState().intro){animations.forEach(a=>a.cancel());animations.clear();observe.disconnect();}
    else for(const g of groups)if(g.count&&!played.has(g.group))observe.observe(g.group);};
  subscribe(sync);sync();
}
